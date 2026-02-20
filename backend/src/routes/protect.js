const express = require('express');
const router = express.Router();
const { PDFDocument } = require('pdf-lib');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { upload, TEMP_DIR } = require('../middleware/upload');

// ─── ADD METADATA / WATERMARK TEXT ───────────────────────────────────────────
// pdf-lib doesn't support encryption natively.
// For real password protection in production, shell out to qpdf:
// qpdf --encrypt <userpass> <ownerpass> 128 -- input.pdf output.pdf
// This route adds a text watermark as a practical alternative.

// POST /api/protect/watermark
// Body: multipart, field "file" + "text" (watermark string) + optional "opacity" (0-1)
router.post('/watermark', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const watermarkText = req.body.text || 'CONFIDENTIAL';
  const opacity = parseFloat(req.body.opacity) || 0.15;

  try {
    const bytes = fs.readFileSync(req.file.path);
    const doc = await PDFDocument.load(bytes);
    const pages = doc.getPages();

    const { rgb } = require('pdf-lib');

    pages.forEach((page) => {
      const { width, height } = page.getSize();
      // Draw watermark text diagonally across the page
      page.drawText(watermarkText, {
        x: width * 0.1,
        y: height * 0.45,
        size: Math.min(width, height) * 0.08,
        color: rgb(0.6, 0.6, 0.6),
        opacity,
        rotate: { type: 'degrees', angle: 45 },
      });
    });

    const outputBytes = await doc.save();
    const outputPath = path.join(TEMP_DIR, `${uuidv4()}.pdf`);
    fs.writeFileSync(outputPath, outputBytes);

    fs.existsSync(req.file.path) && fs.unlinkSync(req.file.path);

    res.download(outputPath, 'watermarked.pdf', () => {
      setTimeout(() => fs.existsSync(outputPath) && fs.unlinkSync(outputPath), 5000);
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to add watermark' });
  }
});

module.exports = router;
