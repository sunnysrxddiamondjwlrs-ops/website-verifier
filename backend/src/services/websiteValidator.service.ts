import axios, { type AxiosResponse } from 'axios';
import * as cheerio from 'cheerio';
import type { CheerioAPI } from 'cheerio';
import { logger } from '@/config/logger';
import { computeValidationScore } from '@/utils/scoring';
import { getOrigin, normalizeUrl, resolveUrl } from '@/utils/url';
import type {
  ImportantPages,
  SeoSignals,
  SocialMediaLinks,
  TechnologyFlags,
  WebsiteAnalysis,
  WebsiteCheckStatus,
} from '@/types/website';

const FETCH_TIMEOUT_MS = 15_000;
const MAX_REDIRECTS = 5;
const MAX_CONTENT_LENGTH = 5 * 1024 * 1024; // 5MB
const USER_AGENT = 'Mozilla/5.0 (compatible; SRXValidator/1.0; +https://srx.local)';
const MAX_LIST_ITEMS = 25;

const httpClient = axios.create({
  timeout: FETCH_TIMEOUT_MS,
  maxRedirects: MAX_REDIRECTS,
  maxContentLength: MAX_CONTENT_LENGTH,
  responseType: 'arraybuffer',
  headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/xhtml+xml' },
  // Treat any HTTP status as a resolved response so we can record 4xx/5xx.
  validateStatus: () => true,
  decompress: true,
});

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const ASSET_EXTENSIONS = /\.(png|jpe?g|gif|svg|webp|css|js)$/i;
const PHONE_REGEX = /\+?\d[\d\s().-]{7,}\d/g;

const SOCIAL_MATCHERS: Array<{ key: keyof SocialMediaLinks; pattern: RegExp }> = [
  { key: 'facebook', pattern: /facebook\.com/i },
  { key: 'instagram', pattern: /instagram\.com/i },
  { key: 'twitter', pattern: /(twitter\.com|x\.com)/i },
  { key: 'linkedin', pattern: /linkedin\.com/i },
  { key: 'youtube', pattern: /youtube\.com|youtu\.be/i },
  { key: 'tiktok', pattern: /tiktok\.com/i },
];

const PAGE_MATCHERS: Array<{ key: keyof ImportantPages; pattern: RegExp }> = [
  { key: 'contact', pattern: /contact/i },
  { key: 'about', pattern: /about|about-us/i },
  { key: 'privacy', pattern: /privacy/i },
  { key: 'terms', pattern: /terms|tos|conditions/i },
];

const unique = (values: string[]): string[] => [...new Set(values)];

/** Decodes the response body using the charset from Content-Type (default UTF-8). */
const decodeHtml = (data: unknown, contentType?: string): string => {
  const buffer = Buffer.isBuffer(data) ? data : Buffer.from(data as ArrayBuffer);
  const charset = /charset=([^;]+)/i.exec(contentType ?? '')?.[1]?.toLowerCase();
  if (
    charset &&
    (charset.includes('iso-8859') ||
      charset.includes('windows-1252') ||
      charset.includes('latin1'))
  ) {
    return buffer.toString('latin1');
  }
  return buffer.toString('utf-8');
};

const extractEmails = (html: string): string[] =>
  unique((html.match(EMAIL_REGEX) ?? []).map((email) => email.toLowerCase()))
    .filter((email) => !ASSET_EXTENSIONS.test(email))
    .slice(0, MAX_LIST_ITEMS);

const extractPhones = ($: CheerioAPI): string[] => {
  const telLinks = $('a[href^="tel:"]')
    .map((_, el) => $(el).attr('href')?.replace(/^tel:/i, '').trim() ?? '')
    .get();

  // Phones live in visible text. Strip scripts/styles/svg first — their content
  // and coordinate attributes ("0 0 100 100") are a major false-positive source.
  const body = $('body').clone();
  body.find('script, style, svg, noscript, template').remove();

  const inlineMatches = (body.text().match(PHONE_REGEX) ?? [])
    .map((value) => value.trim())
    // Require a leading "+" or a separator so bare digit runs (timestamps, IDs)
    // are excluded; genuine phone numbers are formatted.
    .filter((value) => /^\+/.test(value) || /[\s().-]/.test(value));

  return unique([...telLinks, ...inlineMatches])
    .filter((phone) => {
      const digits = phone.replace(/\D/g, '');
      return digits.length >= 7 && digits.length <= 15;
    })
    .slice(0, MAX_LIST_ITEMS);
};

const collectLinks = ($: CheerioAPI, baseUrl: string): string[] =>
  $('a[href]')
    .map((_, el) => {
      const href = $(el).attr('href');
      return href ? resolveUrl(href, baseUrl) : null;
    })
    .get()
    .filter((href): href is string => Boolean(href));

const extractSocial = (links: string[]): SocialMediaLinks => {
  const social: SocialMediaLinks = {};
  for (const link of links) {
    for (const { key, pattern } of SOCIAL_MATCHERS) {
      if (!social[key] && pattern.test(link)) {
        social[key] = link;
      }
    }
  }
  return social;
};

