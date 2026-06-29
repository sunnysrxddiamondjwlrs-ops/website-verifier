import { http } from '@/services/http';
import type { ApiSuccess, AuthResult, AuthUser } from '@/types/api';

export const loginRequest = async (
  email: string,
  password: string,
): Promise<AuthResult> => {
  const { data } = await http.post<ApiSuccess<AuthResult>>('/auth/login', {
    email,
    password,
  });
  return data.data;
};

export const registerRequest = async (
  name: string,
  email: string,
  password: string,
): Promise<AuthResult> => {
  const { data } = await http.post<ApiSuccess<AuthResult>>('/auth/register', {
    name,
    email,
    password,
  });
  return data.data;
};

export const fetchProfile = async (): Promise<AuthUser> => {
  const { data } = await http.get<ApiSuccess<AuthUser>>('/auth/profile');
  return data.data;
};

export const logoutRequest = async (): Promise<void> => {
  await http.post('/auth/logout');
};
