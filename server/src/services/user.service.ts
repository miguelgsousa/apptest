import prisma from '../lib/prisma';

export const getUserByEmail = (email: string) => {
  return prisma.user.findUnique({ where: { email } });
};

export const createUser = (email: string, passwordHash: string, role = 'admin') => {
  return prisma.user.create({
    data: {
      email,
      passwordHash,
      role,
    },
  });
};
