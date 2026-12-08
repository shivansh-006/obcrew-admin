'use client';

import { useAuthStore, AdminUser, PlatformRole, ALLOWED_OBCREW_ROLES } from '@/store/auth.store';
import { BACKEND_BASE_URL } from '@/lib/api/client';
import { useRouter } from 'next/navigation';
import { apiFetch, readApiError, resetSessionEnding } from '@/lib/api';

export function useAuth() {
  const router = useRouter();
  const { user, token, isAuthenticated, setAuth, logout } = useAuthStore();

  const loginWithCredentials = async (email: string, password: string): Promise<void> => {
    let res: Response;
    try {
      res = await fetch(`${BACKEND_BASE_URL}/auth/admin/login`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });
    } catch {
      throw new Error('Unable to reach the authentication service. Check the backend connection and try again.');
    }

    if (!res.ok) {
      if (res.status === 401) throw new Error('Invalid email or password.');
      if (res.status === 429) throw new Error('Too many attempts. Please wait a minute.');
      const { message } = await readApiError(res);
      throw new Error(message || `Sign in failed (${res.status}). Please try again.`);
    }

    const data = await res.json().catch(() => null);
    if (!data || typeof data !== 'object') {
      throw new Error('The authentication service returned an invalid response.');
    }

    const authData = data as {
      user?: {
        id?: string;
        email?: string;
        name?: string;
        firstName?: string;
        lastName?: string;
        phoneNumber?: string;
        role?: PlatformRole;
        vendorId?: string;
      };
      accessToken?: string;
      refreshToken?: string;
      token?: string;
    };

    const accessToken = authData.accessToken ?? authData.token;
    if (typeof accessToken !== 'string' || !accessToken.trim()) {
      throw new Error('The authentication service did not return an access token.');
    }

    const u = authData.user || {};
    const userRole = (u.role || '') as PlatformRole;

    if (!ALLOWED_OBCREW_ROLES.includes(userRole)) {
      throw new Error(
        `Access Denied: Your account role (${userRole || 'UNKNOWN'}) is not authorized for the ObCrew Operations Dashboard. Please log in at the ObPark Admin panel.`
      );
    }

    const fullName =
      u.name ||
      [u.firstName, u.lastName].filter(Boolean).join(' ').trim() ||
      email.split('@')[0];

    const adminUser: AdminUser = {
      id: u.id || 'admin-1',
      name: fullName,
      email: u.email || email,
      role: userRole,
      phoneNumber: u.phoneNumber,
      vendorId: u.vendorId,
    };

    resetSessionEnding();
    setAuth(adminUser, accessToken);
  };

  const handleLogout = async () => {
    useAuthStore.getState().setLoggingOut(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      await apiFetch('/auth/logout', {
        method: 'POST',
        retryOnUnauthorized: false,
        redirectOnAuthFailure: false,
        signal: controller.signal,
      });
    } catch {
      // Revocation best effort
    } finally {
      clearTimeout(timer);
      logout();
      router.push('/login');
      const resetTimer = setTimeout(() => {
        useAuthStore.getState().setLoggingOut(false);
      }, 150);
      (resetTimer as unknown as { unref?: () => void }).unref?.();
    }
  };

  return {
    user,
    token,
    isAuthenticated,
    loginWithCredentials,
    logout: handleLogout,
  };
}
