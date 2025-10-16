import env from '../config/env';
import logger from '../config/logger';
import prisma from '../lib/prisma';
import { createUser, getUserByEmail } from '../services/user.service';
import { hashPassword } from './password';

export const seedAdminUser = async (): Promise<void> => {
  const existingAdmin = await getUserByEmail(env.ADMIN_EMAIL);

  if (existingAdmin) {
    return;
  }

  const passwordHash = await hashPassword(env.ADMIN_PASSWORD);

  await createUser(env.ADMIN_EMAIL, passwordHash, 'admin');
  logger.info({ email: env.ADMIN_EMAIL }, 'Seeded default admin user');
};

export const runSeeders = async (): Promise<void> => {
  try {
    await prisma.$connect();
    await seedAdminUser();
  } finally {
    await prisma.$disconnect();
  }
};
