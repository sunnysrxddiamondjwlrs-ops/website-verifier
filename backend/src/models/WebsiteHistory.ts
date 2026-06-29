import { Schema, model, type HydratedDocument, type Model, type Types } from 'mongoose';
import type {
  ImportantPages,
  SeoSignals,
  SocialMediaLinks,
  TechnologyFlags,
  WebsiteCheckStatus,
} from '@/types/website';

export interface IWebsiteHistory {
  user: Types.ObjectId;
  url: string;
  finalUrl: string;
  httpsEnabled: boolean;
  statusCode: number;
  responseTimeMs: number;
  status: WebsiteCheckStatus;
  score: number;
  seo: SeoSignals;
  emails: string[];
  phones: string[];
  social: SocialMediaLinks;
  pages: ImportantPages;
  technologies: TechnologyFlags;
  createdAt: Date;
  updatedAt: Date;
}

export type WebsiteHistoryDocument = HydratedDocument<IWebsiteHistory>;
type WebsiteHistoryModel = Model<IWebsiteHistory>;

const seoSchema = new Schema<SeoSignals>(
  {
    title: { type: String, default: null },
    description: { type: String, default: null },
    keywords: { type: [String], default: [] },
    canonical: { type: String, default: null },
    robots: { type: String, default: null },
    metaTagCount: { type: Number, default: 0 },
    hasSitemap: { type: Boolean, default: false },
    hasRobotsTxt: { type: Boolean, default: false },
  },
  { _id: false },
);

const socialSchema = new Schema<SocialMediaLinks>(
  {
    facebook: String,
    instagram: String,
    twitter: String,
    linkedin: String,
    youtube: String,
    tiktok: String,
  },
  { _id: false },
);

const pagesSchema = new Schema<ImportantPages>(
  {
    contact: String,
    about: String,
    privacy: String,
    terms: String,
  },
  { _id: false },
);

const technologiesSchema = new Schema<TechnologyFlags>(
  {
    shopify: { type: Boolean, default: false },
    wordpress: { type: Boolean, default: false },
    googleAnalytics: { type: Boolean, default: false },
    googleTagManager: { type: Boolean, default: false },
    facebookPixel: { type: Boolean, default: false },
  },
  { _id: false },
);

const websiteHistorySchema = new Schema<IWebsiteHistory, WebsiteHistoryModel>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    url: { type: String, required: true, trim: true },
    finalUrl: { type: String, required: true, trim: true },
    httpsEnabled: { type: Boolean, required: true },
    statusCode: { type: Number, required: true },
    responseTimeMs: { type: Number, required: true },
    status: {
      type: String,
      enum: ['valid', 'invalid', 'unreachable'],
      required: true,
    },
    score: { type: Number, required: true, min: 0, max: 100 },
    seo: { type: seoSchema, required: true },
    emails: { type: [String], default: [] },
    phones: { type: [String], default: [] },
    social: { type: socialSchema, default: {} },
    pages: { type: pagesSchema, default: {} },
    technologies: { type: technologiesSchema, required: true },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        const record = ret as Record<string, unknown>;
        delete record.__v;
        return record;
      },
    },
  },
);

// History is always queried per-user, newest first — compound index supports it.
websiteHistorySchema.index({ user: 1, createdAt: -1 });
// Supports text search over the URL in the History module.
websiteHistorySchema.index({ user: 1, url: 1 });

export const WebsiteHistory = model<IWebsiteHistory, WebsiteHistoryModel>(
  'WebsiteHistory',
  websiteHistorySchema,
);
