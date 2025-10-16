import jwt, { SignOptions } from 'jsonwebtoken';
import env from '../config/env';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: string;
}

export const signAccessToken = (
  payload: AccessTokenPayload,
  expiresIn: SignOptions['expiresIn'] = '1h',
): string => {
  const options: SignOptions = { expiresIn };
  return jwt.sign(payload, env.JWT_SECRET, options);
};

export const verifyAccessToken = (token: string): AccessTokenPayload => {
  return jwt.verify(token, env.JWT_SECRET) as AccessTokenPayload;
};
