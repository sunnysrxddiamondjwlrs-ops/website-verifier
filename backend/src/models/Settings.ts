import { Schema, model, type HydratedDocument, type Model, type Types } from 'mongoose';

export type ThemePreference = 'light' | 'dark' | 'system';

export interface IApiKey {
  _id: Types.ObjectId;
  label: string;
  hash: string;
  last4: string;
  createdAt: Date;
  lastUsedAt: Date | null;
}

export interface ISettings {
  user: Types.ObjectId;
  theme: ThemePreference;
  emailNotifications: boolean;
  apiKeys: Types.DocumentArray<IApiKey>;
  createdAt: Date;
  updatedAt: Date;
}

export type SettingsDocument = HydratedDocument<ISettings>;
type SettingsModel = Model<ISettings>;

const apiKeySchema = new Schema<IApiKey>(
  {
    label: { type: String, required: true, trim: true, maxlength: 50 },
    hash: { type: String, required: true, select: false },
    last4: { type: String, required: true },
    lastUsedAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

const settingsSchema = new Schema<ISettings, SettingsModel>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    theme: { type: String, enum: ['light', 'dark', 'system'], default: 'system' },
    emailNotifications: { type: Boolean, default: true },
    apiKeys: { type: [apiKeySchema], default: [] },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        const record = ret as Record<string, unknown>;
        delete record.__v;
        return record;
      },
    },
  },
);

export const Settings = model<ISettings, SettingsModel>('Settings', settingsSchema);
