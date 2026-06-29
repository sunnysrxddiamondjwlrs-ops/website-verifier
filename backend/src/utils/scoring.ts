import type { WebsiteAnalysis } from '@/types/website';

interface ScoreRule {
  label: string;
  weight: number;
  passed: boolean;
}

/**
 * Computes a 0–100 validation score from a weighted checklist of SEO, security,
 * trust, and analytics signals. Centralized here so scoring is consistent and
 * easy to tune without touching the analyzer.
 */
export const computeValidationScore = (
  analysis: Omit<WebsiteAnalysis, 'score'>,
): number => {
  const { seo, technologies, social, pages } = analysis;

  const rules: ScoreRule[] = [
    { label: 'https', weight: 15, passed: analysis.httpsEnabled },
    { label: 'reachable', weight: 10, passed: analysis.statusCode >= 200 && analysis.statusCode < 400 },
    { label: 'title', weight: 8, passed: Boolean(seo.title) },
    { label: 'description', weight: 8, passed: Boolean(seo.description) },
    { label: 'canonical', weight: 5, passed: Boolean(seo.canonical) },
    { label: 'robotsMeta', weight: 3, passed: Boolean(seo.robots) },
    { label: 'sitemap', weight: 6, passed: seo.hasSitemap },
    { label: 'robotsTxt', weight: 5, passed: seo.hasRobotsTxt },
    { label: 'email', weight: 6, passed: analysis.emails.length > 0 },
    { label: 'phone', weight: 4, passed: analysis.phones.length > 0 },
    { label: 'contactPage', weight: 5, passed: Boolean(pages.contact) },
    { label: 'aboutPage', weight: 3, passed: Boolean(pages.about) },
    { label: 'privacyPage', weight: 4, passed: Boolean(pages.privacy) },
    { label: 'termsPage', weight: 3, passed: Boolean(pages.terms) },
    { label: 'social', weight: 5, passed: Object.keys(social).length > 0 },
    {
      label: 'analytics',
      weight: 5,
      passed: technologies.googleAnalytics || technologies.googleTagManager,
    },
    { label: 'pixel', weight: 5, passed: technologies.facebookPixel },
  ];

  const earned = rules.reduce((sum, rule) => (rule.passed ? sum + rule.weight : sum), 0);
  const total = rules.reduce((sum, rule) => sum + rule.weight, 0);

  return Math.round((earned / total) * 100);
};
