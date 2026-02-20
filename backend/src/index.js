const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cron = require('node-cron');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 4000;

// ─── Ensure temp directory exists ───────────────────────────────────────────
const TEMP_DIR = path.join(__dirname, '../temp');
if (!fs.existsSync(TEMP_DIR)) fs.mkdirSync(TEMP_DIR, { recursive: true });

// ─── Middleware ──────────────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000' }));
app.use(express.json());

// Rate limiting — 60 requests per 15 minutes per IP
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: { error: 'Too many requests. Please slow down.' },
});
app.use('/api', limiter);

// ─── Routes ─────────────────────────────────────────────────────────────────
app.use('/api/pdf', require('./routes/pdf'));
app.use('/api/convert', require('./routes/convert'));
app.use('/api/protect', require('./routes/protect'));
app.use('/api/analytics', require('./routes/analytics'));

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

// ─── Auto-cleanup: delete temp files older than 1 hour ──────────────────────
cron.schedule('*/30 * * * *', () => {
  const now = Date.now();
  const files = fs.readdirSync(TEMP_DIR);
  let cleaned = 0;
  files.forEach((file) => {
    const filePath = path.join(TEMP_DIR, file);
    const stat = fs.statSync(filePath);
    if (now - stat.mtimeMs > 60 * 60 * 1000) {
      fs.unlinkSync(filePath);
      cleaned++;
    }
  });
  if (cleaned > 0) console.log(`[Cleanup] Deleted ${cleaned} expired temp files`);
});

app.listen(PORT, () => {
  console.log(`PDF Toolkit backend running on port ${PORT}`);
});
