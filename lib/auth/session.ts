export const MOCK_DEV_ADMIN_TOKEN = 'mock-dev-admin-token';

export const ALLOWED_ADMIN_ROLES = [
  'ADMIN_OBCREW',
  'SUPER_ADMIN_OBCREW',
  'ADMIN_OBPARK',
  'SUPER_ADMIN_OBPARK',
  'SUPER_ADMIN',
] as const;

export type AllowedAdminRole = (typeof ALLOWED_ADMIN_ROLES)[number];

const ALLOWED_ADMIN_ROLE_SET = new Set<string>(ALLOWED_ADMIN_ROLES);
const JWT_THREE_SEGMENT_PATTERN =
  /^[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+$/;

export interface StoredAdminUserShape {
  id: string;
  name: string;
  email: string;
  role: string;
  vendorId?: string;
}

/**
 * Mock authentication fallback is strictly disabled outside local development mode.
 */
export function isDevelopmentAuthBypassAllowed(): boolean {
  return process.env.NODE_ENV === 'development';
}

export function isMockAdminToken(token: string | null | undefined): boolean {
  return typeof token === 'string' && token.trim() === MOCK_DEV_ADMIN_TOKEN;
}

/**
 * Decodes a JWT payload segment safely without verifying signature
 * (signature verification is always performed server-side).
 */
export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  if (!JWT_THREE_SEGMENT_PATTERN.test(token)) return null;
  const payloadSegment = token.split('.')[1];
  if (!payloadSegment) return null;

  try {
    const normalized = payloadSegment.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(
      normalized.length + ((4 - (normalized.length % 4)) % 4),
      '=',
    );
    const json =
      typeof atob === 'function'
        ? atob(padded)
        : Buffer.from(padded, 'base64').toString('utf8');
    const parsed = JSON.parse(json) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

/**
 * Checks whether an admin session token is acceptable for UI route access.
 * Rejects `mock-dev-admin-token` outside development, rejects expired/malformed JWTs,
 * rejects refresh tokens, and requires a recognized admin role claim.
 */
export function hasValidAdminSessionToken(
  token: string | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  if (typeof token !== 'string') return false;
  const trimmed = token.trim();
  if (!trimmed) return false;

  if (trimmed === MOCK_DEV_ADMIN_TOKEN) {
    return isDevelopmentAuthBypassAllowed();
  }

  const payload = decodeJwtPayload(trimmed);
  if (!payload) return false;

  if (payload.token_use === 'refresh') return false;
  if (typeof payload.sub !== 'string' || payload.sub.trim().length === 0) {
    return false;
  }
  if (
    typeof payload.exp === 'number' &&
    Number.isFinite(payload.exp) &&
    payload.exp * 1000 <= nowMs
  ) {
    return false;
  }

  if (
    typeof payload.role !== 'string' ||
    !ALLOWED_ADMIN_ROLE_SET.has(payload.role)
  ) {
    return false;
  }

  return true;
}

export function isAllowedAdminRole(role: unknown): role is AllowedAdminRole {
  return typeof role === 'string' && ALLOWED_ADMIN_ROLE_SET.has(role);
}

export function clearStoredAuthSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('obcrew_token');
  localStorage.removeItem('obcrew_user');
}

export function readInitialStoredAuth(): {
  user: StoredAdminUserShape | null;
  token: string | null;
  isAuthenticated: boolean;
} {
  if (typeof window === 'undefined') {
    return { user: null, token: null, isAuthenticated: false };
  }

  const rawToken = localStorage.getItem('obcrew_token');
  if (!hasValidAdminSessionToken(rawToken)) {
    if (rawToken !== null || localStorage.getItem('obcrew_user') !== null) {
      clearStoredAuthSession();
    }
    return { user: null, token: null, isAuthenticated: false };
  }

  const rawUser = localStorage.getItem('obcrew_user');
  let parsedUser: StoredAdminUserShape | null = null;
  if (rawUser) {
    try {
      const candidate = JSON.parse(rawUser) as Partial<StoredAdminUserShape>;
      if (
        candidate &&
        typeof candidate.id === 'string' &&
        typeof candidate.email === 'string' &&
        typeof candidate.role === 'string'
      ) {
        parsedUser = {
          id: candidate.id,
          name:
            typeof candidate.name === 'string' && candidate.name.trim().length > 0
              ? candidate.name
              : candidate.email.split('@')[0],
          email: candidate.email,
          role: candidate.role,
          vendorId: candidate.vendorId,
        };
      }
    } catch {
      parsedUser = null;
    }
  }

  return {
    user: parsedUser,
    token: rawToken!.trim(),
    isAuthenticated: true,
  };
}
