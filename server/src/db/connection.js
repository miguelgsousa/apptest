const { Pool } = require('pg');
const logger = require('../utils/logger');

// Create connection pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

// Log pool errors
pool.on('error', (err) => {
  logger.error('Unexpected database pool error', { error: err.message });
});

// Initialize database schema
const initDatabase = async () => {
  const client = await pool.connect();
  try {
    logger.info('Initializing database schema...');

    // Create tables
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

    // Create indexes for better performance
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

    logger.info('Database schema initialized successfully');
  } catch (error) {
    logger.error('Failed to initialize database', { error: error.message });
    throw error;
  } finally {
    client.release();
  }
};

module.exports = {
  pool,
  initDatabase,
};
