require('dotenv').config();
const { pool } = require('./connection');
const logger = require('../utils/logger');

const migrate = async () => {
  const client = await pool.connect();
  try {
    logger.info('Running migrations');
    await client.query('BEGIN');
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Version 1
    const result = await client.query('SELECT version FROM schema_migrations WHERE version = $1', [1]);
    if (result.rowCount === 0) {
      await client.query(`
        INSERT INTO schema_migrations (version)
        VALUES (1);
      `);
    }

    await client.query('COMMIT');
    logger.info('Migrations applied');
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Migration failed', { error: error.message });
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
};

if (require.main === module) {
  migrate()
    .then(() => {
      process.exit(0);
    })
    .catch((error) => {
      logger.error('Migration process failed', { error: error.message });
      process.exit(1);
    });
}

module.exports = { migrate };
