import { useAuthStore, decodeJwtPayload, type AdminUser, type PlatformRole } from '@/store/auth.store';

export const BACKEND_URL = (
  process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000'
).replace(/\/+$/, '');

type QueryValue = string | number | boolean | undefined | null;

export interface ApiFetchOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Record<string, QueryValue>;
  headers?: Record<string, string>;
  tokenOverride?: string | null;
  signal?: AbortSignal;
  /** On 401, refresh the access token once and retry once. Default: true */
  retryOnUnauthorized?: boolean;
  /** If the refresh fails, clear the session and go to /login?expired=1. Default: true */
  redirectOnAuthFailure?: boolean;
}

export class NetworkError extends Error {
  constructor() {
    super('Cannot reach the server. Check that the backend is running.');
    this.name = 'NetworkError';
  }
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const cleanPath = path.replace(/^\/+/, '');
  const url = new URL(`${BACKEND_URL}/${cleanPath}`);
  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
  }
  return url.toString();
}

async function send(path: string, options: ApiFetchOptions, token: string | null): Promise<Response> {
  const { method = 'GET', body, query, headers, signal } = options;
  const serializedBody =
    body === undefined
      ? undefined
      : typeof body === 'string' || body instanceof FormData
        ? body
        : JSON.stringify(body);
  try {
    return await fetch(buildUrl(path, query), {
      method,
      credentials: 'include',
      signal,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body !== undefined && !(body instanceof FormData)
          ? { 'Content-Type': 'application/json' }
          : {}),
        ...headers,
      },
      body: serializedBody,
    });
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') throw err;
    throw new NetworkError();
  }
}

export async function readApiError(res: Response): Promise<{ message: string; data?: unknown }> {
  const rawBody = await res.text().catch(() => '');
  let data: unknown = undefined;
  let message = rawBody;
  try {
    const json = JSON.parse(rawBody);
    data = json;
    if (Array.isArray(json?.message)) message = json.message.join(', ');
    else if (typeof json?.message === 'string') message = json.message;
  } catch {
    // Plain text or empty error body
  }
  return { message: message.trim(), data };
}

// ---------- Token refresh (one at a time) ----------

let refreshInFlight: Promise<string | null> | null = null;

async function runWithLock<T>(task: () => Promise<T>): Promise<T> {
  // Browser lock so only one tab refreshes at a time; fall back to this tab only
  if (typeof navigator !== 'undefined' && navigator.locks?.request) {
    return navigator.locks.request('obcrew-auth-refresh', () => task());
  }
  return task();
}

async function doRefresh(failedToken: string | null): Promise<string | null> {
  const { setAuth, setToken, token: currentToken, user: currentUser } = useAuthStore.getState();

  // Another concurrent request may already have refreshed while we waited
  if (currentToken && currentToken !== failedToken) {
    return currentToken;
  }

  let res: Response;
  try {
    res = await fetch(buildUrl('/auth/refresh'), {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
  } catch {
    throw new NetworkError();
  }

  if (!res.ok) {
    return null;
  }

  const data = await res.json().catch(() => null);
  if (!data?.accessToken || typeof data.accessToken !== 'string') return null;

  sessionEnding = false;

  const claims = decodeJwtPayload(data.accessToken);
  const returnedUser = data.user && typeof data.user === 'object'
    ? (data.user as {
        id?: string;
        email?: string;
        name?: string;
        firstName?: string;
        lastName?: string;
        role?: PlatformRole;
        phoneNumber?: string | null;
        vendorId?: string | null;
      })
    : null;
  const extractedRole = (returnedUser?.role ?? data.role ?? claims?.role ?? currentUser?.role) as PlatformRole | undefined;

  if (extractedRole) {
    const email = returnedUser?.email || (typeof claims?.email === 'string' ? claims.email : '') || currentUser?.email || '';
    const name =
      returnedUser?.name ||
      [returnedUser?.firstName, returnedUser?.lastName].filter(Boolean).join(' ').trim() ||
      (typeof claims?.name === 'string' && claims.name.trim()) ||
      [claims?.firstName, claims?.lastName].filter((v): v is string => typeof v === 'string' && v.trim().length > 0).join(' ').trim() ||
      currentUser?.name ||
      (email ? email.split('@')[0] : 'Admin');

    const syncedUser: AdminUser = {
      id:
        returnedUser?.id ||
        (typeof claims?.sub === 'string' && claims.sub) ||
        (typeof claims?.id === 'string' && claims.id) ||
        (typeof claims?.userId === 'string' && claims.userId) ||
        currentUser?.id ||
        '',
      name,
      email,
      role: extractedRole,
      phoneNumber: returnedUser?.phoneNumber ?? (claims?.phoneNumber !== undefined ? claims.phoneNumber : currentUser?.phoneNumber),
      vendorId: returnedUser?.vendorId ?? (claims?.vendorId !== undefined ? claims.vendorId : currentUser?.vendorId),
    };
    setAuth(syncedUser, data.accessToken);
  } else {
    setToken(data.accessToken);
  }

  return data.accessToken;
}

function refreshAccessToken(failedToken: string | null): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = runWithLock(() => doRefresh(failedToken)).finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

export async function tryRestoreSession(force = false): Promise<boolean> {
  const currentToken = useAuthStore.getState().token;
  if (currentToken && !force) return true;
  try {
    return Boolean(await refreshAccessToken(force ? currentToken : null));
  } catch {
    return false;
  }
}

let sessionEnding = false;

export function resetSessionEnding(): void {
  sessionEnding = false;
}

useAuthStore.subscribe((state) => {
  if (state.token) {
    sessionEnding = false;
  }
});

function endSession() {
  if (sessionEnding || typeof window === 'undefined') return;
  const onLogin = window.location.pathname.startsWith('/login');
  if (onLogin) {
    useAuthStore.getState().logout();
    return;
  }
  sessionEnding = true;
  const next = window.location.pathname + window.location.search;
  useAuthStore.getState().logout();
  window.location.replace(`/login?expired=1&next=${encodeURIComponent(next)}`);
}

// ---------- Public helper ----------

export async function apiFetch(path: string, options: ApiFetchOptions = {}): Promise<Response> {
  const {
    retryOnUnauthorized = true,
    redirectOnAuthFailure = true,
    tokenOverride,
  } = options;
  const token = tokenOverride ?? useAuthStore.getState().token;

  const res = await send(path, options, token);
  if (res.status !== 401 || !retryOnUnauthorized) return res;

  const newToken = await refreshAccessToken(token);
  if (!newToken) {
    if (redirectOnAuthFailure) endSession();
    return res;
  }

  // Retry the original request once with the new token
  return send(path, options, newToken);
}