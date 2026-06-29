import { http } from '@/services/http';
import type {
  ApiKey,
  ApiSuccess,
  AuthUser,
  ThemePreference,
  UserSettings,
} from '@/types/api';

export const fetchSettings = async (): Promise<UserSettings> => {
  const { data } = await http.get<ApiSuccess<UserSettings>>('/settings');
  return data.data;
};

export const updateProfile = async (payload: {
  name?: string;
  email?: string;
}): Promise<AuthUser> => {
  const { data } = await http.patch<ApiSuccess<AuthUser>>('/settings/profile', payload);
  return data.data;
};

export const changePassword = async (
  currentPassword: string,
  newPassword: string,
): Promise<void> => {
  await http.patch('/settings/password', { currentPassword, newPassword });
};

export const updatePreferences = async (payload: {
  theme?: ThemePreference;
  emailNotifications?: boolean;
}): Promise<UserSettings> => {
  const { data } = await http.patch<ApiSuccess<UserSettings>>(
    '/settings/preferences',
    payload,
  );
  return data.data;
};

export const createApiKey = async (
  label: string,
): Promise<{ key: string; apiKey: ApiKey }> => {
  const { data } = await http.post<ApiSuccess<{ key: string; apiKey: ApiKey }>>(
    '/settings/api-keys',
    { label },
  );
  return data.data;
};

export const revokeApiKey = async (id: string): Promise<void> => {
  await http.delete(`/settings/api-keys/${id}`);
};
