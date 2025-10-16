const express = require('express');
const router = express.Router();

router.get('/', (_req, res) => {
  res.json({
    service: 'tiktok-tracker-api',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      ready: '/ready',
      accounts: '/api/tiktok-accounts',
      tags: '/api/tags',
    },
  });
});

router.use('/tiktok-accounts', require('./tiktok-accounts'));
router.use('/tags', require('./tags'));

module.exports = router;
