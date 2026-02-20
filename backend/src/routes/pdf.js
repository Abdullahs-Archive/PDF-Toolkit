const express = require('express');
const router = express.Router();
const { PDFDocument, degrees } = require('pdf-lib');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { upload, TEMP_DIR } = require('../middleware/upload');

// Helper: read file as buffer
const readFile = (filePath) => fs.readFileSync(filePath);

// Helper: send file then schedule deletion
const sendAndClean = (res, filePath, filename) => {
  res.download(filePath, filename, (err) => {
    if (err) console.error('Download error:', err);
    setTimeout(() => {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }, 5000);
  });
};

// ─── MERGE ───────────────────────────────────────────────────────────────────
// POST /api/pdf/merge
// Body: multipart, field "files[]" — multiple PDFs in desired order
router.post('/merge', upload.array('files', 20), async (req, res) => {
  if (!req.files || req.files.length < 2)
    return res.status(400).json({ error: 'Upload at least 2 PDF files' });

  try {
    const merged = await PDFDocument.create();

    for (const file of req.files) {
      const bytes = readFile(file.path);
      const doc = await PDFDocument.load(bytes);
      const pages = await merged.copyPages(doc, doc.getPageIndices());
      pages.forEach((p) => merged.addPage(p));
    }

    const outputBytes = await merged.save();
    const outputPath = path.join(TEMP_DIR, `${uuidv4()}.pdf`);
    fs.writeFileSync(outputPath, outputBytes);

    // Clean up input files
    req.files.forEach((f) => fs.existsSync(f.path) && fs.unlinkSync(f.path));

    sendAndClean(res, outputPath, 'merged.pdf');
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to merge PDFs' });
  }
});

// ─── SPLIT ───────────────────────────────────────────────────────────────────
// POST /api/pdf/split
// Body: multipart, field "file" + JSON field "ranges" e.g. "1-3,5,7-9"
router.post('/split', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const { ranges } = req.body; // e.g. "1-3,5,7-9"
  if (!ranges) return res.status(400).json({ error: 'Page ranges required' });

  try {
    const bytes = readFile(req.file.path);
    const srcDoc = await PDFDocument.load(bytes);
    const totalPages = srcDoc.getPageCount();

    // Parse ranges string into array of 0-indexed page numbers
    const parseRanges = (rangeStr, max) => {
      const pages = new Set();
      rangeStr.split(',').forEach((part) => {
        part = part.trim();
        if (part.includes('-')) {
          const [start, end] = part.split('-').map(Number);
          for (let i = start; i <= Math.min(end, max); i++) pages.add(i - 1);
        } else {
          const n = Number(part);
          if (n >= 1 && n <= max) pages.add(n - 1);
        }
      });
      return [...pages].sort((a, b) => a - b);
    };

    const pageIndices = parseRanges(ranges, totalPages);
    if (pageIndices.length === 0)
      return res.status(400).json({ error: 'No valid pages in range' });

    const newDoc = await PDFDocument.create();
    const copiedPages = await newDoc.copyPages(srcDoc, pageIndices);
    copiedPages.forEach((p) => newDoc.addPage(p));

    const outputBytes = await newDoc.save();
    const outputPath = path.join(TEMP_DIR, `${uuidv4()}.pdf`);
    fs.writeFileSync(outputPath, outputBytes);

    fs.existsSync(req.file.path) && fs.unlinkSync(req.file.path);

    sendAndClean(res, outputPath, `split_pages_${ranges.replace(/,/g, '_')}.pdf`);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to split PDF' });
  }
});

// ─── ROTATE ──────────────────────────────────────────────────────────────────
// POST /api/pdf/rotate
// Body: multipart, field "file" + "angle" (90, 180, 270) + optional "pages" (comma list or "all")
router.post('/rotate', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const angle = parseInt(req.body.angle) || 90;
  const pagesParam = req.body.pages || 'all';

  try {
    const bytes = readFile(req.file.path);
    const doc = await PDFDocument.load(bytes);
    const pageCount = doc.getPageCount();

    let targetIndices;
    if (pagesParam === 'all') {
      targetIndices = Array.from({ length: pageCount }, (_, i) => i);
    } else {
      targetIndices = pagesParam
        .split(',')
        .map((n) => parseInt(n.trim()) - 1)
        .filter((i) => i >= 0 && i < pageCount);
    }

    targetIndices.forEach((i) => {
      const page = doc.getPage(i);
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + angle) % 360));
    });

    const outputBytes = await doc.save();
    const outputPath = path.join(TEMP_DIR, `${uuidv4()}.pdf`);
    fs.writeFileSync(outputPath, outputBytes);

    fs.existsSync(req.file.path) && fs.unlinkSync(req.file.path);

    sendAndClean(res, outputPath, 'rotated.pdf');
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to rotate PDF' });
  }
});

