'use client';

import { Sidebar } from '@/components/layout/Sidebar';
import { Header } from '@/components/layout/Header';
import { useEffect, useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  useAuthStore,
  AUTH_STORAGE_KEYS,
  ALLOWED_OBCREW_ROLES,
  decodeJwtPayload,
  hydrateUserFromJwt,
  type AdminUser,
} from '@/store/auth.store';
import { tryRestoreSession } from '@/lib/api';
import { OB_EASE } from '@/lib/motion';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isLoaded, setIsLoaded] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { user, token, isLoggingOut, setAuth, logout } = useAuthStore();
  const firstCheck = useRef(true);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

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
        const target =
          firstCheck.current && pathname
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

      if (
        hydratedUser &&
        (!useAuthStore.getState().user || useAuthStore.getState().user?.role !== hydratedUser.role)
      ) {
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

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  if (!isLoaded) {
    return (
      <div className="flex h-screen w-screen items-center justify-center ob-admin-canvas">
        <div className="ob-glass-surface rounded-3xl px-8 py-6 flex flex-col items-center gap-3.5">
          <div className="w-9 h-9 border-[3.5px] border-[#101817]/20 border-t-[#101817] border-r-[#D5E24A] rounded-full animate-spin" />
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#101817]">
              OBCREW Command
            </p>
            <p className="text-[11px] font-medium text-[#52645D] mt-0.5">
              Verifying operator session…
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen ob-admin-canvas text-[#101817] overflow-hidden font-sans relative">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-xl focus:bg-[#0E1715] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#D5E24A] focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-[#D5E24A]"
      >
        Skip to main content
      </a>
      <div
        aria-hidden="true"
        className="ob-admin-grid pointer-events-none absolute inset-0 z-0 opacity-75"
      />

      <aside className="sticky top-0 h-screen hidden md:flex shrink-0 z-30">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        />
      </aside>

      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: OB_EASE }}
              className="fixed inset-0 bg-[#0B1211]/60 backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.24, ease: OB_EASE }}
              className="relative z-10 h-full"
            >
              <Sidebar onNavigate={() => setMobileMenuOpen(false)} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="relative z-10 flex flex-col flex-1 min-w-0 overflow-hidden">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main id="main-content" ref={mainRef} tabIndex={-1} className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-6 md:p-8 focus:outline-none">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: OB_EASE }}
            className="max-w-7xl mx-auto space-y-6"
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
