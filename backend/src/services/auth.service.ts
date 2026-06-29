import { User, type UserDocument } from '@/models/User';
import { generateAuthTokens, verifyToken, type AuthTokens } from '@/services/token.service';
import { AppError } from '@/utils/AppError';
import type { UserRole } from '@/types';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthResult {
  user: PublicUser;
  tokens: AuthTokens;
}

const toPublicUser = (user: UserDocument): PublicUser => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
});

export const registerUser = async (
  name: string,
  email: string,
  password: string,
): Promise<AuthResult> => {
  const existing = await User.findOne({ email }).lean();
  if (existing) {
    throw AppError.conflict('Email is already registered', [
      { field: 'email', message: 'Email is already registered' },
    ]);
  }

  const user = await User.create({ name, email, password });
  const tokens = generateAuthTokens({ id: user.id, email: user.email, role: user.role });

  return { user: toPublicUser(user), tokens };
};

export const loginUser = async (email: string, password: string): Promise<AuthResult> => {
  // Password is `select: false`, so request it explicitly for comparison.
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw AppError.unauthorized('Invalid email or password');
  }

  const tokens = generateAuthTokens({ id: user.id, email: user.email, role: user.role });
  return { user: toPublicUser(user), tokens };
};

export const getUserProfile = async (userId: string): Promise<PublicUser> => {
  const user = await User.findById(userId);
  if (!user) {
    throw AppError.notFound('User not found');
  }
  return toPublicUser(user);
};

export const refreshAuthTokens = async (
  refreshToken: string,
): Promise<{ tokens: AuthTokens }> => {
  const payload = verifyToken(refreshToken, 'refresh');

  const user = await User.findById(payload.sub);
  if (!user) {
    throw AppError.unauthorized('Invalid refresh token');
  }

  const tokens = generateAuthTokens({ id: user.id, email: user.email, role: user.role });
  return { tokens };
};