// ─── REMOVE PAGES ────────────────────────────────────────────────────────────
// POST /api/pdf/remove-pages
// Body: multipart, field "file" + "pages" comma-separated 1-indexed page numbers
router.post('/remove-pages', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const { pages } = req.body;
  if (!pages) return res.status(400).json({ error: 'Pages to remove required' });

  try {
    const bytes = readFile(req.file.path);
    const srcDoc = await PDFDocument.load(bytes);
    const totalPages = srcDoc.getPageCount();

    const toRemove = new Set(
      pages
        .split(',')
        .map((n) => parseInt(n.trim()) - 1)
        .filter((i) => i >= 0 && i < totalPages)
    );

    const keepIndices = Array.from({ length: totalPages }, (_, i) => i).filter(
      (i) => !toRemove.has(i)
    );

    if (keepIndices.length === 0)
      return res.status(400).json({ error: 'Cannot remove all pages' });

    const newDoc = await PDFDocument.create();
    const copiedPages = await newDoc.copyPages(srcDoc, keepIndices);
    copiedPages.forEach((p) => newDoc.addPage(p));

    const outputBytes = await newDoc.save();
    const outputPath = path.join(TEMP_DIR, `${uuidv4()}.pdf`);
    fs.writeFileSync(outputPath, outputBytes);

    fs.existsSync(req.file.path) && fs.unlinkSync(req.file.path);

    sendAndClean(res, outputPath, 'pages_removed.pdf');
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to remove pages' });
  }
});

// ─── COMPRESS (server-side quality reduction) ────────────────────────────────
// POST /api/pdf/compress
// Body: multipart, field "file" + optional "level" (low|medium|high)
// NOTE: True compression requires Ghostscript. This strips metadata and re-saves.
// For production, shell out to: gs -sDEVICE=pdfwrite -dPDFSETTINGS=/screen ...
router.post('/compress', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  try {
    const bytes = readFile(req.file.path);
    const doc = await PDFDocument.load(bytes, { updateMetadata: false });

    // Strip all metadata to reduce size
    doc.setTitle('');
    doc.setAuthor('');
    doc.setSubject('');
    doc.setKeywords([]);
    doc.setProducer('');
    doc.setCreator('');

    const outputBytes = await doc.save({ useObjectStreams: true });
    const outputPath = path.join(TEMP_DIR, `${uuidv4()}.pdf`);
    fs.writeFileSync(outputPath, outputBytes);

    const originalSize = fs.statSync(req.file.path).size;
    const newSize = outputBytes.length;
    const reduction = (((originalSize - newSize) / originalSize) * 100).toFixed(1);

    fs.existsSync(req.file.path) && fs.unlinkSync(req.file.path);

    // Send stats in headers
    res.setHeader('X-Original-Size', originalSize);
    res.setHeader('X-Compressed-Size', newSize);
    res.setHeader('X-Reduction-Percent', reduction);

    sendAndClean(res, outputPath, 'compressed.pdf');
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to compress PDF' });
  }
});

// ─── PAGE COUNT (utility for frontend) ───────────────────────────────────────
// POST /api/pdf/info
router.post('/info', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  try {
    const bytes = readFile(req.file.path);
    const doc = await PDFDocument.load(bytes);
    const info = {
      pageCount: doc.getPageCount(),
      title: doc.getTitle() || null,
      author: doc.getAuthor() || null,
      fileSize: req.file.size,
      fileName: req.file.originalname,
    };

    fs.existsSync(req.file.path) && fs.unlinkSync(req.file.path);
    res.json(info);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read PDF info' });
  }
});

module.exports = router;
