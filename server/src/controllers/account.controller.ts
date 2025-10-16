import { Request, Response } from 'express';
import {
  createAccount,
  deleteAccountById,
  getAccountByHandle,
  getAccountById,
  getAccountMetrics,
  listAccounts,
} from '../services/account.service';
import { AppError } from '../utils/errors';

export const listAccountsController = async (req: Request, res: Response): Promise<void> => {
  const { limit = 20, offset = 0 } = req.query as { limit?: number; offset?: number };

  const { data, total } = await listAccounts(limit, offset);

  res.json({
    data,
    pagination: {
      total,
      limit,
      offset,
    },
  });
};

export const createAccountController = async (req: Request, res: Response): Promise<void> => {
  const { handle, displayName } = req.body as { handle: string; displayName?: string };

  const normalizedHandle = handle.trim().toLowerCase();

  const existingAccount = await getAccountByHandle(normalizedHandle);
  if (existingAccount) {
    throw new AppError('Account already exists for this handle', 409);
  }

  const account = await createAccount(normalizedHandle, displayName?.trim());

  res.status(201).json(account);
};

export const deleteAccountController = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params as { id: string };

  const existingAccount = await getAccountById(id);
  if (!existingAccount) {
    throw new AppError('Account not found', 404);
  }

  await deleteAccountById(id);

  res.status(204).send();
};

export const getAccountMetricsController = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params as { id: string };
  const { limit = 100, startDate, endDate } = req.query as {
    limit?: number;
    startDate?: string;
    endDate?: string;
  };

  const account = await getAccountById(id);
  if (!account) {
    throw new AppError('Account not found', 404);
  }

  const parsedStartDate = startDate ? new Date(startDate) : undefined;
  const parsedEndDate = endDate ? new Date(endDate) : undefined;

  const metrics = await getAccountMetrics(id, limit ?? 100, parsedStartDate, parsedEndDate);

  res.json({
    accountId: id,
    data: metrics,
  });
};
