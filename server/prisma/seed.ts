import env from '../src/config/env';
import logger from '../src/config/logger';
import { runSeeders } from '../src/utils/seed';

void (async () => {
  logger.info(`Running seeders in ${env.NODE_ENV} mode`);
  try {
    await runSeeders();
    logger.info('Database seed completed successfully');
    process.exit(0);
  } catch (error) {
    logger.error({ err: error }, 'Database seed failed');
    process.exit(1);
  }
})();
