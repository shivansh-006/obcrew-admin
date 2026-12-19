'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, Search, ShieldCheck, Menu } from 'lucide-react';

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
    <header className="h-16 border-b border-[#A3B197]/40 bg-white px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20 shrink-0">
      <div className="flex items-center gap-3">
        {onOpenMobileMenu && (
          <button
            onClick={onOpenMobileMenu}
            className="md:hidden p-2 text-[#263431] hover:text-[#2A2720] hover:bg-[#EAF2EF] rounded-lg transition-colors -ml-1"
            title="Open Menu"
            type="button"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
        <form onSubmit={handleSearch} className="relative w-48 sm:w-72">
          <button
            type="submit"
            aria-label="Search crew or bookings"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#78857F] hover:text-[#2A2720]"
          >
            <Search className="h-4 w-4" />
          </button>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search crew name, phone, or OB-…"
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#EAF2EF]/70 text-[#263431] placeholder:text-[#78857F] border border-[#A3B197]/50 rounded-xl outline-none focus:bg-white focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/40 transition-all font-sans"
          />
        </form>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EAF2EF] border border-[#A3B197]/60 text-[#263431] text-xs font-semibold">
          <ShieldCheck className="h-3.5 w-3.5 text-[#23865A]" />
          <span>Core Monolith Connected</span>
        </div>

        <Link
          href="/admin/incidents"
          title="Open Safety & Incidents"
          aria-label="Open Safety and Incidents"
          className="relative p-2 text-[#78857F] hover:text-[#2A2720] rounded-xl hover:bg-[#EAF2EF] transition-colors"
        >
          <Bell className="h-4 w-4" />
        </Link>
      </div>
    </header>
  );
}
