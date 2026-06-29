import { catchAsync } from '@/utils/catchAsync';
import { sendSuccess } from '@/utils/apiResponse';
import {
  deleteHistoryById,
  exportHistory,
  getHistoryById,
  getHistoryStats,
  listHistory,
} from '@/services/history.service';
import type { AuthenticatedRequest } from '@/types';
import type { HistoryIdParam, ListHistoryQuery } from '@/validators/history.validator';

export const getHistory = catchAsync(async (req, res) => {
  const { user } = req as AuthenticatedRequest;
  const result = await listHistory(user!.sub, req.query as unknown as ListHistoryQuery);
  sendSuccess(res, result, 'History fetched');
});

export const getStats = catchAsync(async (req, res) => {
  const { user } = req as AuthenticatedRequest;
  const stats = await getHistoryStats(user!.sub);
  sendSuccess(res, stats, 'Statistics fetched');
});

export const getHistoryItem = catchAsync(async (req, res) => {
  const { user } = req as AuthenticatedRequest;
  const { id } = req.params as unknown as HistoryIdParam;
  const detail = await getHistoryById(user!.sub, id);
  sendSuccess(res, detail, 'History record fetched');
});

export const deleteHistoryItem = catchAsync(async (req, res) => {
  const { user } = req as AuthenticatedRequest;
  const { id } = req.params as unknown as HistoryIdParam;
  await deleteHistoryById(user!.sub, id);
  sendSuccess(res, null, 'History record deleted');
});

export const exportHistoryFile = catchAsync(async (req, res) => {
  const { user } = req as AuthenticatedRequest;
  const buffer = await exportHistory(user!.sub);

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
  res.setHeader('Content-Disposition', 'attachment; filename="srx-history.xlsx"');
  res.send(buffer);
});
