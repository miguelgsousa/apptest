require('dotenv').config();
const express = require('express');
const cron = require('node-cron');
const { initDatabase, pool } = require('../db/connection');
const logger = require('../utils/logger');
const { fetchTikTokAccountData } = require('../services/tiktok-service');

const app = express();
const PORT = process.env.WORKER_PORT || 3001;

app.get('/health', (_req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

app.get('/ready', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ready', timestamp: new Date().toISOString() });
  } catch (error) {
    logger.error('Worker readiness failed', { error: error.message });
    res.status(503).json({ status: 'not-ready', error: error.message });
  }
});

const updateAccounts = async () => {
  try {
    const { rows: accounts } = await pool.query('SELECT id, username, followers FROM tiktok_accounts;');
    logger.info('Worker updating accounts', { count: accounts.length });

    for (const account of accounts) {
      try {
        const data = await fetchTikTokAccountData(account.username);
        await pool.query(
          `UPDATE tiktok_accounts
           SET profile_image_url = $1,
               follower_growth = $2,
               followers = $3,
               posted_today = $4,
               last_video_views = $5,
               last_updated = NOW()
           WHERE id = $6;`,
          [
            data.profile_image_url,
            data.followers - account.followers,
            data.followers,
            data.posted_today,
            data.last_video_views,
            account.id,
          ],
        );

        await pool.query(
          `INSERT INTO follower_history (account_id, followers)
           VALUES ($1, $2);`,
          [account.id, data.followers],
        );
      } catch (error) {
        logger.error('Worker failed to update account', { accountId: account.id, error: error.message });
      }
    }
  } catch (error) {
    logger.error('Worker update failed', { error: error.message });
  }
};

const resetPostingStatus = async () => {
  try {
    const { rowCount } = await pool.query('UPDATE tiktok_accounts SET posted_today = false WHERE posted_today = true;');
    logger.info('Reset posting status', { updated: rowCount });
  } catch (error) {
    logger.error('Failed to reset posting status', { error: error.message });
  }
};

const start = async () => {
  try {
    await initDatabase();

    if (process.env.WORKER_ENABLED === 'false') {
      logger.info('Worker disabled via configuration');
      return;
    }

    app.listen(PORT, () => {
      logger.info('Worker health server listening', { port: PORT });
    });

    const schedule = process.env.WORKER_POLL_INTERVAL || '0 * * * *';
    cron.schedule(schedule, updateAccounts);
    cron.schedule('0 0 * * *', resetPostingStatus);

    logger.info('Worker started', { schedule });
    await updateAccounts();
  } catch (error) {
    logger.error('Worker failed to start', { error: error.message });
    process.exit(1);
  }
};

start();

const shutdown = async (signal) => {
  logger.info(`Worker received ${signal}, closing`);
  await pool.end();
  process.exit(0);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
