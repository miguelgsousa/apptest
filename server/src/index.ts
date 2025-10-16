import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import app from './app';
import env from './config/env';
import logger from './config/logger';
import prisma from './lib/prisma';
import { seedAdminUser } from './utils/seed';

const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: '*',
  },
});

io.on('connection', (socket) => {
  logger.debug({ socketId: socket.id }, 'Socket connected');
  socket.on('disconnect', () => {
    logger.debug({ socketId: socket.id }, 'Socket disconnected');
  });
});

app.set('io', io);


const start = async (): Promise<void> => {
  try {
    await prisma.$connect();
    await seedAdminUser();
    server.listen(env.PORT, () => {
      logger.info(`Server listening on port ${env.PORT}`);
    });
  } catch (error) {
    logger.error({ err: error }, 'Failed to start server');
    process.exit(1);
  }
};

const shutdown = async () => {
  logger.info('Shutting down server');
  io.close();
  await prisma.$disconnect();
  await new Promise<void>((resolve) => {
    server.close(() => resolve());
  });
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

void start();
