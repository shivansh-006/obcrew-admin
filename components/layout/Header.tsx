'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, Search, Menu, X } from 'lucide-react';
import { Tooltip } from '@/components/ui/Feedback';

const ROUTE_TITLES: { prefix: string; exact?: boolean; label: string }[] = [
  { prefix: '/admin', exact: true, label: 'Operations Hub' },
  { prefix: '/admin/bookings', label: 'Dispatch Operations' },
  { prefix: '/admin/live-map', label: 'Spatial Telemetry' },
  { prefix: '/admin/crew', label: 'Crew Verification' },
  { prefix: '/admin/settlements', label: 'Payouts & Ledgers' },
  { prefix: '/admin/incidents', label: 'Quality & Disputes' },
];

export function Header({ onOpenMobileMenu }: { onOpenMobileMenu?: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  const currentSection =
    ROUTE_TITLES.find((r) => (r.exact ? pathname === r.prefix : pathname.startsWith(r.prefix)))
      ?.label ?? 'Command Centre';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const isEditing =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (!isEditing) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    if (/^OB[-_]/i.test(trimmed)) {
      router.push(`/admin/bookings?search=${encodeURIComponent(trimmed)}`);
      return;
    }
    router.push(`/admin/crew?tab=roster&search=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header className="h-[4.25rem] border-b border-white/75 bg-white/68 backdrop-blur-2xl backdrop-saturate-[160%] px-3 sm:px-6 md:px-8 flex items-center justify-between gap-2.5 sticky top-0 z-20 shrink-0 shadow-[0_8px_28px_-18px_rgba(16,24,23,0.26),inset_0_-1px_0_rgba(16,24,23,0.06)]">
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
        {onOpenMobileMenu && (
          <button
            onClick={onOpenMobileMenu}
            className="md:hidden p-2 text-[#101817] hover:bg-white/85 rounded-xl border border-white/85 transition-colors shadow-xs shrink-0"
            title="Open Menu"
            aria-label="Open menu"
            type="button"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}

        <form onSubmit={handleSearch} className="relative flex-1 max-w-sm">
          <button
            type="submit"
            aria-label="Search crew or bookings"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#52645D] hover:text-[#101817] transition-colors"
          >
            <Search className="h-4 w-4" />
          </button>
          <input
            ref={searchRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search crew, phone, or OB-…"
            aria-label="Global search for crew or booking ID"
            className="ob-input w-full pl-9 pr-12 py-2 text-xs font-medium rounded-xl font-sans"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#52645D] hover:text-[#101817] hover:bg-[#101817]/[0.06]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center justify-center absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-[#101817]/12 bg-[#EAF2EF]/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#52645D]">
              /
            </kbd>
          )}
        </form>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <span className="hidden lg:inline-block text-xs font-medium text-[#52645D]">
          {currentSection}
        </span>

        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/82 border border-[#101817]/[0.08] text-[#101817] text-xs font-semibold shadow-[0_1px_2px_rgba(16,24,23,0.05),inset_0_1px_0_rgba(255,255,255,0.95)]">
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#1B744C] opacity-60" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#1B744C]" />
          </span>
          <span>Live Operations</span>
        </div>

        <Tooltip content="Quality & Incident Disputes" side="bottom">
          <Link
            href="/admin/incidents"
            aria-label="Open Safety and Incidents"
            className="relative p-2.5 text-[#394A43] hover:text-[#101817] rounded-xl bg-white/82 hover:bg-white border border-[#101817]/[0.08] shadow-[0_1px_2px_rgba(16,24,23,0.05),inset_0_1px_0_rgba(255,255,255,0.95)] transition-[background-color,color,transform] duration-150 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97]"
          >
            <Bell className="h-4 w-4" />
          </Link>
        </Tooltip>
      </div>
    </header>
  );
}
