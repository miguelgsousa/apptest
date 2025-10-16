const express = require('express');
const router = express.Router();
const { pool } = require('../db/connection');
const logger = require('../utils/logger');
const { fetchTikTokAccountData } = require('../services/tiktok-service');

// GET all TikTok accounts
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        a.*,
        COALESCE(
          json_agg(
            json_build_object('id', t.id, 'name', t.name, 'color', t.color)
          ) FILTER (WHERE t.id IS NOT NULL), 
          '[]'
        ) as tags
      FROM tiktok_accounts a
      LEFT JOIN account_tags at ON a.id = at.account_id
      LEFT JOIN tags t ON at.tag_id = t.id
      GROUP BY a.id
      ORDER BY a.created_at DESC
    `);

    logger.info('Retrieved TikTok accounts', { count: result.rows.length });
    res.json({ accounts: result.rows });
  } catch (error) {
    logger.error('Failed to retrieve accounts', { error: error.message });
    res.status(500).json({ error: 'Failed to retrieve accounts' });
  }
});

// GET single TikTok account
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(`
      SELECT 
        a.*,
        COALESCE(
          json_agg(
            json_build_object('id', t.id, 'name', t.name, 'color', t.color)
          ) FILTER (WHERE t.id IS NOT NULL), 
          '[]'
        ) as tags
      FROM tiktok_accounts a
      LEFT JOIN account_tags at ON a.id = at.account_id
      LEFT JOIN tags t ON at.tag_id = t.id
      WHERE a.id = $1
      GROUP BY a.id
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Account not found' });
    }

    // Get follower history
    const historyResult = await pool.query(`
      SELECT followers, recorded_at
      FROM follower_history
      WHERE account_id = $1
      ORDER BY recorded_at ASC
      LIMIT 100
    `, [id]);

    const account = result.rows[0];
    account.history = historyResult.rows;

    logger.info('Retrieved TikTok account details', { accountId: id });
    res.json(account);
  } catch (error) {
    logger.error('Failed to retrieve account', { error: error.message });
    res.status(500).json({ error: 'Failed to retrieve account' });
  }
});

// POST create new TikTok account
router.post('/', async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { username } = req.body;

    if (!username) {
      return res.status(400).json({ error: 'Username is required' });
    }

    // Fetch initial account data from TikTok
    const accountData = await fetchTikTokAccountData(username);

    await client.query('BEGIN');

    // Insert account
    const result = await client.query(`
      INSERT INTO tiktok_accounts (
        username, 
        profile_image_url, 
        followers, 
        follower_growth,
        posted_today,
        last_video_views,
        last_updated
      )
      VALUES ($1, $2, $3, $4, $5, $6, NOW())
      RETURNING *
    `, [
      accountData.username,
      accountData.profile_image_url,
      accountData.followers,
      0, // Initial growth is 0
      accountData.posted_today,
      accountData.last_video_views,
    ]);

    const account = result.rows[0];

    // Record initial follower count in history
    await client.query(`
      INSERT INTO follower_history (account_id, followers, recorded_at)
      VALUES ($1, $2, NOW())
    `, [account.id, accountData.followers]);

    await client.query('COMMIT');

    logger.info('Created new TikTok account', { 
      accountId: account.id, 
      username: account.username 
    });
    
    res.status(201).json(account);
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Failed to create account', { error: error.message });
    
    if (error.code === '23505') { // Unique violation
      res.status(409).json({ error: 'Account already exists' });
    } else {
      res.status(500).json({ error: error.message || 'Failed to create account' });
    }
  } finally {
    client.release();
  }
});

// PUT update account stats (manual refresh)
router.put('/update-stats', async (req, res) => {
  try {
    const accountsResult = await pool.query('SELECT id, username FROM tiktok_accounts');
    const accounts = accountsResult.rows;

    let updated = 0;
    for (const account of accounts) {
      try {
        const accountData = await fetchTikTokAccountData(account.username);
        
        await pool.query(`
          UPDATE tiktok_accounts
          SET 
            profile_image_url = $1,
            follower_growth = $2 - followers,
            followers = $2,
            posted_today = $3,
            last_video_views = $4,
            last_updated = NOW()
          WHERE id = $5
        `, [
          accountData.profile_image_url,
          accountData.followers,
          accountData.posted_today,
          accountData.last_video_views,
          account.id,
        ]);

        // Record in history
        await pool.query(`
          INSERT INTO follower_history (account_id, followers, recorded_at)
          VALUES ($1, $2, NOW())
        `, [account.id, accountData.followers]);

        updated++;
      } catch (error) {
        logger.error('Failed to update account', { 
          accountId: account.id, 
          error: error.message 
        });
      }
    }

    logger.info('Updated account stats', { updated, total: accounts.length });
    res.json({ message: `Updated ${updated} of ${accounts.length} accounts` });
  } catch (error) {
    logger.error('Failed to update stats', { error: error.message });
    res.status(500).json({ error: 'Failed to update stats' });
  }
});

// DELETE TikTok account
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      DELETE FROM tiktok_accounts
      WHERE id = $1
      RETURNING username
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Account not found' });
    }

    logger.info('Deleted TikTok account', { accountId: id });
    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    logger.error('Failed to delete account', { error: error.message });
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

module.exports = router;
