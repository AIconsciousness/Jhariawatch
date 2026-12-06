import axios from 'axios';

import { env } from '@/src/config/env';

export const api = axios.create({
  baseURL: env.apiUrl,
  timeout: 20_000,
  headers: { 'Content-Type': 'application/json' },
});

let sessionToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export const setSessionToken = (token: string | null) => {
  sessionToken = token;
};

export const setUnauthorizedHandler = (handler: (() => void) | null) => {
  unauthorizedHandler = handler;
};

api.interceptors.request.use((config) => {
  if (sessionToken) {
    config.headers.Authorization = `Bearer ${sessionToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      unauthorizedHandler?.();
    }
    return Promise.reject(error);
  }
);

export const getApiErrorMessage = (
  error: unknown,
  fallback = 'Something went wrong.'
) => {
  if (!axios.isAxiosError(error)) return fallback;
  const payload = error.response?.data as
    | { error?: { message?: { en?: string; hi?: string }; code?: string } | string }
    | undefined;

  const message = payload?.error;
  if (typeof message === 'string') return message;
  return message?.message?.en || message?.message?.hi || fallback;
};

/** Machine-readable backend error code, e.g. `USER_EXISTS`. */
export const getApiErrorCode = (error: unknown): string | null => {
  if (!axios.isAxiosError(error)) return null;
  const payload = error.response?.data as
    | { error?: { code?: string } | string }
    | undefined;
  const code = typeof payload?.error === 'object' ? payload?.error?.code : undefined;
  return code ?? null;
};
