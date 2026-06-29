import type { Request } from 'express';

export type UserRole = 'admin' | 'user';

export type TokenType = 'access' | 'refresh';

/** Decoded JWT payload carried on authenticated requests. */
export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  type: TokenType;
}

/** Express request after the `protect` middleware has attached the user. */
export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
}

/** Generic, reusable pagination shape used by list endpoints. */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  items: T[];
  pagination: PaginationMeta;
}
