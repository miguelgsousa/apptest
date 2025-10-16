import { Request, Response } from 'express';
import { getUserByEmail } from '../services/user.service';
import { AppError } from '../utils/errors';
import { verifyPassword } from '../utils/password';
import { signAccessToken } from '../utils/token';

export const login = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body as { email: string; password: string };

  const user = await getUserByEmail(email);

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isValid = await verifyPassword(password, user.passwordHash);

  if (!isValid) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = signAccessToken({ sub: user.id, email: user.email, role: user.role });

  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
    },
  });
};
