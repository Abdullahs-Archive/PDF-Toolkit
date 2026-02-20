const express = require('express');
const router = express.Router();
const { PDFDocument } = require('pdf-lib');
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { upload, TEMP_DIR } = require('../middleware/upload');

// ─── IMAGES TO PDF ───────────────────────────────────────────────────────────
// POST /api/convert/images-to-pdf
// Body: multipart, field "images[]" — JPG/PNG files in desired order
router.post('/images-to-pdf', upload.array('images', 30), async (req, res) => {
  if (!req.files || req.files.length === 0)
    return res.status(400).json({ error: 'No images uploaded' });

  try {
    const doc = await PDFDocument.create();

    for (const file of req.files) {
      // Normalize to PNG via sharp for consistent embedding
      const pngBuffer = await sharp(file.path).png().toBuffer();

      const img = await doc.embedPng(pngBuffer);
      const page = doc.addPage([img.width, img.height]);
      page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });

      fs.existsSync(file.path) && fs.unlinkSync(file.path);
    }

    const outputBytes = await doc.save();
    const outputPath = path.join(TEMP_DIR, `${uuidv4()}.pdf`);
    fs.writeFileSync(outputPath, outputBytes);

    res.download(outputPath, 'images_to_pdf.pdf', () => {
      setTimeout(() => fs.existsSync(outputPath) && fs.unlinkSync(outputPath), 5000);
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to convert images to PDF' });
  }
});

// ─── PDF PAGE INFO (for thumbnail generation hint) ───────────────────────────
// POST /api/convert/pdf-dimensions
// Returns page dimensions so frontend can render thumbnails correctly
router.post('/pdf-dimensions', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  try {
    const bytes = fs.readFileSync(req.file.path);
    const doc = await PDFDocument.load(bytes);
    const pages = doc.getPages();

    const dimensions = pages.map((p, i) => {
      const { width, height } = p.getSize();
      return { page: i + 1, width: Math.round(width), height: Math.round(height) };
    });

    fs.existsSync(req.file.path) && fs.unlinkSync(req.file.path);
    res.json({ pageCount: pages.length, dimensions });
  } catch (err) {
    res.status(500).json({ error: 'Failed to read PDF dimensions' });
  }
});

module.exports = router;
