export type WebsiteStatus = 'valid' | 'invalid' | 'unchecked';

export interface WebsiteRecord {
  id: string;
  url: string;
  status: WebsiteStatus;
  checkedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}
