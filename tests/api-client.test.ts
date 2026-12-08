import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { apiFetch, BACKEND_URL, resetSessionEnding, tryRestoreSession } from '@/lib/api';
import { apiClient, ApiClientError } from '@/lib/api/client';
import { openSecuredCrewDocument } from '@/services/crew.service';
import {
  ALLOWED_OBCREW_ROLES,
  AUTH_STORAGE_KEYS,
  decodeJwtPayload,
  hydrateUserFromJwt,
  useAuthStore,
  type AdminUser,
} from '@/store/auth.store';

function makeJwt(payload: Record<string, unknown>): string {
  const encode = (obj: Record<string, unknown>) =>
    Buffer.from(JSON.stringify(obj))
      .toString('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.sig`;
}

function createMockStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
}

describe('Auth Store, API Client & Secured Document Tests', () => {
  const originalFetch = globalThis.fetch;
  const originalWindow = globalThis.window;
  const originalLocalStorage = globalThis.localStorage;
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  let mockStorage: ReturnType<typeof createMockStorage>;
  let replaceSpy: ReturnType<typeof vi.fn>;
  let openSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockStorage = createMockStorage();
    replaceSpy = vi.fn();
    openSpy = vi.fn();

    vi.stubGlobal('localStorage', mockStorage);
    vi.stubGlobal('window', {
      location: {
        pathname: '/admin/crew',
        search: '?tab=pending',
        replace: replaceSpy,
      },
      open: openSpy,
    });

    URL.createObjectURL = vi.fn(() => 'blob:mock-doc-url');
    URL.revokeObjectURL = vi.fn();

    useAuthStore.setState({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoggingOut: false,
    });
    resetSessionEnding();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      vi.stubGlobal('window', originalWindow);
    }
    if (originalLocalStorage === undefined) {
      delete (globalThis as Record<string, unknown>).localStorage;
    } else {
      vi.stubGlobal('localStorage', originalLocalStorage);
    }
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    vi.restoreAllMocks();
  });

  it('keeps access token in memory only and clears legacy localStorage token keys', () => {
    mockStorage.setItem('obcrew_token', 'legacy-access');
    mockStorage.setItem('obcrew_refresh_token', 'legacy-refresh');

    const user: AdminUser = {
      id: 'admin-1',
      name: 'Ops Lead',
      email: 'ops@obcrew.com',
      role: 'ADMIN_OBCREW',
    };

    useAuthStore.getState().setAuth(user, 'mem-access-token');

    expect(useAuthStore.getState().token).toBe('mem-access-token');
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(mockStorage.getItem('obcrew_token')).toBeNull();
    expect(mockStorage.getItem('obcrew_refresh_token')).toBeNull();
    expect(mockStorage.getItem(AUTH_STORAGE_KEYS.user)).toBe(JSON.stringify(user));

    mockStorage.setItem('obcrew_token', 'stale-again');
    useAuthStore.getState().setToken('rotated-token');
    expect(mockStorage.getItem('obcrew_token')).toBeNull();
    expect(useAuthStore.getState().token).toBe('rotated-token');

    useAuthStore.getState().setLoggingOut(true);
    expect(useAuthStore.getState().isLoggingOut).toBe(true);

    useAuthStore.getState().logout();
    expect(useAuthStore.getState().token).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
    expect(mockStorage.getItem(AUTH_STORAGE_KEYS.user)).toBeNull();
  });

  it('decodes JWT payload claims and enforces ALLOWED_OBCREW_ROLES without localStorage', () => {
    const obcrewJwt = makeJwt({
      sub: 'u-101',
      email: 'lead@obcrew.com',
      name: 'Lead Admin',
      role: 'SUPER_ADMIN_OBCREW',
    });
    const claims = decodeJwtPayload(obcrewJwt);
    expect(claims?.role).toBe('SUPER_ADMIN_OBCREW');

    const hydrated = hydrateUserFromJwt(obcrewJwt, null);
    expect(hydrated).toMatchObject({
      id: 'u-101',
      email: 'lead@obcrew.com',
      name: 'Lead Admin',
      role: 'SUPER_ADMIN_OBCREW',
    });
    expect(ALLOWED_OBCREW_ROLES.includes(hydrated!.role)).toBe(true);

    const obparkJwt = makeJwt({ sub: 'u-202', role: 'ADMIN_OBPARK' });
    const obparkClaims = decodeJwtPayload(obparkJwt);
    expect(ALLOWED_OBCREW_ROLES.includes(obparkClaims!.role!)).toBe(false);
  });

  it('syncs LOGOUT across tabs via BroadcastChannel("obcrew-auth")', async () => {
    const user: AdminUser = {
      id: 'admin-1',
      name: 'Ops Lead',
      email: 'ops@obcrew.com',
      role: 'ADMIN_OBCREW',
    };
    useAuthStore.getState().setAuth(user, 'active-token');

    const peerChannel = new BroadcastChannel('obcrew-auth');
    peerChannel.postMessage({ type: 'LOGOUT' });

    await new Promise((resolve) => setTimeout(resolve, 25));
    peerChannel.close();

    expect(useAuthStore.getState().token).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('apiFetch refreshes token on 401, retries once, and syncs user metadata from JWT', async () => {
    const expiredToken = makeJwt({ sub: 'admin-1', role: 'ADMIN_OBCREW' });
    const freshToken = makeJwt({
      sub: 'admin-1',
      email: 'ops@obcrew.com',
      name: 'Refreshed Ops',
      role: 'SUPER_ADMIN_OBCREW',
    });

    useAuthStore.getState().setToken(expiredToken);

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: 'Expired' }), { status: 401 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ accessToken: freshToken }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const res = await apiFetch('/admin/crew/pending');
    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(3);

    expect(fetchMock.mock.calls[0][0]).toBe(`${BACKEND_URL}/admin/crew/pending`);
    expect((fetchMock.mock.calls[0][1] as RequestInit).headers).toMatchObject({
      Authorization: `Bearer ${expiredToken}`,
    });

    expect(fetchMock.mock.calls[1][0]).toBe(`${BACKEND_URL}/auth/refresh`);
    expect((fetchMock.mock.calls[1][1] as RequestInit).credentials).toBe('include');

    expect((fetchMock.mock.calls[2][1] as RequestInit).headers).toMatchObject({
      Authorization: `Bearer ${freshToken}`,
    });

    expect(useAuthStore.getState().token).toBe(freshToken);
    expect(useAuthStore.getState().user?.role).toBe('SUPER_ADMIN_OBCREW');
    expect(useAuthStore.getState().user?.name).toBe('Refreshed Ops');
  });

  it('tryRestoreSession restores session and supports forced refresh for stale WS tokens', async () => {
    const initialToken = makeJwt({ sub: 'admin-1', role: 'ADMIN_OBCREW' });
    const rotatedToken = makeJwt({ sub: 'admin-1', role: 'ADMIN_OBCREW', v: 2 });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ accessToken: initialToken }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ accessToken: rotatedToken }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    expect(await tryRestoreSession()).toBe(true);
    expect(useAuthStore.getState().token).toBe(initialToken);

    // Without force=true, existing token short-circuits without hitting /auth/refresh
    expect(await tryRestoreSession()).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // With force=true, stale token is refreshed
    expect(await tryRestoreSession(true)).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(useAuthStore.getState().token).toBe(rotatedToken);
  });

  it('resets sessionEnding after re-login so subsequent auth failures redirect again', async () => {
    const user: AdminUser = {
      id: 'admin-1',
      name: 'Ops Lead',
      email: 'ops@obcrew.com',
      role: 'ADMIN_OBCREW',
    };

    useAuthStore.getState().setAuth(user, 'token-1');

    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ message: 'Unauthorized' }), { status: 401 }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await apiFetch('/admin/crew/pending');
    expect(replaceSpy).toHaveBeenCalledTimes(1);
    expect(replaceSpy.mock.calls[0][0]).toContain('/login?expired=1');

    // Simulate re-login in the same SPA session
    useAuthStore.getState().setAuth(user, 'token-2');

    await apiFetch('/admin/crew/pending');
    expect(replaceSpy).toHaveBeenCalledTimes(2);
  });

  it('apiClient with skipAuthRefresh does not wipe auth state on 401', async () => {
    const user: AdminUser = {
      id: 'admin-1',
      name: 'Ops Lead',
      email: 'ops@obcrew.com',
      role: 'ADMIN_OBCREW',
    };
    useAuthStore.getState().setAuth(user, 'valid-token');

    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: 'Bad credentials' }), { status: 401 })) as unknown as typeof fetch;

    await expect(apiClient('/auth/verify-pin', { skipAuthRefresh: true })).rejects.toBeInstanceOf(ApiClientError);
    expect(useAuthStore.getState().token).toBe('valid-token');
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
  });

  it('openSecuredCrewDocument attaches Authorization ONLY for BACKEND_URL paths, never external URLs', async () => {
    const fetchMock = vi
      .fn()
      .mockImplementation(() =>
        Promise.resolve(new Response('pdf-bytes', { status: 200, headers: { 'Content-Type': 'application/pdf' } })),
      );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    // External CDN/S3 URL must NOT receive Authorization header
    await openSecuredCrewDocument('secret-admin-jwt', 'https://cdn.example.com/kyc/pan-card.pdf?sig=abc');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('https://cdn.example.com/kyc/pan-card.pdf?sig=abc');
    expect(fetchMock.mock.calls[0][1]).toBeUndefined();

    // Backend-hosted URL MUST attach Authorization header
    await openSecuredCrewDocument('secret-admin-jwt', `${BACKEND_URL}/admin/crew/123/documents/456/file`);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][0]).toBe(`${BACKEND_URL}/admin/crew/123/documents/456/file`);
    expect((fetchMock.mock.calls[1][1] as RequestInit).headers).toMatchObject({
      Authorization: 'Bearer secret-admin-jwt',
    });

    // Relative backend path MUST attach Authorization header
    await openSecuredCrewDocument('secret-admin-jwt', '/admin/crew/123/documents/789/file');
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[2][0]).toBe(`${BACKEND_URL}/admin/crew/123/documents/789/file`);
    expect((fetchMock.mock.calls[2][1] as RequestInit).headers).toMatchObject({
      Authorization: 'Bearer secret-admin-jwt',
    });

    expect(openSpy).toHaveBeenCalledTimes(3);
  });
});
