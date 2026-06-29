import { http } from '@/services/http';
import type { ApiSuccess, ImportSummary, WebsiteCheckResult } from '@/types/api';

export const checkWebsite = async (url: string): Promise<WebsiteCheckResult> => {
  const { data } = await http.post<ApiSuccess<WebsiteCheckResult>>('/websites/check', {
    url,
  });
  return data.data;
};

export const importSpreadsheet = async (file: File): Promise<ImportSummary> => {
  const formData = new FormData();
  formData.append('file', file);

  const { data } = await http.post<ApiSuccess<ImportSummary>>('/upload/excel', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data;
};
