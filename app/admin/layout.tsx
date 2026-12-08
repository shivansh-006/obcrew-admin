'use client';

import { Sidebar } from '@/components/layout/Sidebar';
import { Header } from '@/components/layout/Header';
import { useEffect, useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  useAuthStore,
  AUTH_STORAGE_KEYS,
  ALLOWED_OBCREW_ROLES,
  decodeJwtPayload,
  hydrateUserFromJwt,
  type AdminUser,
} from '@/store/auth.store';
import { tryRestoreSession } from '@/lib/api';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isLoaded, setIsLoaded] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, token, isLoggingOut, setAuth, logout } = useAuthStore();
  const firstCheck = useRef(true);

  useEffect(() => {
    let cancelled = false;

    const verifySession = async () => {
      if (isLoggingOut || useAuthStore.getState().isLoggingOut) {
        setIsLoaded(false);
        return;
      }

      let effectiveToken = token;
      if (!effectiveToken) {
        const restored = await tryRestoreSession();
        if (cancelled || useAuthStore.getState().isLoggingOut) return;
        effectiveToken = restored ? useAuthStore.getState().token : null;
      }

      if (!effectiveToken) {
        logout();
        const search = typeof window !== 'undefined' ? window.location.search : '';
        const target = firstCheck.current && pathname
          ? `/login?next=${encodeURIComponent(pathname + search)}`
          : '/login';
        firstCheck.current = false;
        setIsLoaded(false);
        router.replace(target);
        return;
      }

      // Always validate role from JWT claims first (even if obcrew_user was cleared or tampered in localStorage)
      const claims = decodeJwtPayload(effectiveToken);
      let candidateUser: AdminUser | null = useAuthStore.getState().user ?? user;

      if (!candidateUser && typeof window !== 'undefined') {
        try {
          const storedUser = localStorage.getItem(AUTH_STORAGE_KEYS.user);
          if (storedUser) {
            candidateUser = JSON.parse(storedUser) as AdminUser;
          }
        } catch {
          // Ignore malformed stored user metadata
        }
      }

      const hydratedUser = hydrateUserFromJwt(effectiveToken, candidateUser);
      const effectiveRole = claims?.role ?? hydratedUser?.role;

      if (!effectiveRole || !ALLOWED_OBCREW_ROLES.includes(effectiveRole)) {
        logout();
        setIsLoaded(false);
        router.replace('/login?unauthorized=1');
        return;
      }

      if (hydratedUser && (!useAuthStore.getState().user || useAuthStore.getState().user?.role !== hydratedUser.role)) {
        setAuth(hydratedUser, effectiveToken);
      }

      firstCheck.current = false;
      setIsLoaded(true);
    };

    void verifySession();
    return () => {
      cancelled = true;
    };
  }, [router, pathname, token, user, isLoggingOut, setAuth, logout]);

  if (!isLoaded) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#FAFBFC]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-gray-500">Checking authentication...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#FAFBFC] text-gray-900 overflow-hidden font-sans">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 h-screen hidden md:flex shrink-0 z-30">
        <Sidebar />
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 h-full">
            <Sidebar onNavigate={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 min-w-0 bg-[#FAFBFC] overflow-hidden">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="flex-1 overflow-y-auto bg-[#FAFBFC] p-4 sm:p-6 md:p-8">
          <div className="max-w-7xl mx-auto space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
