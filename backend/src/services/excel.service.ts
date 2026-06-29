import { Readable } from 'stream';
import ExcelJS from 'exceljs';
import { AppError } from '@/utils/AppError';
import { isValidUrl, normalizeUrl } from '@/utils/url';
import type { WebsiteCheckResult } from '@/services/website.service';

const URL_HEADER_PATTERN = /url|website|domain|link/i;

const loadWorksheet = async (
  buffer: Buffer,
  isCsv: boolean,
): Promise<ExcelJS.Worksheet> => {
  const workbook = new ExcelJS.Workbook();
  if (isCsv) {
    await workbook.csv.read(Readable.from(buffer));
  } else {
    // @types/node's generic Buffer is not assignable to ExcelJS' own Buffer type
    // although it is accepted at runtime — cast to the expected parameter type.
    await workbook.xlsx.load(buffer as unknown as Parameters<typeof workbook.xlsx.load>[0]);
  }

  const worksheet = workbook.worksheets[0];
  if (!worksheet) {
    throw AppError.badRequest('The uploaded file contains no worksheets');
  }
  return worksheet;
};

const worksheetToRows = (worksheet: ExcelJS.Worksheet): string[][] => {
  const rows: string[][] = [];
  worksheet.eachRow((row) => {
    // row.values is 1-indexed (index 0 is empty) — drop the leading slot.
    const values = (row.values as unknown[])
      .slice(1)
      .map((value) => (value === null || value === undefined ? '' : String(value)));
    rows.push(values);
  });
  return rows;
};

/**
 * Extracts a de-duplicated list of valid URLs from a spreadsheet. Detects a
 * URL/website/domain header column when present, otherwise reads the first
 * column. Invalid/blank cells are skipped.
 */
export const extractUrlsFromSpreadsheet = async (
  buffer: Buffer,
  isCsv: boolean,
): Promise<string[]> => {
  const rows = worksheetToRows(await loadWorksheet(buffer, isCsv));
  if (rows.length === 0) {
    return [];
  }

  const header = rows[0].map((cell) => cell.toLowerCase());
  const headerIndex = header.findIndex((cell) => URL_HEADER_PATTERN.test(cell));

  const columnIndex = headerIndex >= 0 ? headerIndex : 0;
  const dataRows = headerIndex >= 0 ? rows.slice(1) : rows;

  const urls: string[] = [];
  for (const row of dataRows) {
    const cell = (row[columnIndex] ?? '').trim();
    if (!cell) {
      continue;
    }
    const normalized = normalizeUrl(cell);
    if (isValidUrl(normalized)) {
      urls.push(normalized);
    }
  }

  return [...new Set(urls)];
};

/** Builds an .xlsx workbook summarizing a set of website check results. */
export const buildHistoryWorkbook = async (
  results: WebsiteCheckResult[],
): Promise<Buffer> => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'SRX Suite';
  const sheet = workbook.addWorksheet('Website History');

  sheet.columns = [
    { header: 'URL', key: 'url', width: 40 },
    { header: 'Status', key: 'status', width: 12 },
    { header: 'Score', key: 'score', width: 8 },
    { header: 'HTTPS', key: 'https', width: 8 },
    { header: 'HTTP Code', key: 'code', width: 10 },
    { header: 'Title', key: 'title', width: 40 },
    { header: 'Shopify', key: 'shopify', width: 9 },
    { header: 'WordPress', key: 'wordpress', width: 10 },
    { header: 'GA', key: 'ga', width: 6 },
    { header: 'GTM', key: 'gtm', width: 6 },
    { header: 'Pixel', key: 'pixel', width: 7 },
    { header: 'Emails', key: 'emails', width: 30 },
    { header: 'Phones', key: 'phones', width: 24 },
    { header: 'Checked At', key: 'checkedAt', width: 22 },
  ];
  sheet.getRow(1).font = { bold: true };

  for (const { analysis, createdAt } of results) {
    sheet.addRow({
      url: analysis.finalUrl,
      status: analysis.status,
      score: analysis.score,
      https: analysis.httpsEnabled ? 'Yes' : 'No',
      code: analysis.statusCode,
      title: analysis.seo.title ?? '',
      shopify: analysis.technologies.shopify ? 'Yes' : 'No',
      wordpress: analysis.technologies.wordpress ? 'Yes' : 'No',
      ga: analysis.technologies.googleAnalytics ? 'Yes' : 'No',
      gtm: analysis.technologies.googleTagManager ? 'Yes' : 'No',
      pixel: analysis.technologies.facebookPixel ? 'Yes' : 'No',
      emails: analysis.emails.join(', '),
      phones: analysis.phones.join(', '),
      checkedAt: createdAt.toISOString(),
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer as ArrayBuffer);
};
