import { http } from '@/services/http';
import type {
  ApiSuccess,
  HistoryDetail,
  HistoryStats,
  HistorySummary,
  Paginated,
  WebsiteCheckStatus,
} from '@/types/api';

export interface HistoryQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: WebsiteCheckStatus;
}

export const fetchHistory = async (
  query: HistoryQuery,
): Promise<Paginated<HistorySummary>> => {
  const { data } = await http.get<ApiSuccess<Paginated<HistorySummary>>>('/history', {
    params: query,
  });
  return data.data;
};

export const fetchHistoryStats = async (): Promise<HistoryStats> => {
  const { data } = await http.get<ApiSuccess<HistoryStats>>('/history/stats');
  return data.data;
};

export const fetchHistoryItem = async (id: string): Promise<HistoryDetail> => {
  const { data } = await http.get<ApiSuccess<HistoryDetail>>(`/history/${id}`);
  return data.data;
};

export const deleteHistoryItem = async (id: string): Promise<void> => {
  await http.delete(`/history/${id}`);
};

export const exportHistory = async (): Promise<Blob> => {
  const { data } = await http.get<Blob>('/history/export', { responseType: 'blob' });
  return data;
};