const extractPages = ($: CheerioAPI, links: string[]): ImportantPages => {
  const pages: ImportantPages = {};

  const linkText = $('a[href]')
    .map((_, el) => ({ href: $(el).attr('href') ?? '', text: $(el).text().trim() }))
    .get();

  for (const { key, pattern } of PAGE_MATCHERS) {
    if (pages[key]) {
      continue;
    }
    const byHref = links.find((link) => pattern.test(link));
    const byText = linkText.find((entry) => pattern.test(entry.text));
    pages[key] = byHref ?? byText?.href ?? undefined;
  }

  return pages;
};

const detectTechnologies = (html: string): TechnologyFlags => {
  const lower = html.toLowerCase();
  return {
    shopify: lower.includes('cdn.shopify.com') || lower.includes('shopify.theme'),
    wordpress: lower.includes('wp-content') || lower.includes('wp-includes'),
    googleAnalytics:
      lower.includes('google-analytics.com') ||
      lower.includes('gtag/js') ||
      lower.includes('googleanalyticsobject'),
    googleTagManager:
      lower.includes('googletagmanager.com/gtm.js') || /gtm-[a-z0-9]+/i.test(html),
    facebookPixel:
      lower.includes('connect.facebook.net') && (lower.includes('fbq(') || lower.includes('/tr?id=')),
  };
};

const extractSeo = (
  $: CheerioAPI,
  hasSitemap: boolean,
  hasRobotsTxt: boolean,
): SeoSignals => {
  const keywords = ($('meta[name="keywords"]').attr('content') ?? '')
    .split(',')
    .map((keyword) => keyword.trim())
    .filter(Boolean);

  return {
    title: $('title').first().text().trim() || null,
    description: $('meta[name="description"]').attr('content')?.trim() ?? null,
    keywords,
    canonical: $('link[rel="canonical"]').attr('href')?.trim() ?? null,
    robots: $('meta[name="robots"]').attr('content')?.trim() ?? null,
    metaTagCount: $('meta').length,
    hasSitemap,
    hasRobotsTxt,
  };
};

/** Lightweight existence check for an auxiliary resource (robots.txt, sitemap). */
const resourceExists = async (resourceUrl: string): Promise<boolean> => {
  try {
    const response = await httpClient.get(resourceUrl);
    return response.status >= 200 && response.status < 400;
  } catch {
    return false;
  }
};

const resolveFinalUrl = (response: AxiosResponse, fallback: string): string => {
  const request = response.request as { res?: { responseUrl?: string } } | undefined;
  return request?.res?.responseUrl ?? fallback;
};

/**
 * Fetches a website and extracts SEO, contact, social, and technology signals,
 * then derives a validation score. Network failures are returned as an
 * `unreachable` result rather than thrown, so callers always get an analysis.
 */
export const analyzeWebsite = async (inputUrl: string): Promise<WebsiteAnalysis> => {
  const url = normalizeUrl(inputUrl);
  const startedAt = Date.now();

  let response: AxiosResponse;
  try {
    response = await httpClient.get(url);
  } catch (error) {
    logger.warn(`Website unreachable: ${url} — ${(error as Error).message}`);
    const responseTimeMs = Date.now() - startedAt;
    const base: Omit<WebsiteAnalysis, 'score'> = {
      url,
      finalUrl: url,
      httpsEnabled: url.startsWith('https://'),
      statusCode: 0,
      responseTimeMs,
      status: 'unreachable',
      seo: {
        title: null,
        description: null,
        keywords: [],
        canonical: null,
        robots: null,
        metaTagCount: 0,
        hasSitemap: false,
        hasRobotsTxt: false,
      },
      emails: [],
      phones: [],
      social: {},
      pages: {},
      technologies: {
        shopify: false,
        wordpress: false,
        googleAnalytics: false,
        googleTagManager: false,
        facebookPixel: false,
      },
    };
    return { ...base, score: computeValidationScore(base) };
  }

  const responseTimeMs = Date.now() - startedAt;
  const finalUrl = resolveFinalUrl(response, url);
  const contentType =
    typeof response.headers['content-type'] === 'string'
      ? response.headers['content-type']
      : undefined;
  const html = decodeHtml(response.data, contentType);
  const $ = cheerio.load(html);
  const origin = getOrigin(finalUrl) ?? getOrigin(url);

  const [hasRobotsTxt, hasSitemap] = origin
    ? await Promise.all([
        resourceExists(`${origin}/robots.txt`),
        resourceExists(`${origin}/sitemap.xml`),
      ])
    : [false, false];

  const links = collectLinks($, finalUrl);
  const status: WebsiteCheckStatus =
    response.status >= 200 && response.status < 400 ? 'valid' : 'invalid';

  const base: Omit<WebsiteAnalysis, 'score'> = {
    url,
    finalUrl,
    httpsEnabled: finalUrl.startsWith('https://'),
    statusCode: response.status,
    responseTimeMs,
    status,
    seo: extractSeo($, hasSitemap, hasRobotsTxt),
    emails: extractEmails(html),
    phones: extractPhones($),
    social: extractSocial(links),
    pages: extractPages($, links),
    technologies: detectTechnologies(html),
  };

  return { ...base, score: computeValidationScore(base) };
};
