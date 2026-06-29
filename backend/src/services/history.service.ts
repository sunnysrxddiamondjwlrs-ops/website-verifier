import { Types, type FilterQuery } from 'mongoose';
import { WebsiteHistory, type IWebsiteHistory } from '@/models/WebsiteHistory';
import { buildHistoryWorkbook } from '@/services/excel.service';
import { AppError } from '@/utils/AppError';
import type { Paginated } from '@/types';
import type { TechnologyFlags, WebsiteAnalysis, WebsiteCheckStatus } from '@/types/website';
import type { ListHistoryQuery } from '@/validators/history.validator';

type LeanHistory = IWebsiteHistory & { _id: Types.ObjectId };

export interface HistorySummary {
  id: string;
  url: string;
  finalUrl: string;
  status: WebsiteCheckStatus;
  score: number;
  httpsEnabled: boolean;
  statusCode: number;
  technologies: TechnologyFlags;
  createdAt: Date;
}

export interface HistoryDetail {
  id: string;
  analysis: WebsiteAnalysis;
  createdAt: Date;
}

export interface HistoryStats {
  totalWebsites: number;
  todayChecks: number;
  averageScore: number;
  statusBreakdown: Record<WebsiteCheckStatus, number>;
}

const EXPORT_LIMIT = 1000;

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const toAnalysis = (doc: LeanHistory): WebsiteAnalysis => ({
  url: doc.url,
  finalUrl: doc.finalUrl,
  httpsEnabled: doc.httpsEnabled,
  statusCode: doc.statusCode,
  responseTimeMs: doc.responseTimeMs,
  status: doc.status,
  score: doc.score,
  seo: doc.seo,
  emails: doc.emails,
  phones: doc.phones,
  social: doc.social,
  pages: doc.pages,
  technologies: doc.technologies,
});

const toSummary = (doc: LeanHistory): HistorySummary => ({
  id: String(doc._id),
  url: doc.url,
  finalUrl: doc.finalUrl,
  status: doc.status,
  score: doc.score,
  httpsEnabled: doc.httpsEnabled,
  statusCode: doc.statusCode,
  technologies: doc.technologies,
  createdAt: doc.createdAt,
});

export const listHistory = async (
  userId: string,
  query: ListHistoryQuery,
): Promise<Paginated<HistorySummary>> => {
  const { page, limit, search, status } = query;

  const filter: FilterQuery<IWebsiteHistory> = { user: userId };
  if (status) {
    filter.status = status;
  }
  if (search) {
    filter.url = { $regex: escapeRegExp(search), $options: 'i' };
  }

  const [docs, total] = await Promise.all([
    WebsiteHistory.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean<LeanHistory[]>(),
    WebsiteHistory.countDocuments(filter),
  ]);

  return {
    items: docs.map(toSummary),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
};

export const getHistoryById = async (
  userId: string,
  id: string,
): Promise<HistoryDetail> => {
  const doc = await WebsiteHistory.findOne({ _id: id, user: userId }).lean<LeanHistory>();
  if (!doc) {
    throw AppError.notFound('History record not found');
  }
  return { id: String(doc._id), analysis: toAnalysis(doc), createdAt: doc.createdAt };
};

export const deleteHistoryById = async (userId: string, id: string): Promise<void> => {
  const result = await WebsiteHistory.deleteOne({ _id: id, user: userId });
  if (result.deletedCount === 0) {
    throw AppError.notFound('History record not found');
  }
};

export const getHistoryStats = async (userId: string): Promise<HistoryStats> => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const objectId = new Types.ObjectId(userId);

  const [totalWebsites, todayChecks, statusAgg, scoreAgg] = await Promise.all([
    WebsiteHistory.countDocuments({ user: userId }),
    WebsiteHistory.countDocuments({ user: userId, createdAt: { $gte: startOfToday } }),
    WebsiteHistory.aggregate<{ _id: WebsiteCheckStatus; count: number }>([
      { $match: { user: objectId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    WebsiteHistory.aggregate<{ _id: null; avg: number }>([
      { $match: { user: objectId } },
      { $group: { _id: null, avg: { $avg: '$score' } } },
    ]),
  ]);

  const statusBreakdown: Record<WebsiteCheckStatus, number> = {
    valid: 0,
    invalid: 0,
    unreachable: 0,
  };
  for (const entry of statusAgg) {
    statusBreakdown[entry._id] = entry.count;
  }

  return {
    totalWebsites,
    todayChecks,
    averageScore: Math.round(scoreAgg[0]?.avg ?? 0),
    statusBreakdown,
  };
};

export const exportHistory = async (userId: string): Promise<Buffer> => {
  const docs = await WebsiteHistory.find({ user: userId })
    .sort({ createdAt: -1 })
    .limit(EXPORT_LIMIT)
    .lean<LeanHistory[]>();

  return buildHistoryWorkbook(
    docs.map((doc) => ({ id: String(doc._id), analysis: toAnalysis(doc), createdAt: doc.createdAt })),
  );
};
