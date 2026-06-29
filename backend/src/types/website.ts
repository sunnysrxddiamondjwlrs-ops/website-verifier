export type WebsiteCheckStatus = 'valid' | 'invalid' | 'unreachable';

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

export interface TechnologyFlags {
  shopify: boolean;
  wordpress: boolean;
  googleAnalytics: boolean;
  googleTagManager: boolean;
  facebookPixel: boolean;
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

/** Full result of analyzing a single website. */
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
