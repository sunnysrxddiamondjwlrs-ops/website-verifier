import { extractUrlsFromSpreadsheet } from '@/services/excel.service';
import { runWebsiteCheck, type WebsiteCheckResult } from '@/services/website.service';
import { AppError } from '@/utils/AppError';
import { mapWithConcurrency } from '@/utils/concurrency';

// No cap on the number of URLs imported. Throughput is bounded by concurrency
// (not by a hard count) so we never open thousands of sockets at once.
const IMPORT_CONCURRENCY = 8;

export interface ImportSummary {
  totalFound: number;
  processed: number;
  skipped: number;
  valid: number;
  invalid: number;
  unreachable: number;
  results: WebsiteCheckResult[];
}

/**
 * Parses a spreadsheet of URLs and validates every one (no count limit),
 * persisting each result to the user's history. Validation runs with bounded
 * concurrency for throughput without overwhelming the host.
 */
export const importWebsitesFromSpreadsheet = async (
  userId: string,
  buffer: Buffer,
  isCsv: boolean,
): Promise<ImportSummary> => {
  const urls = await extractUrlsFromSpreadsheet(buffer, isCsv);
  if (urls.length === 0) {
    throw AppError.badRequest('No valid URLs were found in the uploaded file');
  }

  const results = await mapWithConcurrency(urls, IMPORT_CONCURRENCY, (url) =>
    runWebsiteCheck(userId, url),
  );

  const countByStatus = (status: string): number =>
    results.filter((result) => result.analysis.status === status).length;

  return {
    totalFound: urls.length,
    processed: urls.length,
    skipped: 0,
    valid: countByStatus('valid'),
    invalid: countByStatus('invalid'),
    unreachable: countByStatus('unreachable'),
    results,
  };
};
