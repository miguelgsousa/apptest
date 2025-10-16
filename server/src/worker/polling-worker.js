require('dotenv').config();
const cron = require('node-cron');
const { pool, initDatabase } = require('../db/connection');
const logger = require('../utils/logger');
const { fetchTikTokAccountData } = require('../services/tiktok-service');

/**
 * Polling Worker for TikTok Account Updates
 * 
 * This worker runs as a separate process to periodically update
 * TikTok account statistics without blocking the main API server.
 */

// Health check endpoint for worker
const express = require('express');
const app = express();
const WORKER_PORT = process.env.WORKER_PORT || 3001;

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'polling-worker',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

app.get('/ready', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.status(200).json({
      status: 'ready',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    logger.error('Worker readiness check failed', { error: error.message });
    res.status(503).json({
      status: 'not ready',
      database: 'disconnected',
      error: error.message,
    });
  }
});

// Update all accounts
const updateAllAccounts = async () => {
  logger.info('Starting scheduled account update');
  const startTime = Date.now();
  
  try {
    const accountsResult = await pool.query('SELECT id, username, followers FROM tiktok_accounts');
    const accounts = accountsResult.rows;

    logger.info(`Updating ${accounts.length} accounts`);

    let successCount = 0;
    let errorCount = 0;

    for (const account of accounts) {
      try {
        const accountData = await fetchTikTokAccountData(account.username);
        
        // Calculate follower growth
        const followerGrowth = accountData.followers - account.followers;

        // Update account
        await pool.query(`
          UPDATE tiktok_accounts
          SET 
            profile_image_url = $1,
            followers = $2,
            follower_growth = $3,
            posted_today = $4,
            last_video_views = $5,
            last_updated = NOW()
          WHERE id = $6
        `, [
          accountData.profile_image_url,
          accountData.followers,
          followerGrowth,
          accountData.posted_today,
          accountData.last_video_views,
          account.id,
        ]);

        // Record in history
        await pool.query(`
          INSERT INTO follower_history (account_id, followers, recorded_at)
          VALUES ($1, $2, NOW())
        `, [account.id, accountData.followers]);

        successCount++;
        
        logger.info('Updated account', { 
          accountId: account.id,
          username: account.username,
          followers: accountData.followers,
          growth: followerGrowth,
        });
      } catch (error) {
        errorCount++;
        logger.error('Failed to update account', { 
          accountId: account.id,
          username: account.username,
          error: error.message 
        });
      }
    }

    const duration = Date.now() - startTime;
    logger.info('Completed scheduled account update', {
      duration: `${duration}ms`,
      total: accounts.length,
      success: successCount,
      errors: errorCount,
    });
  } catch (error) {
    logger.error('Failed to run scheduled update', { error: error.message });
  }
};

// Reset daily posting status (runs at midnight)
const resetDailyPostingStatus = async () => {
  logger.info('Resetting daily posting status');
  
  try {
    const result = await pool.query(`
      UPDATE tiktok_accounts
      SET posted_today = false
      WHERE posted_today = true
    `);

    logger.info('Reset daily posting status', { affected: result.rowCount });
  } catch (error) {
    logger.error('Failed to reset daily posting status', { error: error.message });
  }
};

// Graceful shutdown
const gracefulShutdown = async (signal) => {
  logger.info(`Worker received ${signal}, starting graceful shutdown`);
  
  server.close(async () => {
    logger.info('Worker HTTP server closed');
    
    try {
      await pool.end();
      logger.info('Worker database connections closed');
      process.exit(0);
    } catch (error) {
      logger.error('Error during worker shutdown', { error: error.message });
      process.exit(1);
    }
  });

  setTimeout(() => {
    logger.error('Worker forced shutdown after timeout');
    process.exit(1);
  }, 30000);
};

// Start worker
let server;

const startWorker = async () => {
  try {
    // Initialize database
    await initDatabase();
    logger.info('Worker database initialized');

    // Start health check server
    server = app.listen(WORKER_PORT, () => {
      logger.info(`Polling worker health server started on port ${WORKER_PORT}`);
    });

    // Schedule updates every hour (can be configured via env)
    const pollInterval = process.env.WORKER_POLL_INTERVAL || '0 * * * *'; // Every hour
    
    cron.schedule(pollInterval, () => {
      updateAllAccounts();
    });

    // Reset posting status at midnight
    cron.schedule('0 0 * * *', () => {
      resetDailyPostingStatus();
    });

    // Run initial update
    logger.info('Running initial account update');
    await updateAllAccounts();

    logger.info('Polling worker started successfully', {
      pollInterval,
      environment: process.env.NODE_ENV,
    });

    // Register shutdown handlers
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  } catch (error) {
    logger.error('Failed to start polling worker', { error: error.message });
    process.exit(1);
  }
};

// Only start if worker is enabled
if (process.env.WORKER_ENABLED !== 'false') {
  startWorker();
} else {
  logger.info('Polling worker is disabled');
}

module.exports = { updateAllAccounts, resetDailyPostingStatus };
