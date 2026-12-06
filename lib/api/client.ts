import { apiFetch, BACKEND_URL } from '@/lib/api';
import { AUTH_STORAGE_KEYS, useAuthStore } from '@/store/auth.store';

export const BACKEND_BASE_URL = BACKEND_URL;

export class ApiClientError extends Error {
  status: number;
  data?: unknown;

  constructor(status: number, message: string, data?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.data = data;
  }
}

export function getAuthToken(): string | null {
  const storeToken = useAuthStore.getState().token;
  if (storeToken) return storeToken;
  if (typeof window !== 'undefined') {
    return localStorage.getItem(AUTH_STORAGE_KEYS.token);
  }
  return null;
}

export interface RequestOptions extends Omit<RequestInit, 'method' | 'headers'> {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  headers?: Record<string, string>;
  params?: Record<string, string | number | boolean | undefined>;
  skipAuthRefresh?: boolean;
}

/**
 * Typed JSON API client backed by the single-flight Web Lock `apiFetch` transport.
 */
export async function apiClient<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const { params, headers, skipAuthRefresh, method = 'GET', body, signal } = options;

  const response = await apiFetch(endpoint, {
    method,
    query: params,
    headers: {
      Accept: 'application/json',
      ...headers,
    },
    body,
    signal: signal ?? undefined,
    tokenOverride: getAuthToken(),
    retryOnUnauthorized: !skipAuthRefresh,
    redirectOnAuthFailure: !skipAuthRefresh,
  });

  if (!response.ok) {
    const errorBody = await response.text();
    let parsedMessage = errorBody;
    let parsedData: unknown = undefined;

    try {
      const json = JSON.parse(errorBody);
      parsedData = json;
      parsedMessage = Array.isArray(json.message)
        ? json.message.join(', ')
        : json.message || errorBody;
    } catch {
      // Retain plain text errorBody
    }

    if (response.status === 401 && typeof window !== 'undefined') {
      useAuthStore.getState().logout();
    }

    throw new ApiClientError(
      response.status,
      parsedMessage || `API Request Failed with status ${response.status}`,
      parsedData,
    );
  }

  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return (await response.json()) as T;
  }

  return {} as T;
}
