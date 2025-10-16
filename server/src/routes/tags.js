const express = require('express');
const router = express.Router();
const { pool } = require('../db/connection');
const logger = require('../utils/logger');

router.get('/', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM tags ORDER BY created_at DESC;');
    res.json({ tags: rows });
  } catch (error) {
    logger.error('Failed to fetch tags', { error: error.message });
    res.status(500).json({ error: 'Failed to load tags' });
  }
});

router.post('/', async (req, res) => {
  const { name, color } = req.body;
  if (!name || !color) {
    return res.status(400).json({ error: 'Name and color are required' });
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO tags (name, color)
       VALUES ($1, $2)
       ON CONFLICT (name) DO NOTHING
       RETURNING *;`,
      [name, color],
    );

    if (rows.length === 0) {
      return res.status(409).json({ error: 'Tag already exists' });
    }

    res.status(201).json(rows[0]);
  } catch (error) {
    logger.error('Failed to create tag', { error: error.message });
    res.status(500).json({ error: 'Failed to create tag' });
  }
});

router.put('/', async (req, res) => {
  const { id, name, color } = req.body;
  if (!id || !name || !color) {
    return res.status(400).json({ error: 'ID, name, and color are required' });
  }

  try {
    const { rows } = await pool.query(
      `UPDATE tags SET name = $1, color = $2
       WHERE id = $3
       RETURNING *;`,
      [name, color, id],
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Tag not found' });
    }

    res.json(rows[0]);
  } catch (error) {
    logger.error('Failed to update tag', { error: error.message });
    res.status(500).json({ error: 'Failed to update tag' });
  }
});

router.delete('/', async (req, res) => {
  const { id } = req.body;
  if (!id) {
    return res.status(400).json({ error: 'ID is required' });
  }

  try {
    const { rowCount } = await pool.query('DELETE FROM tags WHERE id = $1;', [id]);

    if (rowCount === 0) {
      return res.status(404).json({ error: 'Tag not found' });
    }

    res.json({ message: 'Tag deleted' });
  } catch (error) {
    logger.error('Failed to delete tag', { error: error.message });
    res.status(500).json({ error: 'Failed to delete tag' });
  }
});

module.exports = router;
