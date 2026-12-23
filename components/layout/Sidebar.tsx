'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  MapPin,
  Wallet,
  AlertTriangle,
  LogOut,
  Radio,
  ChevronRight,
  X,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

const NAV_GROUPS = [
  {
    label: 'Command Central',
    items: [
      { href: '/admin', label: 'Operations Hub', icon: LayoutDashboard, exact: true },
      { href: '/admin/bookings', label: 'Dispatch Operations', icon: Radio },
      { href: '/admin/live-map', label: 'Spatial Telemetry', icon: MapPin },
    ],
  },
  {
    label: 'Workforce Management',
    items: [
      { href: '/admin/crew', label: 'Crew KYC Verification', icon: Users },
    ],
  },
  {
    label: 'Financials & Quality',
    items: [
      { href: '/admin/settlements', label: 'Payouts & Ledgers', icon: Wallet },
      { href: '/admin/incidents', label: 'Quality & Disputes', icon: AlertTriangle },
    ],
  },
];

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN_OBCREW: 'Super Admin',
  ADMIN_OBCREW: 'Operations Admin',
  SUPER_ADMIN: 'Super Admin',
};

function formatRoleLabel(role?: string): string {
  if (!role) return 'Admin';
  return ROLE_LABELS[role] ?? role.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

export function Sidebar({ onNavigate, className = '' }: { onNavigate?: () => void; className?: string }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'O';
  const userDisplayName = user?.name || 'Operations Lead';
  const userRole = formatRoleLabel(user?.role);

  return (
    <aside
      className={`relative flex h-full w-64 lg:w-[17.5rem] shrink-0 flex-col overflow-hidden bg-[#0E1615]/95 backdrop-blur-2xl border-r border-white/10 shadow-[8px_0_32px_-12px_rgba(16,24,23,0.42)] select-none ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 h-44 w-56 rounded-full opacity-35 blur-[52px]"
        style={{ background: 'radial-gradient(circle, rgba(213, 226, 74, 0.55) 0%, transparent 72%)' }}
      />

      <div className="relative z-10 px-5 h-[4.25rem] border-b border-white/10 flex items-center justify-between shrink-0">
        <Link
          href="/admin"
          onClick={onNavigate}
          aria-label="ObCrew Home"
          className="flex items-center gap-3 group focus:outline-none rounded-xl flex-1"
        >
          <Image
            src="/obpark-falcon-icon.svg"
            alt="ObPark"
            width={649}
            height={605}
            priority
            unoptimized
            className="h-9 w-auto transition-transform duration-200 group-hover:scale-[1.04]"
          />
        </Link>
        {onNavigate && (
          <button
            onClick={onNavigate}
            className="md:hidden p-1.5 text-[#B4C8BE] hover:text-white rounded-lg hover:bg-white/10 transition-colors"
            title="Close menu"
            type="button"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="relative z-10 flex-1 px-3 py-5 space-y-6 overflow-y-auto custom-scrollbar">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1.5">
            <div className="px-3 pb-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9AB2A6] font-michroma">
                {group.label}
              </p>
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[0.8125rem] transition-all ${
                    isActive
                      ? 'ob-clay-btn-lime font-semibold'
                      : 'text-[#DCE8E1] font-medium hover:text-white hover:bg-white/[0.08] border border-transparent hover:border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#101817]' : 'text-[#9EB7AA]'}`} />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {isActive && <ChevronRight className="h-3.5 w-3.5 text-[#101817] shrink-0" />}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="relative z-10 p-3.5 border-t border-white/10">
        <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-white/[0.06] border border-white/12 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.12),inset_0_-2px_6px_rgba(0,0,0,0.28)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-full bg-gradient-to-b from-[#E4EF66] to-[#C8D638] text-[#101817] flex items-center justify-center font-bold text-xs shrink-0 shadow-[0_6px_14px_-6px_rgba(213,226,74,0.6),inset_0_1.5px_1px_rgba(255,255,255,0.75)]">
              {userInitial}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{userDisplayName}</p>
              <p className="text-[11px] text-[#A8BFB3] truncate">{userRole}</p>
            </div>
          </div>
          <button
            onClick={logout}
            title="Sign out"
            aria-label="Sign out"
            type="button"
            className="p-2 text-[#B4C8BE] hover:text-[#FF7A75] hover:bg-[#D94B45]/18 rounded-xl transition-colors shrink-0"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
