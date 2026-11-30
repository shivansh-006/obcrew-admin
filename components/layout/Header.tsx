'use client';

import { Bell, Search, ShieldCheck, Menu } from 'lucide-react';

export function Header({ onOpenMobileMenu }: { onOpenMobileMenu?: () => void }) {
  return (
    <header className="h-16 border-b border-[#CAEDE6]/60 bg-white px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20 shrink-0">
      <div className="flex items-center gap-3">
        {onOpenMobileMenu && (
          <button
            onClick={onOpenMobileMenu}
            className="md:hidden p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors -ml-1"
            title="Open Menu"
            type="button"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
        <div className="relative w-48 sm:w-72">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search crew, booking ID, or vendor…"
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-gray-200 rounded-xl outline-none focus:border-[#074139] focus:ring-1 focus:ring-[#074139]/20 transition-all font-sans"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#E6F5F2] border border-[#CAEDE6] text-[#074139] text-xs font-semibold">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
          <span>Core Monolith Connected</span>
        </div>

        <button className="relative p-2 text-gray-400 hover:text-gray-700 rounded-xl hover:bg-[#E6F5F2]/40 transition-colors" type="button" aria-label="Notifications">
          <Bell className="h-4 w-4" />
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-600" />
        </button>
      </div>
    </header>
  );
}
