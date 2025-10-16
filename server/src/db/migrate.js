require('dotenv').config();
const { pool } = require('./connection');
const logger = require('../utils/logger');

/**
 * Run database migrations
 * This script can be extended to handle versioned migrations
 */
const runMigrations = async () => {
  const client = await pool.connect();
  
  try {
    logger.info('Starting database migrations...');

    // Start transaction
    await client.query('BEGIN');

    // Migration 001: Create initial schema
    logger.info('Running migration 001: Create initial schema');
    
    await client.query(`
      CREATE TABLE IF NOT EXISTS tiktok_accounts (
        id SERIAL PRIMARY KEY,
        username VARCHAR(255) UNIQUE NOT NULL,
        profile_image_url TEXT,
        followers INTEGER DEFAULT 0,
        follower_growth INTEGER DEFAULT 0,
        posted_today BOOLEAN DEFAULT FALSE,
        last_video_views INTEGER DEFAULT 0,
        last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS tags (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) UNIQUE NOT NULL,
        color VARCHAR(7) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS account_tags (
        account_id INTEGER REFERENCES tiktok_accounts(id) ON DELETE CASCADE,
        tag_id INTEGER REFERENCES tags(id) ON DELETE CASCADE,
        PRIMARY KEY (account_id, tag_id)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS follower_history (
        id SERIAL PRIMARY KEY,
        account_id INTEGER REFERENCES tiktok_accounts(id) ON DELETE CASCADE,
        followers INTEGER NOT NULL,
        recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Create indexes
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_tiktok_accounts_username 
      ON tiktok_accounts(username);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_follower_history_account_id 
      ON follower_history(account_id);
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_follower_history_recorded_at 
      ON follower_history(recorded_at);
    `);

    // Migration tracking table
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Record migration
    await client.query(`
      INSERT INTO schema_migrations (version)
      VALUES (1)
      ON CONFLICT (version) DO NOTHING;
    `);

    // Commit transaction
    await client.query('COMMIT');

    logger.info('Database migrations completed successfully');
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Migration failed', { error: error.message });
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
};

// Run migrations if executed directly
if (require.main === module) {
  runMigrations()
    .then(() => {
      console.log('Migrations completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration failed:', error);
      process.exit(1);
    });
}

module.exports = { runMigrations };
