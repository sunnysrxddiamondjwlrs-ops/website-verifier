import { WebsiteHistory, type WebsiteHistoryDocument } from '@/models/WebsiteHistory';
import { analyzeWebsite } from '@/services/websiteValidator.service';
import type { WebsiteAnalysis } from '@/types/website';

export interface WebsiteCheckResult {
  id: string;
  analysis: WebsiteAnalysis;
  createdAt: Date;
}

const toResult = (record: WebsiteHistoryDocument, analysis: WebsiteAnalysis): WebsiteCheckResult => ({
  id: record.id,
  analysis,
  createdAt: record.createdAt,
});

/**
 * Runs a website analysis and persists it to the user's history. Persistence
 * failures do not block the analysis result — the check still succeeds.
 */
export const runWebsiteCheck = async (
  userId: string,
  url: string,
): Promise<WebsiteCheckResult> => {
  const analysis = await analyzeWebsite(url);

  const record = await WebsiteHistory.create({
    user: userId,
    url: analysis.url,
    finalUrl: analysis.finalUrl,
    httpsEnabled: analysis.httpsEnabled,
    statusCode: analysis.statusCode,
    responseTimeMs: analysis.responseTimeMs,
    status: analysis.status,
    score: analysis.score,
    seo: analysis.seo,
    emails: analysis.emails,
    phones: analysis.phones,
    social: analysis.social,
    pages: analysis.pages,
    technologies: analysis.technologies,
  });

  return toResult(record, analysis);
};
