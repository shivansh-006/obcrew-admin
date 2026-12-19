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
  X,
} from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import { CrewProfileDrawer } from '@/components/crew/CrewProfileDrawer';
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
  { label: 'All Service Types', value: 'ALL' },
  { label: 'DRIVER', value: 'DRIVER' },
  { label: 'MECHANIC', value: 'MECHANIC' },
];

const DUTY_FILTERS: { label: string; value: CrewDutyStatusFilter }[] = [
  { label: 'All Duty Statuses', value: 'ALL' },
  { label: 'ONLINE', value: 'ONLINE' },
  { label: 'OFFLINE', value: 'OFFLINE' },
];

const ONBOARDING_FILTERS: { label: string; value: CrewOnboardingFilter }[] = [
  { label: 'All Onboarding Types', value: 'ALL' },
  { label: 'FREELANCE', value: 'FREELANCE' },
  { label: 'AGENCY_AFFILIATED', value: 'VENDOR_FLEET' },
];

interface ActiveCrewRosterSectionProps {
  state: ActiveRosterState;
  onStateChange: (updater: (prev: ActiveRosterState) => ActiveRosterState) => void;
  onViewProfile?: (crewId: string) => void;
}

/** Active Crew Roster directory wired to GET /admin/crew?kycStatus=APPROVED. */
export function ActiveCrewRosterSection({
  state,
  onStateChange,
  onViewProfile,
}: ActiveCrewRosterSectionProps) {
  const token = useAuthStore((s) => s.token);
  const authenticated = useAuthStore((s) => s.isAuthenticated);
  const authUnavailable = !authenticated || !token;

  const [debouncedSearch, setDebouncedSearch] = useState(state.search);
  const [selectedCrewId, setSelectedCrewId] = useState<string | null>(null);

  const handleOpenProfile = (crewId: string) => {
    setSelectedCrewId(crewId);
    onViewProfile?.(crewId);
  };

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

  const handleClearSearch = () => {
    setDebouncedSearch('');
    onStateChange((prev) => ({ ...prev, search: '', page: 1 }));
  };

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
          <h2 className={`${microgrammaBold.className} text-base font-bold text-[#2A2720] tracking-wide`}>
            Active Crew Roster
          </h2>
          <p className="text-xs text-[#78857F] mt-1">
            Search verified drivers and mechanics, monitor duty status, and manage account access.
          </p>
        </div>

        <button
          type="button"
          disabled={authUnavailable || rosterQuery.isFetching}
          onClick={() => void rosterQuery.refetch()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#A3B197]/50 bg-white text-xs font-semibold text-[#263431] hover:bg-[#EAF2EF] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5E24A] transition-colors self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${rosterQuery.isFetching ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Auth Warning Banner */}
      {authUnavailable && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[#E99A35]/35 bg-[#E99A35]/12 p-4 text-sm text-[#B57018]"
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
          className="flex items-center justify-between gap-3 rounded-xl border border-[#D94B45]/30 bg-[#D94B45]/10 p-3.5 text-xs text-[#C03D37]"
        >
          <span>
            {rosterQuery.error.message === 'AUTHENTICATION'
              ? 'Your session cannot access the crew directory. Sign in again or verify your admin permissions.'
              : `Failed to load active crew roster (${rosterQuery.error.message}).`}
          </span>
          <button
            type="button"
            onClick={() => void rosterQuery.refetch()}
            className="flex shrink-0 items-center gap-1 font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94B45]/40 rounded px-1"
          >
            <RefreshCw size={13} />
            Retry
          </button>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white rounded-xl border border-[#A3B197]/45 shadow-sm p-4 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#78857F] pointer-events-none" />
            <input
              type="text"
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
              className="w-full pl-9 pr-9 py-2 text-xs bg-[#EAF2EF]/70 border border-[#A3B197]/60 text-[#263431] placeholder:text-[#78857F] rounded-lg outline-none focus:border-[#2A2720] focus:bg-white focus:ring-2 focus:ring-[#D5E24A]/40 transition-all"
            />
            {state.search.length > 0 && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search query"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-[#78857F] hover:text-[#2A2720] hover:bg-[#EAF2EF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5E24A] transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#A3B197]/50 text-xs font-semibold text-[#263431] hover:bg-[#EAF2EF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5E24A] transition-colors self-start md:self-auto"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#A3B197]/30">
          <FilterSelect
            id="roster-service-filter"
            label="Service Type"
            options={SERVICE_FILTERS}
            value={state.serviceType}
            onChange={(serviceType) =>
              onStateChange((prev) => ({ ...prev, serviceType, page: 1 }))
            }
          />
          <FilterSelect
            id="roster-duty-filter"
            label="Duty Status"
            options={DUTY_FILTERS}
            value={state.dutyStatus}
            onChange={(dutyStatus) =>
              onStateChange((prev) => ({ ...prev, dutyStatus, page: 1 }))
            }
          />
          <FilterSelect
            id="roster-onboarding-filter"
            label="Onboarding Type"
            options={ONBOARDING_FILTERS}
            value={state.onboardingType}
            onChange={(onboardingType) =>
              onStateChange((prev) => ({ ...prev, onboardingType, page: 1 }))
            }
          />
        </div>
      </div>

      {/* Roster Table Container */}
      <div className="bg-white rounded-xl border border-[#A3B197]/45 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-[#A3B197]/30 flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#2A2720]">
            Verified Crew Directory ({total})
          </span>
          <span className="text-[11px] text-[#78857F]">
            {rosterQuery.isFetching && !rosterQuery.isLoading
              ? 'Updating…'
              : `Page ${currentPage} of ${totalPages}`}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#A3B197]/35 bg-[#EAF2EF] text-[10px] font-bold uppercase tracking-wider text-[#78857F]">
                <th className="py-3 px-4 whitespace-nowrap">Crew ID</th>
                <th className="py-3 px-4 whitespace-nowrap">Crew Member</th>
                <th className="py-3 px-4 whitespace-nowrap">Phone Number</th>
                <th className="py-3 px-4 whitespace-nowrap">Service Type</th>
                <th className="py-3 px-4 whitespace-nowrap">Duty Status</th>
                <th className="py-3 px-4 whitespace-nowrap">Onboarding Type</th>
                <th className="py-3 px-4 whitespace-nowrap">Account Status</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody
              className={`divide-y divide-[#A3B197]/25 transition-opacity ${
                rosterQuery.isFetching && !rosterQuery.isLoading ? 'opacity-70' : 'opacity-100'
              }`}
            >
              {rosterQuery.isLoading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    {Array.from({ length: 8 }).map((__, colIdx) => (
                      <td key={colIdx} className="py-4 px-4">
                        <div className="h-3.5 bg-[#EAF2EF] rounded w-20" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 px-4 text-center">
                    <div className="mx-auto max-w-sm flex flex-col items-center gap-2">
                      <div className="h-10 w-10 rounded-full bg-[#EAF2EF] text-[#2A2720] flex items-center justify-center">
                        <Users className="h-5 w-5" />
                      </div>
                      <p className="text-sm font-semibold text-[#2A2720]">
                        {authUnavailable
                          ? 'Authentication required'
                          : hasActiveFilters
                            ? 'No matching search results'
                            : 'No active crew members yet'}
                      </p>
                      <p className="text-xs text-[#78857F]">
                        {authUnavailable
                          ? 'Sign in with a verified admin account to view active crew.'
                          : hasActiveFilters
                            ? 'No approved crew matched your current search or filter criteria.'
                            : 'Approved drivers and roadside mechanics will appear here once verified.'}
                      </p>
                      {hasActiveFilters && !authUnavailable && (
                        <button
                          type="button"
                          onClick={handleReset}
                          className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#A3B197]/50 text-xs font-semibold text-[#263431] hover:bg-[#EAF2EF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5E24A]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Reset Filters</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                items.map((crew) => (
                  <CrewRosterRow key={crew.id} crew={crew} onViewProfile={handleOpenProfile} />
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Container */}
        <div className="px-4 py-3 border-t border-[#A3B197]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#78857F]">
          <span>
            Page {currentPage} of {totalPages} · {total} total
          </span>
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              disabled={state.page <= 1 || rosterQuery.isFetching}
              onClick={() =>
                onStateChange((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#A3B197]/50 font-semibold text-[#263431] hover:bg-[#EAF2EF] disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5E24A] transition-colors"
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
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#A3B197]/50 font-semibold text-[#263431] hover:bg-[#EAF2EF] disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5E24A] transition-colors"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <CrewProfileDrawer
        crewId={selectedCrewId}
        onClose={() => setSelectedCrewId(null)}
      />
    </div>
  );
}

function CrewRosterRow({
  crew,
  onViewProfile,
}: {
  crew: CrewRosterItem;
  onViewProfile?: (crewId: string) => void;
}) {
  const dutyBadge = crew.isBusy
    ? { label: 'ON JOB', cls: 'bg-[#101817] text-[#D5E24A] border-[#101817]' }
    : crew.isOnline === true
      ? { label: 'ONLINE', cls: 'bg-[#23865A]/12 text-[#23865A] border-[#23865A]/30' }
      : crew.isOnline === false
        ? { label: 'OFFLINE', cls: 'bg-[#EAF2EF] text-[#78857F] border-[#A3B197]/50' }
        : { label: '—', cls: 'bg-[#EAF2EF] text-[#78857F] border-[#A3B197]/40' };

  const isAccountActive = crew.user.isActive !== false;
  const onboardingLabel =
    crew.onboardingType === 'VENDOR_FLEET'
      ? 'AGENCY_AFFILIATED'
      : crew.onboardingType || '—';

  return (
    <tr className="hover:bg-[#EAF2EF]/45 transition-colors text-xs">
      <td className="py-3.5 px-4 font-mono text-[11px] text-[#78857F] whitespace-nowrap" title={crew.id}>
        {crew.id.slice(0, 8)}…
      </td>
      <td className="py-3.5 px-4 min-w-[160px]">
        <div className="font-semibold text-[#2A2720]">{crew.fullName || 'Unnamed Crew'}</div>
        {crew.user.email && (
          <div className="text-[11px] text-[#78857F] truncate max-w-[200px]">{crew.user.email}</div>
        )}
      </td>
      <td className="py-3.5 px-4 text-[#263431] whitespace-nowrap">
        {crew.user.phoneNumber || '—'}
      </td>
      <td className="py-3.5 px-4 whitespace-nowrap">
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
            crew.serviceType === 'DRIVER'
              ? 'bg-[#D5E24A]/35 text-[#2A2720] border-[#D5E24A]'
              : 'bg-[#E99A35]/15 text-[#B57018] border-[#E99A35]/35'
          }`}
        >
          {crew.serviceType}
        </span>
      </td>
      <td className="py-3.5 px-4 whitespace-nowrap">
        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${dutyBadge.cls}`}>
          {dutyBadge.label}
        </span>
      </td>
      <td className="py-3.5 px-4 whitespace-nowrap">
        {crew.onboardingType ? (
          <div>
            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#EAF2EF] text-[#263431]">
              {onboardingLabel}
            </span>
            {crew.vendorProfile?.companyName && (
              <p className="text-[10px] text-[#78857F] mt-0.5 truncate max-w-[160px]">
                {crew.vendorProfile.companyName}
              </p>
            )}
          </div>
        ) : (
          <span className="text-[#78857F]">—</span>
        )}
      </td>
      <td className="py-3.5 px-4 whitespace-nowrap">
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
            isAccountActive
              ? 'bg-[#23865A]/12 text-[#23865A] border-[#23865A]/30'
              : 'bg-[#D94B45]/12 text-[#D94B45] border-[#D94B45]/30'
          }`}
        >
          {isAccountActive ? 'ACTIVE' : 'SUSPENDED'}
        </span>
      </td>
      <td className="py-3.5 px-4 text-right whitespace-nowrap">
        <button
          type="button"
          onClick={() => onViewProfile?.(crew.id)}
          aria-label={`View profile for ${crew.fullName || crew.id}`}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#A3B197]/50 text-[11px] font-semibold text-[#263431] hover:bg-[#EAF2EF] hover:border-[#2A2720] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5E24A] transition-colors"
        >
          <Eye className="h-3.5 w-3.5 text-[#78857F]" />
          <span>View Profile</span>
        </button>
      </td>
    </tr>
  );
}

function FilterSelect<T extends string>({
  id,
  label,
  options,
  value,
  onChange,
}: {
  id: string;
  label: string;
  options: { label: string; value: T }[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={id}
        className="text-[10px] font-bold uppercase tracking-wider text-[#78857F]"
      >
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="w-full px-3 py-2 text-xs font-medium text-[#263431] bg-[#EAF2EF]/70 border border-[#A3B197]/60 rounded-lg outline-none focus:border-[#2A2720] focus:bg-white focus:ring-2 focus:ring-[#D5E24A]/40 transition-all"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
