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
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Tooltip } from '@/components/ui/Feedback';
import { cn } from '@/lib/utils';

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
    label: 'Workforce & Fleet',
    items: [
      { href: '/admin/crew', label: 'Crew KYC & Roster', icon: Users },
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
  return (
    ROLE_LABELS[role] ??
    role
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

export function Sidebar({
  onNavigate,
  collapsed = false,
  onToggleCollapse,
  className = '',
}: {
  onNavigate?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  className?: string;
}) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'O';
  const userDisplayName = user?.name || 'Operations Lead';
  const userRole = formatRoleLabel(user?.role);

  return (
    <aside
      aria-label="Primary navigation"
      className={cn(
        'relative flex h-full shrink-0 flex-col overflow-hidden bg-[#0E1715]/[0.97] backdrop-blur-2xl border-r border-white/10 shadow-[8px_0_32px_-12px_rgba(11,18,17,0.48)] select-none transition-[width] duration-200 ease-out',
        collapsed ? 'w-[4.75rem]' : 'w-64 lg:w-[17.25rem]',
        className
      )}
    >
      {/* Subtle top-left lime ambient wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 h-44 w-56 rounded-full opacity-25 blur-[56px]"
        style={{ background: 'radial-gradient(circle, rgba(213, 226, 74, 0.55) 0%, transparent 72%)' }}
      />

      {/* Brand Bar */}
      <div
        className={cn(
          'relative z-10 h-[4.25rem] border-b border-white/10 flex items-center shrink-0',
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        )}
      >
        <Link
          href="/admin"
          onClick={onNavigate}
          aria-label="ObCrew Home"
          className={cn(
            'flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5E24A] rounded-xl min-w-0',
            collapsed ? 'justify-center' : 'flex-1'
          )}
        >
          <Image
            src="/obpark-falcon-icon.svg"
            alt="ObPark"
            width={649}
            height={605}
            priority
            unoptimized
            className={cn(
              'w-auto shrink-0 transition-transform duration-200 group-hover:scale-[1.04]',
              collapsed ? 'h-8' : 'h-9'
            )}
          />
        </Link>

        {onToggleCollapse && !onNavigate && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden md:flex p-1.5 rounded-lg text-[#A5B7AE] hover:text-white hover:bg-white/10 transition-colors shrink-0"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        )}

        {onNavigate && (
          <button
            onClick={onNavigate}
            className="md:hidden p-1.5 text-[#A5B7AE] hover:text-white rounded-lg hover:bg-white/10 transition-colors"
            title="Close menu"
            aria-label="Close navigation menu"
            type="button"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Navigation Groups */}
      <nav className="relative z-10 flex-1 px-2.5 py-5 space-y-5 overflow-y-auto custom-scrollbar">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            {!collapsed ? (
              <div className="px-3 pb-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#8DA499]">
                  {group.label}
                </p>
              </div>
            ) : (
              <div className="mx-3 my-2 border-t border-white/10" aria-hidden="true" />
            )}

            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);

              const linkEl = (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex items-center rounded-xl text-[0.8125rem] leading-[1.4] transition-[background-color,color,border-color,transform] duration-150 ease-[cubic-bezier(0.32,0.72,0,1)]',
                    collapsed ? 'justify-center px-0 py-2.5 w-11 mx-auto' : 'justify-between px-3.5 py-2.5',
                    isActive
                      ? 'ob-clay-btn-lime font-bold'
                      : 'text-[#DCE8E1] font-medium hover:text-white hover:bg-white/[0.08] border border-transparent hover:border-white/10'
                  )}
                >
                  <div className={cn('flex items-center min-w-0', collapsed ? 'justify-center' : 'gap-2.5')}>
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0 transition-transform duration-150',
                        isActive ? 'text-[#101817]' : 'text-[#9EB7AA]'
                      )}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </div>
                  {!collapsed && isActive && (
                    <ChevronRight className="h-3.5 w-3.5 text-[#101817] shrink-0" />
                  )}
                </Link>
              );

              return collapsed ? (
                <Tooltip key={item.href} content={item.label} side="right" className="w-full flex justify-center">
                  {linkEl}
                </Tooltip>
              ) : (
                linkEl
              );
            })}
          </div>
        ))}
      </nav>

      {/* Profile & Logout Footer */}
      <div className="relative z-10 p-3 border-t border-white/10">
        {collapsed ? (
          <div className="flex flex-col items-center gap-2">
            <Tooltip content={`${userDisplayName} (${userRole})`} side="right">
              <div className="h-9 w-9 rounded-full bg-gradient-to-b from-[#E4EF66] to-[#C8D638] text-[#101817] flex items-center justify-center font-bold text-xs shadow-[0_6px_14px_-6px_rgba(213,226,74,0.6),inset_0_1.5px_1px_rgba(255,255,255,0.75)]">
                {userInitial}
              </div>
            </Tooltip>
            <Tooltip content="Sign out" side="right">
              <button
                onClick={logout}
                aria-label="Sign out"
                type="button"
                className="p-2 text-[#A5B7AE] hover:text-[#FF8A85] hover:bg-[#C83731]/20 rounded-xl transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </Tooltip>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-white/[0.06] border border-white/12 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.12),inset_0_-2px_6px_rgba(0,0,0,0.28)]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-9 w-9 rounded-full bg-gradient-to-b from-[#E4EF66] to-[#C8D638] text-[#101817] flex items-center justify-center font-bold text-xs shrink-0 shadow-[0_6px_14px_-6px_rgba(213,226,74,0.6),inset_0_1.5px_1px_rgba(255,255,255,0.75)]">
                {userInitial}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">{userDisplayName}</p>
                <p className="text-[11px] text-[#A5B7AE] truncate">{userRole}</p>
              </div>
            </div>
            <button
              onClick={logout}
              title="Sign out"
              aria-label="Sign out"
              type="button"
              className="p-2 text-[#A5B7AE] hover:text-[#FF8A85] hover:bg-[#C83731]/20 rounded-xl transition-colors shrink-0"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
