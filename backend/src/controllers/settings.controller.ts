import { catchAsync } from '@/utils/catchAsync';
import { sendSuccess } from '@/utils/apiResponse';
import {
  changePassword,
  createApiKey,
  getSettings,
  revokeApiKey,
  updatePreferences,
  updateProfile,
} from '@/services/settings.service';
import type { AuthenticatedRequest } from '@/types';
import type {
  ApiKeyIdParam,
  ChangePasswordInput,
  CreateApiKeyInput,
  UpdatePreferencesInput,
  UpdateProfileInput,
} from '@/validators/settings.validator';

export const fetchSettings = catchAsync(async (req, res) => {
  const { user } = req as AuthenticatedRequest;
  const settings = await getSettings(user!.sub);
  sendSuccess(res, settings, 'Settings fetched');
});

export const patchProfile = catchAsync(async (req, res) => {
  const { user } = req as AuthenticatedRequest;
  const updated = await updateProfile(user!.sub, req.body as UpdateProfileInput);
  sendSuccess(res, updated, 'Profile updated');
});

export const patchPassword = catchAsync(async (req, res) => {
  const { user } = req as AuthenticatedRequest;
  const { currentPassword, newPassword } = req.body as ChangePasswordInput;
  await changePassword(user!.sub, currentPassword, newPassword);
  sendSuccess(res, null, 'Password changed');
});

export const patchPreferences = catchAsync(async (req, res) => {
  const { user } = req as AuthenticatedRequest;
  const settings = await updatePreferences(user!.sub, req.body as UpdatePreferencesInput);
  sendSuccess(res, settings, 'Preferences updated');
});

export const postApiKey = catchAsync(async (req, res) => {
  const { user } = req as AuthenticatedRequest;
  const { label } = req.body as CreateApiKeyInput;
  const result = await createApiKey(user!.sub, label);
  sendSuccess(res, result, 'API key created — copy it now, it will not be shown again', 201);
});

export const deleteApiKey = catchAsync(async (req, res) => {
  const { user } = req as AuthenticatedRequest;
  const { keyId } = req.params as unknown as ApiKeyIdParam;
  await revokeApiKey(user!.sub, keyId);
  sendSuccess(res, null, 'API key revoked');
});
