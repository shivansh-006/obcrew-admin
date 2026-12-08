import { create } from 'zustand';

export type PlatformRole =
  | 'ADMIN_OBCREW'
  | 'SUPER_ADMIN_OBCREW'
  | 'ADMIN_OBPARK'
  | 'SUPER_ADMIN_OBPARK'
  | 'SUPER_ADMIN';

export const ALLOWED_OBCREW_ROLES: readonly PlatformRole[] = [
  'ADMIN_OBCREW',
  'SUPER_ADMIN_OBCREW',
  'SUPER_ADMIN',
];

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: PlatformRole;
  phoneNumber?: string | null;
  vendorId?: string | null;
}

export interface JwtClaims {
  sub?: string;
  id?: string;
  userId?: string;
  email?: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  role?: PlatformRole;
  phoneNumber?: string | null;
  vendorId?: string | null;
  [key: string]: unknown;
}

export function decodeJwtPayload(token: string): JwtClaims | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2 || !parts[1]) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const json =
      typeof atob === 'function'
        ? decodeURIComponent(
            Array.from(atob(padded), (c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`).join('')
          )
        : Buffer.from(padded, 'base64').toString('utf8');
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === 'object' ? (parsed as JwtClaims) : null;
  } catch {
    return null;
  }
}

export function hydrateUserFromJwt(token: string, fallback?: AdminUser | null): AdminUser | null {
  const claims = decodeJwtPayload(token);
  const role = (claims?.role ?? fallback?.role) as PlatformRole | undefined;
  if (!role) return fallback ?? null;

  const email = (typeof claims?.email === 'string' && claims.email) || fallback?.email || '';
  const nameFromClaims =
    (typeof claims?.name === 'string' && claims.name.trim()) ||
    [claims?.firstName, claims?.lastName].filter((v): v is string => typeof v === 'string' && v.trim().length > 0).join(' ').trim();

  return {
    id: (typeof claims?.sub === 'string' && claims.sub) || (typeof claims?.id === 'string' && claims.id) || (typeof claims?.userId === 'string' && claims.userId) || fallback?.id || '',
    name: nameFromClaims || fallback?.name || (email ? email.split('@')[0] : 'Admin'),
    email,
    role,
    phoneNumber: claims?.phoneNumber !== undefined ? claims.phoneNumber : fallback?.phoneNumber,
    vendorId: claims?.vendorId !== undefined ? claims.vendorId : fallback?.vendorId,
  };
}

export const AUTH_STORAGE_KEYS = {
  user: 'obcrew_user',
} as const;

const LEGACY_TOKEN_KEYS = ['obcrew_token', 'obcrew_refresh_token'] as const;
const AUTH_CHANNEL_NAME = 'obcrew-auth';

type AuthBroadcastMessage =
  | { type: 'LOGIN'; user: AdminUser; token: string }
  | { type: 'TOKEN_REFRESH'; token: string }
  | { type: 'LOGOUT' };

function clearLegacyTokenStorage(): void {
  if (typeof window === 'undefined') return;
  LEGACY_TOKEN_KEYS.forEach((key) => localStorage.removeItem(key));
}

interface AuthState {
  user: AdminUser | null;
  // Security (Finding 9): access token stays in memory only; refresh token lives in HttpOnly cookie.
  token: string | null;
  isAuthenticated: boolean;
  isLoggingOut: boolean;
  setAuth: (user: AdminUser, token: string) => void;
  setToken: (token: string) => void;
  setLoggingOut: (isLoggingOut: boolean) => void;
  logout: () => void;
}

function readUser(): AdminUser | null {
  if (typeof window === 'undefined') return null;
  clearLegacyTokenStorage();
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEYS.user);
    return raw ? (JSON.parse(raw) as AdminUser) : null;
  } catch {
    return null;
  }
}

const authChannel: BroadcastChannel | null =
  typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(AUTH_CHANNEL_NAME) : null;

// Prevent Node/Vitest from keeping the event loop alive on an idle BroadcastChannel.
(authChannel as unknown as { unref?: () => void } | null)?.unref?.();

function broadcastAuthEvent(message: AuthBroadcastMessage): void {
  try {
    authChannel?.postMessage(message);
  } catch {
    // Ignore closed/unavailable channel errors
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  user: readUser(),
  token: null,
  isAuthenticated: false,
  isLoggingOut: false,

  setAuth: (user, token) => {
    clearLegacyTokenStorage();
    if (typeof window !== 'undefined') {
      localStorage.setItem(AUTH_STORAGE_KEYS.user, JSON.stringify(user));
    }
    set({ user, token, isAuthenticated: true, isLoggingOut: false });
    broadcastAuthEvent({ type: 'LOGIN', user, token });
  },

  setToken: (token) => {
    clearLegacyTokenStorage();
    set({ token, isAuthenticated: true });
    broadcastAuthEvent({ type: 'TOKEN_REFRESH', token });
  },

  setLoggingOut: (isLoggingOut) => {
    set({ isLoggingOut });
  },

  logout: () => {
    clearLegacyTokenStorage();
    if (typeof window !== 'undefined') {
      localStorage.removeItem(AUTH_STORAGE_KEYS.user);
    }
    set({ user: null, token: null, isAuthenticated: false });
    broadcastAuthEvent({ type: 'LOGOUT' });
  },
}));

if (authChannel) {
  authChannel.onmessage = (event: MessageEvent<AuthBroadcastMessage>) => {
    const msg = event.data;
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'LOGIN') {
      clearLegacyTokenStorage();
      useAuthStore.setState({
        user: msg.user,
        token: msg.token,
        isAuthenticated: true,
        isLoggingOut: false,
      });
    } else if (msg.type === 'TOKEN_REFRESH') {
      clearLegacyTokenStorage();
      useAuthStore.setState({
        token: msg.token,
        isAuthenticated: true,
      });
    } else if (msg.type === 'LOGOUT') {
      clearLegacyTokenStorage();
      if (typeof window !== 'undefined') {
        localStorage.removeItem(AUTH_STORAGE_KEYS.user);
      }
      useAuthStore.setState({
        user: null,
        token: null,
        isAuthenticated: false,
      });
    }
  };
}
