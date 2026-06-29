import { catchAsync } from '@/utils/catchAsync';
import { sendSuccess } from '@/utils/apiResponse';
import {
  getUserProfile,
  loginUser,
  refreshAuthTokens,
  registerUser,
} from '@/services/auth.service';
import type { AuthenticatedRequest } from '@/types';
import type { LoginInput, RefreshInput, RegisterInput } from '@/validators/auth.validator';

export const register = catchAsync(async (req, res) => {
  const { name, email, password } = req.body as RegisterInput;
  const result = await registerUser(name, email, password);
  sendSuccess(res, result, 'Registration successful', 201);
});

export const login = catchAsync(async (req, res) => {
  const { email, password } = req.body as LoginInput;
  const result = await loginUser(email, password);
  sendSuccess(res, result, 'Login successful');
});

export const profile = catchAsync(async (req, res) => {
  const { user } = req as AuthenticatedRequest;
  const data = await getUserProfile(user!.sub);
  sendSuccess(res, data, 'Profile fetched');
});

export const refresh = catchAsync(async (req, res) => {
  const { refreshToken } = req.body as RefreshInput;
  const result = await refreshAuthTokens(refreshToken);
  sendSuccess(res, result, 'Token refreshed');
});

export const logout = catchAsync(async (_req, res) => {
  // Stateless JWT: the client discards its tokens. The endpoint exists for a
  // clean client contract and as the seam for future refresh-token revocation.
  sendSuccess(res, null, 'Logout successful');
});
