const express = require('express');
const router = express.Router();
const { pool } = require('../db/connection');
const logger = require('../utils/logger');
const { fetchTikTokAccountData } = require('../services/tiktok-service');

router.get('/', async (_req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        a.*,
        COALESCE(
          json_agg(json_build_object('id', t.id, 'name', t.name, 'color', t.color))
            FILTER (WHERE t.id IS NOT NULL),
          '[]'
        ) AS tags
      FROM tiktok_accounts a
      LEFT JOIN account_tags at ON a.id = at.account_id
      LEFT JOIN tags t ON at.tag_id = t.id
      GROUP BY a.id
      ORDER BY a.created_at DESC;
    `);

    res.json({ accounts: rows });
  } catch (error) {
    logger.error('Failed to fetch accounts', { error: error.message });
    res.status(500).json({ error: 'Failed to load accounts' });
  }
});

router.post('/', async (req, res) => {
  const { username } = req.body;
  if (!username) {
    return res.status(400).json({ error: 'Username is required' });
  }

  const client = await pool.connect();
  try {
    const accountData = await fetchTikTokAccountData(username);
    await client.query('BEGIN');

    const { rows } = await client.query(
      `INSERT INTO tiktok_accounts (username, profile_image_url, followers, follower_growth, posted_today, last_video_views)
       VALUES ($1, $2, $3, 0, $4, $5)
       ON CONFLICT (username) DO NOTHING
       RETURNING *;`,
      [
        accountData.username || username,
        accountData.profile_image_url,
        accountData.followers,
        accountData.posted_today,
        accountData.last_video_views,
      ],
    );

    if (rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Account already exists' });
    }

    const account = rows[0];

    await client.query(
      `INSERT INTO follower_history (account_id, followers)
       VALUES ($1, $2);`,
      [account.id, account.followers],
    );

    await client.query('COMMIT');

    res.status(201).json(account);
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Failed to create account', { error: error.message });
    res.status(500).json({ error: 'Failed to create account' });
  } finally {
    client.release();
  }
});

router.put('/update-stats', async (_req, res) => {
  try {
    const { rows: accounts } = await pool.query('SELECT id, username, followers FROM tiktok_accounts;');
    let updated = 0;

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

        updated += 1;
      } catch (innerError) {
        logger.error('Failed to update account', {
          accountId: account.id,
          error: innerError.message,
        });
      }
    }

    res.json({ message: `Updated ${updated} accounts` });
  } catch (error) {
    logger.error('Failed to update accounts', { error: error.message });
    res.status(500).json({ error: 'Failed to update accounts' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { rowCount } = await pool.query('DELETE FROM tiktok_accounts WHERE id = $1;', [id]);

    if (rowCount === 0) {
      return res.status(404).json({ error: 'Account not found' });
    }

    res.json({ message: 'Account deleted' });
  } catch (error) {
    logger.error('Failed to delete account', { error: error.message });
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

module.exports = router;
