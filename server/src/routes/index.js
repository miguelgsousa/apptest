const express = require('express');
const router = express.Router();
const accountsRouter = require('./tiktok-accounts');
const tagsRouter = require('./tags');

// Route handlers
router.use('/tiktok-accounts', accountsRouter);
router.use('/tags', tagsRouter);

// API info endpoint
router.get('/', (req, res) => {
  res.json({
    name: 'TikTok Tracker API',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      ready: '/ready',
      accounts: '/api/tiktok-accounts',
      tags: '/api/tags',
    },
  });
});

module.exports = router;
