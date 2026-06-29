import axios, {
  AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';
import { storage } from '@/lib/storage';
import type { ApiError, ApiSuccess, AuthTokens } from '@/types/api';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:4001/api';

/** Dispatched when the session can no longer be refreshed — AuthContext listens. */
export const LOGOUT_EVENT = 'srx:logout';

export const http: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach the access token to every outgoing request.
http.interceptors.request.use((config) => {
  const token = storage.getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Single-flight refresh so concurrent 401s trigger only one refresh call.
let refreshPromise: Promise<string> | null = null;

const refreshAccessToken = async (): Promise<string> => {
  const refreshToken = storage.getRefreshToken();
  if (!refreshToken) {
    throw new Error('No refresh token available');
  }
  const response = await axios.post<ApiSuccess<{ tokens: AuthTokens }>>(
    `${API_URL}/auth/refresh`,
    { refreshToken },
  );
  const { tokens } = response.data.data;
  storage.setTokens(tokens.accessToken, tokens.refreshToken);
  return tokens.accessToken;
};

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiError>) => {
    const original = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;
    const status = error.response?.status;

    const canRetry =
      status === 401 &&
      Boolean(original) &&
      !original?._retry &&
      !original?.url?.includes('/auth/refresh') &&
      Boolean(storage.getRefreshToken());

    if (original && canRetry) {
      original._retry = true;
      try {
        refreshPromise = refreshPromise ?? refreshAccessToken();
        const newToken = await refreshPromise;
        refreshPromise = null;
        original.headers.Authorization = `Bearer ${newToken}`;
        return http(original);
      } catch (refreshError) {
        refreshPromise = null;
        storage.clear();
        window.dispatchEvent(new Event(LOGOUT_EVENT));
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

/** Extracts a human-friendly message from an Axios/API error. */
export const getApiErrorMessage = (
  error: unknown,
  fallback = 'Something went wrong',
): string => {
  if (axios.isAxiosError<ApiError>(error)) {
    const data = error.response?.data;
    if (data?.errors?.length) {
      return data.errors.map((item) => item.message).join(', ');
    }
    if (data?.message) {
      return data.message;
    }
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
};
