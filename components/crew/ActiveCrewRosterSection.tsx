'use client';

import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eye,
  RefreshCw,
  RotateCcw,
  Search,
  Users,
} from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import { fetchApprovedCrewRoster } from '@/services/crew.service';
import { useAuthStore } from '@/store/auth.store';
import type {
  ActiveRosterState,
  CrewDutyStatusFilter,
  CrewOnboardingFilter,
  CrewRosterItem,
  CrewServiceFilter,
} from '@/types/crew';

const SERVICE_FILTERS: { label: string; value: CrewServiceFilter }[] = [
  { label: 'ALL', value: 'ALL' },
  { label: 'DRIVER', value: 'DRIVER' },
  { label: 'MECHANIC', value: 'MECHANIC' },
];

const DUTY_FILTERS: { label: string; value: CrewDutyStatusFilter }[] = [
  { label: 'ALL', value: 'ALL' },
  { label: 'ONLINE', value: 'ONLINE' },
  { label: 'OFFLINE', value: 'OFFLINE' },
];

const ONBOARDING_FILTERS: { label: string; value: CrewOnboardingFilter }[] = [
  { label: 'ALL', value: 'ALL' },
  { label: 'FREELANCE', value: 'FREELANCE' },
  { label: 'AGENCY', value: 'VENDOR_FLEET' },
];

interface ActiveCrewRosterSectionProps {
  state: ActiveRosterState;
  onStateChange: (updater: (prev: ActiveRosterState) => ActiveRosterState) => void;
}

