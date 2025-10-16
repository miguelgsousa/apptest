import prisma from '../lib/prisma';

export const listAccounts = async (limit: number, offset: number) => {
  const [data, total] = await Promise.all([
    prisma.tikTokAccount.findMany({
      skip: offset,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.tikTokAccount.count(),
  ]);

  return { data, total };
};

export const createAccount = async (handle: string, displayName?: string | null) => {
  return prisma.tikTokAccount.create({
    data: {
      handle,
      displayName: displayName ?? null,
    },
  });
};

export const deleteAccountById = async (id: string) => {
  return prisma.tikTokAccount.delete({ where: { id } });
};

export const getAccountById = (id: string) => {
  return prisma.tikTokAccount.findUnique({ where: { id } });
};

export const getAccountByHandle = (handle: string) => {
  return prisma.tikTokAccount.findUnique({ where: { handle } });
};

export const getAccountMetrics = async (
  accountId: string,
  limit: number,
  startDate?: Date,
  endDate?: Date,
) => {
  return prisma.followerMetricSnapshot.findMany({
    where: {
      accountId,
      recordedAt: {
        gte: startDate,
        lte: endDate,
      },
    },
    orderBy: { recordedAt: 'desc' },
    take: limit,
  });
};
