const functions = require('firebase-functions');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');

const app = express();

// ─── Temp directory — use /tmp in Firebase Functions (only writable dir) ────
const TEMP_DIR = '/tmp/pdf-toolkit';
if (!fs.existsSync(TEMP_DIR)) fs.mkdirSync(TEMP_DIR, { recursive: true });

// ─── Middleware ──────────────────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: true })); // Firebase Hosting handles origin in production
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: { error: 'Too many requests. Please slow down.' },
});
app.use('/api', limiter);

// ─── Routes ─────────────────────────────────────────────────────────────────
app.use('/api/pdf', require('./src/routes/pdf'));
app.use('/api/convert', require('./src/routes/convert'));
app.use('/api/protect', require('./src/routes/protect'));
app.use('/api/analytics', require('./src/routes/analytics'));

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// ─── Export as Firebase Cloud Function ───────────────────────────────────────
// This is the KEY difference from the standalone Express server.
// Firebase wraps Express as a Cloud Function called "api".
exports.api = functions
  .runWith({
    timeoutSeconds: 120,      // PDF processing can take time
    memory: '512MB',           // pdf-lib + sharp need memory
  })
  .https.onRequest(app);

// NOTE: The cron cleanup job (node-cron) does NOT work in Cloud Functions
// because functions are stateless and spin down. For cleanup, use:
// Firebase Scheduled Functions (see FIREBASE_DEPLOYMENT.md)
// OR just rely on /tmp being automatically cleared by Firebase between invocations.