/** Active Crew Roster directory wired to GET /admin/crew?kycStatus=APPROVED. */
export function ActiveCrewRosterSection({ state, onStateChange }: ActiveCrewRosterSectionProps) {
  const token = useAuthStore((s) => s.token);
  const authenticated = useAuthStore((s) => s.isAuthenticated);
  const authUnavailable = !authenticated || !token || token === 'mock-dev-admin-token';

  const [debouncedSearch, setDebouncedSearch] = useState(state.search);

  useEffect(() => {
    if (!state.search) {
      setDebouncedSearch('');
      return;
    }
    const timer = setTimeout(() => {
      setDebouncedSearch(state.search);
    }, 300);
    return () => clearTimeout(timer);
  }, [state.search]);

  const rosterQuery = useQuery({
    queryKey: [
      'admin-crew',
      'roster',
      {
        page: state.page,
        limit: state.limit,
        serviceType: state.serviceType,
        dutyStatus: state.dutyStatus,
        onboardingType: state.onboardingType,
        search: debouncedSearch.trim(),
      },
    ],
    queryFn: ({ signal }) =>
      fetchApprovedCrewRoster(
        token as string,
        {
          page: state.page,
          limit: state.limit,
          serviceType: state.serviceType,
          dutyStatus: state.dutyStatus,
          onboardingType: state.onboardingType,
          search: debouncedSearch,
        },
        signal,
      ),
    enabled: !authUnavailable,
    placeholderData: keepPreviousData,
  });

  const hasActiveFilters =
    state.search.trim().length > 0 ||
    state.serviceType !== 'ALL' ||
    state.dutyStatus !== 'ALL' ||
    state.onboardingType !== 'ALL';

  const handleReset = () => {
    setDebouncedSearch('');
    onStateChange((prev) => ({
      ...prev,
      search: '',
      serviceType: 'ALL',
      dutyStatus: 'ALL',
      onboardingType: 'ALL',
      page: 1,
    }));
  };

  const items = rosterQuery.data?.data ?? [];
  const total = rosterQuery.data?.total ?? 0;
  const currentPage = rosterQuery.data?.page ?? state.page;
  const pageLimit = rosterQuery.data?.limit ?? state.limit;
  const totalPages = Math.max(1, Math.ceil(total / Math.max(1, pageLimit)));

  return (
    <div className="space-y-6">
      {/* Section Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className={`${microgrammaBold.className} text-base font-bold text-slate-900 tracking-wide`}>
            Active Crew Roster
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Search verified drivers and mechanics, monitor duty status, and manage account access.
          </p>
        </div>

        <button
          type="button"
          disabled={authUnavailable || rosterQuery.isFetching}
          onClick={() => void rosterQuery.refetch()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${rosterQuery.isFetching ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Auth Warning Banner */}
      {authUnavailable && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <AlertTriangle size={17} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Admin authentication required</p>
            <p className="mt-1 text-xs leading-5">
              This session does not contain a verified backend access token. Sign in with an OBCrew admin account to load the active crew roster.
            </p>
          </div>
        </div>
      )}

      {/* Error Banner */}
      {!authUnavailable && rosterQuery.isError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800"
        >
          <span>
            {rosterQuery.error.message === 'AUTHENTICATION'
              ? 'Your session cannot access the crew directory. Sign in again or verify your admin permissions.'
              : `Failed to load active crew roster (${rosterQuery.error.message}).`}
          </span>
          <button
            type="button"
            onClick={() => void rosterQuery.refetch()}
            className="flex shrink-0 items-center gap-1 font-semibold hover:underline"
          >
            <RefreshCw size={13} />
            Retry
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={state.search}
              onChange={(e) =>
                onStateChange((prev) => ({
                  ...prev,
                  search: e.target.value,
                  page: 1,
                }))
              }
              aria-label="Search active crew by name, phone number, or crew ID"
              placeholder="Search by crew name, phone number, or crew ID…"
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-[#074139] focus:bg-white transition-all"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors self-start md:self-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1 border-t border-slate-100">
          <FilterGroup
            label="Service"
            options={SERVICE_FILTERS}
            value={state.serviceType}
            onChange={(serviceType) =>
              onStateChange((prev) => ({ ...prev, serviceType, page: 1 }))
            }
          />
          <FilterGroup
            label="Duty"
            options={DUTY_FILTERS}
            value={state.dutyStatus}
            onChange={(dutyStatus) =>
              onStateChange((prev) => ({ ...prev, dutyStatus, page: 1 }))
            }
          />
          <FilterGroup
            label="Onboarding"
            options={ONBOARDING_FILTERS}
            value={state.onboardingType}
            onChange={(onboardingType) =>
              onStateChange((prev) => ({ ...prev, onboardingType, page: 1 }))
            }
          />
        </div>
      </div>

      {/* Roster Table Container */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-700">
            Verified Crew Directory ({total})
          </span>
          <span className="text-[11px] text-slate-400">
            {rosterQuery.isFetching && !rosterQuery.isLoading
              ? 'Updating…'
              : `Page ${currentPage} of ${totalPages}`}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4">Crew ID</th>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Service Type</th>
                <th className="py-3 px-4">Duty Status</th>
                <th className="py-3 px-4">Onboarding</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rosterQuery.isLoading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    {Array.from({ length: 8 }).map((__, colIdx) => (
                      <td key={colIdx} className="py-4 px-4">
                        <div className="h-3.5 bg-slate-100 rounded w-20" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 px-4 text-center">
                    <div className="mx-auto max-w-sm flex flex-col items-center gap-2">
                      <div className="h-10 w-10 rounded-full bg-teal-50 text-[#074139] flex items-center justify-center">
                        <Users className="h-5 w-5" />
                      </div>
                      <p className="text-sm font-semibold text-slate-800">
                        {authUnavailable
                          ? 'Authentication required'
                          : 'No matching crew members found'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {authUnavailable
                          ? 'Sign in with a verified admin account to view active crew.'
                          : hasActiveFilters
                            ? 'Try adjusting or resetting your search and filter criteria.'
                            : 'No approved crew members are currently available.'}
                      </p>
                      {hasActiveFilters && !authUnavailable && (
                        <button
                          type="button"
                          onClick={handleReset}
                          className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Reset Filters</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                items.map((crew) => <CrewRosterRow key={crew.id} crew={crew} />)
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Container */}
        <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            Page {currentPage} of {totalPages} · {total} total
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={state.page <= 1 || rosterQuery.isFetching}
              onClick={() =>
                onStateChange((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              disabled={state.page >= totalPages || rosterQuery.isFetching}
              onClick={() =>
                onStateChange((prev) => ({
                  ...prev,
                  page: Math.min(totalPages, prev.page + 1),
                }))
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CrewRosterRow({ crew }: { crew: CrewRosterItem }) {
  const dutyBadge = crew.isBusy
    ? { label: 'ON JOB', cls: 'bg-cyan-50 text-cyan-800 border-cyan-200' }
    : crew.isOnline === true
      ? { label: 'ONLINE', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
      : crew.isOnline === false
        ? { label: 'OFFLINE', cls: 'bg-slate-100 text-slate-600 border-slate-200' }
        : { label: '—', cls: 'bg-slate-50 text-slate-400 border-slate-200' };

  const isAccountActive = crew.user.isActive !== false;

  return (
    <tr className="hover:bg-slate-50/60 transition-colors text-xs">
      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500" title={crew.id}>
        {crew.id.slice(0, 8)}…
      </td>
      <td className="py-3.5 px-4">
        <div className="font-semibold text-slate-900">{crew.fullName || 'Unnamed Crew'}</div>
        {crew.user.email && (
          <div className="text-[11px] text-slate-400 truncate max-w-[180px]">{crew.user.email}</div>
        )}
      </td>
      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
        {crew.user.phoneNumber || '—'}
      </td>
      <td className="py-3.5 px-4">
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
            crew.serviceType === 'DRIVER'
              ? 'bg-cyan-50 text-cyan-800 border-cyan-200'
              : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}
        >
          {crew.serviceType}
        </span>
      </td>
      <td className="py-3.5 px-4">
        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${dutyBadge.cls}`}>
          {dutyBadge.label}
        </span>
      </td>
      <td className="py-3.5 px-4">
        {crew.onboardingType ? (
          <div>
            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
              {crew.onboardingType}
            </span>
            {crew.vendorProfile?.companyName && (
              <p className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[160px]">
                {crew.vendorProfile.companyName}
              </p>
            )}
          </div>
        ) : (
          <span className="text-slate-400">—</span>
        )}
      </td>
      <td className="py-3.5 px-4">
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
            isAccountActive
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-rose-50 text-rose-700 border-rose-200'
          }`}
        >
          {isAccountActive ? 'ACTIVE' : 'SUSPENDED'}
        </span>
      </td>
      <td className="py-3.5 px-4 text-right">
        <button
          type="button"
          title="Profile drawer will be wired in the next phase"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
        >
          <Eye className="h-3 w-3" />
          <span>View</span>
        </button>
      </td>
    </tr>
  );
}

function FilterGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { label: string; value: T }[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
        {label}:
      </span>
      <div className="flex items-center gap-1 p-0.5 bg-slate-50 border border-slate-200 rounded-lg">
        {options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
              value === opt.value
                ? 'bg-[#074139] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}
