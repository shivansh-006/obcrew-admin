'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, Search, Menu } from 'lucide-react';

export function Header({ onOpenMobileMenu }: { onOpenMobileMenu?: () => void }) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');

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
    <header className="h-[4.25rem] border-b border-white/65 bg-white/55 backdrop-blur-2xl backdrop-saturate-[165%] px-4 sm:px-6 md:px-8 flex items-center justify-between sticky top-0 z-20 shrink-0 shadow-[0_8px_28px_-18px_rgba(16,24,23,0.28),inset_0_-1px_0_rgba(16,24,23,0.06)]">
      <div className="flex items-center gap-3">
        {onOpenMobileMenu && (
          <button
            onClick={onOpenMobileMenu}
            className="md:hidden p-2 text-[#101817] hover:bg-white/75 rounded-xl border border-white/70 transition-colors -ml-1 shadow-xs"
            title="Open Menu"
            aria-label="Open menu"
            type="button"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
        <form onSubmit={handleSearch} className="relative w-52 sm:w-80">
          <button
            type="submit"
            aria-label="Search crew or bookings"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4C5E57] hover:text-[#101817] transition-colors"
          >
            <Search className="h-4 w-4" />
          </button>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search crew name, phone, or OB-…"
            className="w-full pl-9 pr-3.5 py-2 text-xs font-medium bg-white/70 hover:bg-white/85 focus:bg-white text-[#101817] placeholder:text-[#5C6F67] border border-white/85 rounded-xl outline-none shadow-[inset_0_1.5px_3px_rgba(16,24,23,0.05),0_4px_12px_-8px_rgba(16,24,23,0.16)] focus:border-[#101817]/30 focus:ring-4 focus:ring-[#D5E24A]/35 transition-all font-sans"
          />
        </form>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/75 border border-white/90 text-[#101817] text-xs font-semibold shadow-[0_6px_16px_-10px_rgba(16,24,23,0.2),inset_0_1px_0_rgba(255,255,255,0.95)]">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#23865A] opacity-60" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#1F8A5B]" />
          </span>
          <span>Live Operations</span>
        </div>

        <Link
          href="/admin/incidents"
          title="Open Safety & Incidents"
          aria-label="Open Safety and Incidents"
          className="relative p-2.5 text-[#3A4B44] hover:text-[#101817] rounded-xl bg-white/70 hover:bg-white border border-white/85 shadow-[0_6px_14px_-8px_rgba(16,24,23,0.2),inset_0_1px_0_rgba(255,255,255,0.95)] transition-all"
        >
          <Bell className="h-4 w-4" />
        </Link>
      </div>
    </header>
  );
}
