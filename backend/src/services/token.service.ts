import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '@/config/env';
import { AppError } from '@/utils/AppError';
import type { JwtPayload, TokenType, UserRole } from '@/types';

export interface TokenSubject {
  id: string;
  email: string;
  role: UserRole;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

const sign = (
  subject: TokenSubject,
  type: TokenType,
  secret: string,
  expiresIn: string,
): string =>
  jwt.sign({ email: subject.email, role: subject.role, type }, secret, {
    subject: subject.id,
    expiresIn: expiresIn as SignOptions['expiresIn'],
  });

export const signAccessToken = (subject: TokenSubject): string =>
  sign(subject, 'access', env.jwt.accessSecret, env.jwt.accessExpiresIn);

export const signRefreshToken = (subject: TokenSubject): string =>
  sign(subject, 'refresh', env.jwt.refreshSecret, env.jwt.refreshExpiresIn);

export const generateAuthTokens = (subject: TokenSubject): AuthTokens => ({
  accessToken: signAccessToken(subject),
  refreshToken: signRefreshToken(subject),
});

/** Verifies a token of the expected type and returns the normalized payload. */
export const verifyToken = (token: string, type: TokenType): JwtPayload => {
  const secret = type === 'access' ? env.jwt.accessSecret : env.jwt.refreshSecret;

  try {
    const decoded = jwt.verify(token, secret) as jwt.JwtPayload & {
      email?: string;
      role?: UserRole;
      type?: TokenType;
    };

    if (decoded.type !== type || !decoded.sub || !decoded.email || !decoded.role) {
      throw AppError.unauthorized('Invalid token');
    }

    return { sub: decoded.sub, email: decoded.email, role: decoded.role, type };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw AppError.unauthorized('Invalid or expired token');
  }
};
