import { create } from 'zustand';
import {
  clearStoredAuthSession,
  hasValidAdminSessionToken,
  readInitialStoredAuth,
} from '@/lib/auth/session';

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

export const AUTH_STORAGE_KEYS = {
  token: 'obcrew_token',
  refreshToken: 'obcrew_refresh_token',
  user: 'obcrew_user',
} as const;

interface AuthState {
  user: AdminUser | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  setAuth: (user: AdminUser, token: string, refreshToken?: string | null) => void;
  setTokens: (token: string, refreshToken?: string | null) => void;
  setToken: (token: string) => void;
  logout: () => void;
}

function readRefreshToken(isValidSession: boolean): string | null {
  if (!isValidSession || typeof window === 'undefined') return null;
  return localStorage.getItem(AUTH_STORAGE_KEYS.refreshToken);
}

function clearAllAuthKeys(): void {
  clearStoredAuthSession();
  if (typeof window !== 'undefined') {
    localStorage.removeItem(AUTH_STORAGE_KEYS.refreshToken);
  }
}

function writeTokens(token: string, refreshToken: string | null): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(AUTH_STORAGE_KEYS.token, token);
  if (refreshToken) {
    localStorage.setItem(AUTH_STORAGE_KEYS.refreshToken, refreshToken);
  } else {
    localStorage.removeItem(AUTH_STORAGE_KEYS.refreshToken);
  }
}

const initialAuth = readInitialStoredAuth();

export const useAuthStore = create<AuthState>((set) => ({
  user: initialAuth.user as AdminUser | null,
  token: initialAuth.token,
  refreshToken: readRefreshToken(initialAuth.isAuthenticated),
  isAuthenticated: initialAuth.isAuthenticated,

  setAuth: (user, token, refreshToken = null) => {
    if (!hasValidAdminSessionToken(token)) {
      clearAllAuthKeys();
      set({ user: null, token: null, refreshToken: null, isAuthenticated: false });
      return;
    }
    const normalizedToken = token.trim();
    writeTokens(normalizedToken, refreshToken);
    if (typeof window !== 'undefined') {
      localStorage.setItem(AUTH_STORAGE_KEYS.user, JSON.stringify(user));
    }
    set({
      user,
      token: normalizedToken,
      refreshToken,
      isAuthenticated: true,
    });
  },

  setTokens: (token, refreshToken = null) => {
    if (!hasValidAdminSessionToken(token)) {
      clearAllAuthKeys();
      set({ user: null, token: null, refreshToken: null, isAuthenticated: false });
      return;
    }
    const normalizedToken = token.trim();
    writeTokens(normalizedToken, refreshToken);
    set({ token: normalizedToken, refreshToken, isAuthenticated: true });
  },

  setToken: (token) => {
    if (!hasValidAdminSessionToken(token)) {
      clearAllAuthKeys();
      set({ user: null, token: null, refreshToken: null, isAuthenticated: false });
      return;
    }
    const normalizedToken = token.trim();
    if (typeof window !== 'undefined') {
      localStorage.setItem(AUTH_STORAGE_KEYS.token, normalizedToken);
    }
    set({ token: normalizedToken, isAuthenticated: true });
  },

  logout: () => {
    clearAllAuthKeys();
    set({ user: null, token: null, refreshToken: null, isAuthenticated: false });
  },
}));
