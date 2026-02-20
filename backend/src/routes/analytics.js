const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

const ANALYTICS_FILE = path.join(__dirname, '../../data/analytics.json');

// Ensure data dir exists
const dataDir = path.dirname(ANALYTICS_FILE);
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

// Load or initialize analytics
const loadAnalytics = () => {
  if (!fs.existsSync(ANALYTICS_FILE)) {
    const initial = {
      totalRequests: 0,
      toolUsage: {
        merge: 0,
        split: 0,
        compress: 0,
        rotate: 0,
        'remove-pages': 0,
        'images-to-pdf': 0,
        watermark: 0,
      },
      totalFilesProcessed: 0,
      totalMBProcessed: 0,
      lastUpdated: new Date().toISOString(),
    };
    fs.writeFileSync(ANALYTICS_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(ANALYTICS_FILE));
};

const saveAnalytics = (data) => {
  data.lastUpdated = new Date().toISOString();
  fs.writeFileSync(ANALYTICS_FILE, JSON.stringify(data, null, 2));
};

// POST /api/analytics/track
// Body: { tool: string, filesCount: number, totalMB: number }
router.post('/track', (req, res) => {
  const { tool, filesCount = 1, totalMB = 0 } = req.body;
  if (!tool) return res.status(400).json({ error: 'Tool name required' });

  const data = loadAnalytics();
  data.totalRequests++;
  if (data.toolUsage[tool] !== undefined) data.toolUsage[tool]++;
  data.totalFilesProcessed += filesCount;
  data.totalMBProcessed += parseFloat(totalMB) || 0;
  saveAnalytics(data);

  res.json({ success: true });
});

// GET /api/analytics/stats — public stats for homepage display
router.get('/stats', (req, res) => {
  const data = loadAnalytics();
  res.json({
    totalRequests: data.totalRequests,
    totalFilesProcessed: data.totalFilesProcessed,
    totalMBProcessed: Math.round(data.totalMBProcessed),
    mostUsedTool: Object.entries(data.toolUsage).sort((a, b) => b[1] - a[1])[0]?.[0],
    toolUsage: data.toolUsage,
  });
});

module.exports = router;
