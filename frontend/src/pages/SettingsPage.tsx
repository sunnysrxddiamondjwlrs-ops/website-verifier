import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  changePassword,
  createApiKey,
  fetchSettings,
  revokeApiKey,
  updatePreferences,
  updateProfile,
} from '@/services/settings.service';
import { getApiErrorMessage } from '@/services/http';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Loader } from '@/components/ui/Loader';
import type { ApiKey, ThemePreference, UserSettings } from '@/types/api';

interface ProfileForm {
  name: string;
  email: string;
}
interface PasswordForm {
  currentPassword: string;
  newPassword: string;
}

export function SettingsPage() {
  const { user, setUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();

  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [newKeyLabel, setNewKeyLabel] = useState('');
  const [createdKey, setCreatedKey] = useState<string | null>(null);

  const profileForm = useForm<ProfileForm>({
    values: { name: user?.name ?? '', email: user?.email ?? '' },
  });
  const passwordForm = useForm<PasswordForm>({
    defaultValues: { currentPassword: '', newPassword: '' },
  });

  useEffect(() => {
    let active = true;
    fetchSettings()
      .then((data) => active && setSettings(data))
      .catch((error) => active && toast.error(getApiErrorMessage(error)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [toast]);

  const onSaveProfile = profileForm.handleSubmit(async (values) => {
    try {
      const updated = await updateProfile(values);
      setUser(updated);
      toast.success('Profile updated');
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  });

  const onChangePassword = passwordForm.handleSubmit(async (values) => {
    try {
      await changePassword(values.currentPassword, values.newPassword);
      passwordForm.reset();
      toast.success('Password changed');
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  });

  const onThemeChange = async (next: ThemePreference): Promise<void> => {
    setTheme(next);
    try {
      const updated = await updatePreferences({ theme: next });
      setSettings(updated);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const onToggleNotifications = async (value: boolean): Promise<void> => {
    try {
      const updated = await updatePreferences({ emailNotifications: value });
      setSettings(updated);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const onCreateKey = async (): Promise<void> => {
    if (!newKeyLabel.trim()) {
      return;
    }
    try {
      const { key, apiKey } = await createApiKey(newKeyLabel.trim());
      setSettings((current) =>
        current ? { ...current, apiKeys: [...current.apiKeys, apiKey] } : current,
      );
      setNewKeyLabel('');
      setCreatedKey(key);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const onRevokeKey = async (id: string): Promise<void> => {
    try {
      await revokeApiKey(id);
      setSettings((current) =>
        current ? { ...current, apiKeys: current.apiKeys.filter((k) => k.id !== id) } : current,
      );
      toast.success('API key revoked');
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  if (loading) {
    return <Loader label="Loading settings…" />;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Settings</h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Profile" subtitle="Update your account details" />
          <form onSubmit={onSaveProfile} className="space-y-4">
            <Input label="Name" {...profileForm.register('name', { required: 'Name is required' })} error={profileForm.formState.errors.name?.message} />
            <Input label="Email" type="email" {...profileForm.register('email', { required: 'Email is required' })} error={profileForm.formState.errors.email?.message} />
            <Button type="submit" isLoading={profileForm.formState.isSubmitting}>
              Save profile
            </Button>
          </form>
        </Card>

        <Card>
          <CardHeader title="Password" subtitle="Change your password" />
          <form onSubmit={onChangePassword} className="space-y-4">
            <Input
              label="Current password"
              type="password"
              {...passwordForm.register('currentPassword', { required: 'Required' })}
              error={passwordForm.formState.errors.currentPassword?.message}
            />
            <Input
              label="New password"
              type="password"
              {...passwordForm.register('newPassword', {
                required: 'Required',
                minLength: { value: 8, message: 'At least 8 characters' },
              })}
              error={passwordForm.formState.errors.newPassword?.message}
            />
            <Button type="submit" isLoading={passwordForm.formState.isSubmitting}>
              Change password
            </Button>
          </form>
        </Card>

        <Card>
          <CardHeader title="Preferences" subtitle="Appearance & notifications" />
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-700 dark:text-slate-200">Theme</span>
              <select
                value={theme}
                onChange={(event) => void onThemeChange(event.target.value as ThemePreference)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
                <option value="system">System</option>
              </select>
            </div>
            <label className="flex items-center justify-between">
              <span className="text-sm text-slate-700 dark:text-slate-200">Email notifications</span>
              <input
                type="checkbox"
                checked={settings?.emailNotifications ?? true}
                onChange={(event) => void onToggleNotifications(event.target.checked)}
                className="h-4 w-4 accent-brand-600"
              />
            </label>
          </div>
        </Card>

        <Card>
          <CardHeader title="API Keys" subtitle="For programmatic access" />
          <div className="space-y-4">
            <div className="flex gap-2">
              <input
                value={newKeyLabel}
                onChange={(event) => setNewKeyLabel(event.target.value)}
                placeholder="Key label (e.g. CI pipeline)"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              />
              <Button onClick={onCreateKey} disabled={!newKeyLabel.trim()}>
                Generate
              </Button>
            </div>

            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {(settings?.apiKeys ?? []).map((apiKey: ApiKey) => (
                <li key={apiKey.id} className="flex items-center justify-between py-2">
                  <div>
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{apiKey.label}</p>
                    <p className="text-xs text-slate-400">••••{apiKey.last4} · {new Date(apiKey.createdAt).toLocaleDateString()}</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => void onRevokeKey(apiKey.id)}>
                    Revoke
                  </Button>
                </li>
              ))}
              {(settings?.apiKeys.length ?? 0) === 0 && (
                <li className="py-3 text-sm text-slate-400">No API keys yet.</li>
              )}
            </ul>
          </div>
        </Card>
      </div>

      <Modal
        open={Boolean(createdKey)}
        title="API key created"
        onClose={() => setCreatedKey(null)}
      >
        <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">
          Copy this key now — it will not be shown again.
        </p>
        <code className="block break-all rounded-lg bg-slate-100 p-3 text-sm text-slate-800 dark:bg-slate-800 dark:text-slate-100">
          {createdKey}
        </code>
      </Modal>
    </div>
  );
}
