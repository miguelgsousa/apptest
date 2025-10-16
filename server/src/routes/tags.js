const express = require('express');
const router = express.Router();
const { pool } = require('../db/connection');
const logger = require('../utils/logger');

// GET all tags
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT * FROM tags
      ORDER BY created_at DESC
    `);

    logger.info('Retrieved tags', { count: result.rows.length });
    res.json({ tags: result.rows });
  } catch (error) {
    logger.error('Failed to retrieve tags', { error: error.message });
    res.status(500).json({ error: 'Failed to retrieve tags' });
  }
});

// POST create new tag
router.post('/', async (req, res) => {
  try {
    const { name, color } = req.body;

    if (!name || !color) {
      return res.status(400).json({ error: 'Name and color are required' });
    }

    const result = await pool.query(`
      INSERT INTO tags (name, color)
      VALUES ($1, $2)
      RETURNING *
    `, [name, color]);

    const tag = result.rows[0];
    logger.info('Created new tag', { tagId: tag.id, name: tag.name });
    res.status(201).json(tag);
  } catch (error) {
    logger.error('Failed to create tag', { error: error.message });
    
    if (error.code === '23505') { // Unique violation
      res.status(409).json({ error: 'Tag with this name already exists' });
    } else {
      res.status(500).json({ error: 'Failed to create tag' });
    }
  }
});

// PUT update tag
router.put('/', async (req, res) => {
  try {
    const { id, name, color } = req.body;

    if (!id || !name || !color) {
      return res.status(400).json({ error: 'ID, name, and color are required' });
    }

    const result = await pool.query(`
      UPDATE tags
      SET name = $1, color = $2
      WHERE id = $3
      RETURNING *
    `, [name, color, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tag not found' });
    }

    const tag = result.rows[0];
    logger.info('Updated tag', { tagId: tag.id, name: tag.name });
    res.json(tag);
  } catch (error) {
    logger.error('Failed to update tag', { error: error.message });
    
    if (error.code === '23505') { // Unique violation
      res.status(409).json({ error: 'Tag with this name already exists' });
    } else {
      res.status(500).json({ error: 'Failed to update tag' });
    }
  }
});

// DELETE tag
router.delete('/', async (req, res) => {
  try {
    const { id } = req.body;

    if (!id) {
      return res.status(400).json({ error: 'ID is required' });
    }

    const result = await pool.query(`
      DELETE FROM tags
      WHERE id = $1
      RETURNING name
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tag not found' });
    }

    logger.info('Deleted tag', { tagId: id });
    res.json({ message: 'Tag deleted successfully' });
  } catch (error) {
    logger.error('Failed to delete tag', { error: error.message });
    res.status(500).json({ error: 'Failed to delete tag' });
  }
});

module.exports = router;
