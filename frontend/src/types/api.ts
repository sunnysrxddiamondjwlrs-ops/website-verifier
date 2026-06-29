export type UserRole = 'admin' | 'user';
export type WebsiteCheckStatus = 'valid' | 'invalid' | 'unreachable';
export type ThemePreference = 'light' | 'dark' | 'system';

export interface ApiSuccess<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiError {
  success: false;
  message: string;
  errors: Array<{ field?: string; message: string }>;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResult {
  user: AuthUser;
  tokens: AuthTokens;
}

export interface SeoSignals {
  title: string | null;
  description: string | null;
  keywords: string[];
  canonical: string | null;
  robots: string | null;
  metaTagCount: number;
  hasSitemap: boolean;
  hasRobotsTxt: boolean;
}

export interface TechnologyFlags {
  shopify: boolean;
  wordpress: boolean;
  googleAnalytics: boolean;
  googleTagManager: boolean;
  facebookPixel: boolean;
}

export interface SocialMediaLinks {
  facebook?: string;
  instagram?: string;
  twitter?: string;
  linkedin?: string;
  youtube?: string;
  tiktok?: string;
}

export interface ImportantPages {
  contact?: string;
  about?: string;
  privacy?: string;
  terms?: string;
}

export interface WebsiteAnalysis {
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
}

export interface WebsiteCheckResult {
  id: string;
  analysis: WebsiteAnalysis;
  createdAt: string;
}

export interface ImportSummary {
  totalFound: number;
  processed: number;
  skipped: number;
  valid: number;
  invalid: number;
  unreachable: number;
  results: WebsiteCheckResult[];
}

export interface HistorySummary {
  id: string;
  url: string;
  finalUrl: string;
  status: WebsiteCheckStatus;
  score: number;
  httpsEnabled: boolean;
  statusCode: number;
  technologies: TechnologyFlags;
  createdAt: string;
}

export interface HistoryDetail {
  id: string;
  analysis: WebsiteAnalysis;
  createdAt: string;
}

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

export interface HistoryStats {
  totalWebsites: number;
  todayChecks: number;
  averageScore: number;
  statusBreakdown: Record<WebsiteCheckStatus, number>;
}

export interface ApiKey {
  id: string;
  label: string;
  last4: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export interface UserSettings {
  theme: ThemePreference;
  emailNotifications: boolean;
  apiKeys: ApiKey[];
}
