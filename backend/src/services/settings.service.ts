import crypto from 'crypto';
import { Settings, type SettingsDocument } from '@/models/Settings';
import { User } from '@/models/User';
import { AppError } from '@/utils/AppError';
import type { PublicUser } from '@/services/auth.service';
import type { ThemePreference } from '@/models/Settings';
import type { JwtPayload } from '@/types';

export interface PublicApiKey {
  id: string;
  label: string;
  last4: string;
  createdAt: Date;
  lastUsedAt: Date | null;
}

export interface PublicSettings {
  theme: ThemePreference;
  emailNotifications: boolean;
  apiKeys: PublicApiKey[];
}

const generateApiKey = (): string => `srx_${crypto.randomBytes(24).toString('hex')}`;
const hashApiKey = (key: string): string =>
  crypto.createHash('sha256').update(key).digest('hex');

const toPublicApiKey = (apiKey: {
  _id: { toString(): string };
  label: string;
  last4: string;
  createdAt: Date;
  lastUsedAt: Date | null;
}): PublicApiKey => ({
  id: apiKey._id.toString(),
  label: apiKey.label,
  last4: apiKey.last4,
  createdAt: apiKey.createdAt,
  lastUsedAt: apiKey.lastUsedAt,
});

const toPublicSettings = (settings: SettingsDocument): PublicSettings => ({
  theme: settings.theme,
  emailNotifications: settings.emailNotifications,
  apiKeys: settings.apiKeys.map(toPublicApiKey),
});

const getOrCreateSettings = async (userId: string): Promise<SettingsDocument> => {
  const existing = await Settings.findOne({ user: userId });
  if (existing) {
    return existing;
  }
  return Settings.create({ user: userId });
};

export const getSettings = async (userId: string): Promise<PublicSettings> =>
  toPublicSettings(await getOrCreateSettings(userId));

export const updatePreferences = async (
  userId: string,
  updates: { theme?: ThemePreference; emailNotifications?: boolean },
): Promise<PublicSettings> => {
  const settings = await getOrCreateSettings(userId);
  if (updates.theme !== undefined) {
    settings.theme = updates.theme;
  }
  if (updates.emailNotifications !== undefined) {
    settings.emailNotifications = updates.emailNotifications;
  }
  await settings.save();
  return toPublicSettings(settings);
};

export const createApiKey = async (
  userId: string,
  label: string,
): Promise<{ key: string; apiKey: PublicApiKey }> => {
  const settings = await getOrCreateSettings(userId);
  const key = generateApiKey();

  settings.apiKeys.push({
    label,
    hash: hashApiKey(key),
    last4: key.slice(-4),
    lastUsedAt: null,
  });
  await settings.save();

  const created = settings.apiKeys[settings.apiKeys.length - 1];
  // The plaintext key is returned exactly once — only its hash is stored.
  return { key, apiKey: toPublicApiKey(created) };
};

/**
 * Resolves a plaintext API key to its owning user principal, or null if no key
 * matches. Stamps `lastUsedAt` on a successful match. Used by the authentication
 * middleware to allow programmatic (non-browser) access.
 */
export const authenticateApiKey = async (
  plainKey: string,
): Promise<JwtPayload | null> => {
  const hash = hashApiKey(plainKey);

  // `hash` is select:false — request it explicitly so we can match the subdoc.
  const settings = await Settings.findOne({ 'apiKeys.hash': hash }).select(
    '+apiKeys.hash',
  );
  if (!settings) {
    return null;
  }

  const apiKey = settings.apiKeys.find((key) => key.hash === hash);
  if (!apiKey) {
    return null;
  }

  apiKey.lastUsedAt = new Date();
  await settings.save();

  const user = await User.findById(settings.user);
  if (!user) {
    return null;
  }

  return { sub: user.id, email: user.email, role: user.role, type: 'access' };
};

export const revokeApiKey = async (userId: string, keyId: string): Promise<void> => {
  const settings = await getOrCreateSettings(userId);
  const apiKey = settings.apiKeys.id(keyId);
  if (!apiKey) {
    throw AppError.notFound('API key not found');
  }
  apiKey.deleteOne();
  await settings.save();
};

export const updateProfile = async (
  userId: string,
  updates: { name?: string; email?: string },
): Promise<PublicUser> => {
  const user = await User.findById(userId);
  if (!user) {
    throw AppError.notFound('User not found');
  }

  if (updates.email && updates.email !== user.email) {
    const taken = await User.exists({ email: updates.email, _id: { $ne: user.id } });
    if (taken) {
      throw AppError.conflict('Email is already in use', [
        { field: 'email', message: 'Email is already in use' },
      ]);
    }
    user.email = updates.email;
  }
  if (updates.name) {
    user.name = updates.name;
  }

  await user.save();
  return { id: user.id, name: user.name, email: user.email, role: user.role };
};

export const changePassword = async (
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> => {
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw AppError.notFound('User not found');
  }

  const matches = await user.comparePassword(currentPassword);
  if (!matches) {
    throw AppError.unauthorized('Current password is incorrect');
  }

  user.password = newPassword; // pre-save hook re-hashes
  await user.save();
};
