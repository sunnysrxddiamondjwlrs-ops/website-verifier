import { Router } from 'express';
import {
  deleteApiKey,
  fetchSettings,
  patchPassword,
  patchPreferences,
  patchProfile,
  postApiKey,
} from '@/controllers/settings.controller';
import { protect } from '@/middleware/auth';
import { validate } from '@/middleware/validate';
import {
  apiKeyIdSchema,
  changePasswordSchema,
  createApiKeySchema,
  updatePreferencesSchema,
  updateProfileSchema,
} from '@/validators/settings.validator';

export const settingsRoutes = Router();

settingsRoutes.use(protect);

settingsRoutes.get('/', fetchSettings);
settingsRoutes.patch('/profile', validate({ body: updateProfileSchema }), patchProfile);
settingsRoutes.patch('/password', validate({ body: changePasswordSchema }), patchPassword);
settingsRoutes.patch('/preferences', validate({ body: updatePreferencesSchema }), patchPreferences);
settingsRoutes.post('/api-keys', validate({ body: createApiKeySchema }), postApiKey);
settingsRoutes.delete('/api-keys/:keyId', validate({ params: apiKeyIdSchema }), deleteApiKey);
