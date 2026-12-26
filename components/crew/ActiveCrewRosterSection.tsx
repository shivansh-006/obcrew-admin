'use client';

import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Eye,
  RefreshCw,
  RotateCcw,
  Users,
} from 'lucide-react';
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
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  FormField,
  Pagination,
  SearchInput,
  Select,
  Surface,
  SurfaceHeader,
  SurfaceTitle,
  TableSkeleton,
} from '@/components/ui';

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
    <div className="space-y-4">
      {authUnavailable && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-[#E99A35]/40 bg-[#E99A35]/14 p-4 text-xs text-[#93550B]"
        >
          <AlertTriangle size={17} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-bold">Admin authentication required</p>
            <p className="mt-0.5 leading-relaxed">
              This session does not contain a verified backend access token. Sign in with an OBCrew admin account to load the active crew roster.
            </p>
          </div>
        </div>
      )}

      {!authUnavailable && rosterQuery.isError && (
        <Surface variant="data" padding="sm">
          <ErrorState
            title="Failed to load active crew roster"
            message={
              rosterQuery.error.message === 'AUTHENTICATION'
                ? 'Your session cannot access the crew directory. Sign in again or verify your admin permissions.'
                : rosterQuery.error.message
            }
            onRetry={() => void rosterQuery.refetch()}
          />
        </Surface>
      )}

      <Surface variant="glass" padding="sm" className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <SearchInput
            value={state.search}
            onChange={(val) =>
              onStateChange((prev) => ({
                ...prev,
                search: val,
                page: 1,
              }))
            }
            onClear={handleClearSearch}
            aria-label="Search active crew by name, phone number, or crew ID"
            placeholder="Search by crew name, phone number, or crew ID…"
            containerClassName="flex-1"
          />

          <div className="flex items-center gap-2 shrink-0">
            {hasActiveFilters && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleReset}
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              >
                Reset
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              disabled={authUnavailable || rosterQuery.isFetching}
              loading={rosterQuery.isFetching && !rosterQuery.isLoading}
              onClick={() => void rosterQuery.refetch()}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Refresh
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#101817]/[0.07]">
          <FormField label="Service Type" htmlFor="roster-service-filter">
            <Select
              id="roster-service-filter"
              value={state.serviceType}
              onChange={(e) =>
                onStateChange((prev) => ({
                  ...prev,
                  serviceType: e.target.value as CrewServiceFilter,
                  page: 1,
                }))
              }
            >
              {SERVICE_FILTERS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Duty Status" htmlFor="roster-duty-filter">
            <Select
              id="roster-duty-filter"
              value={state.dutyStatus}
              onChange={(e) =>
                onStateChange((prev) => ({
                  ...prev,
                  dutyStatus: e.target.value as CrewDutyStatusFilter,
                  page: 1,
                }))
              }
            >
              {DUTY_FILTERS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Onboarding Type" htmlFor="roster-onboarding-filter">
            <Select
              id="roster-onboarding-filter"
              value={state.onboardingType}
              onChange={(e) =>
                onStateChange((prev) => ({
                  ...prev,
                  onboardingType: e.target.value as CrewOnboardingFilter,
                  page: 1,
                }))
              }
            >
              {ONBOARDING_FILTERS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </FormField>
        </div>
      </Surface>

      <Surface variant="data" className="overflow-hidden">
        <SurfaceHeader>
          <div className="flex items-center gap-2">
            <SurfaceTitle>Verified Crew Directory</SurfaceTitle>
            <Badge variant="emerald" size="xs" className="tabular-nums">
              {total} verified
            </Badge>
          </div>
          <span className="text-[11px] font-medium text-[#52645D] tabular-nums">
            {rosterQuery.isFetching && !rosterQuery.isLoading
              ? 'Updating…'
              : `Page ${currentPage} of ${totalPages}`}
          </span>
        </SurfaceHeader>

        {rosterQuery.isLoading ? (
          <TableSkeleton rows={5} cols={7} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title={
              authUnavailable
                ? 'Authentication required'
                : hasActiveFilters
                  ? 'No matching search results'
                  : 'No active crew members yet'
            }
            description={
              authUnavailable
                ? 'Sign in with a verified admin account to view active crew.'
                : hasActiveFilters
                  ? 'No approved crew matched your current search or filter criteria.'
                  : 'Approved drivers and roadside mechanics will appear here once verified.'
            }
            action={
              hasActiveFilters && !authUnavailable ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleReset}
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                >
                  Reset Filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#101817]/[0.08] bg-[#F2F6F3] text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#394A43]">
                    <th className="py-3 px-4 whitespace-nowrap">Crew ID</th>
                    <th className="py-3 px-4 whitespace-nowrap">Crew Member</th>
                    <th className="py-3 px-4 whitespace-nowrap">Phone Number</th>
                    <th className="py-3 px-4 whitespace-nowrap">Service Type</th>
                    <th className="py-3 px-4 whitespace-nowrap">Duty Status</th>
                    <th className="py-3 px-4 whitespace-nowrap">Onboarding</th>
                    <th className="py-3 px-4 whitespace-nowrap">Account</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody
                  className={`divide-y divide-[#101817]/[0.06] transition-opacity ${
                    rosterQuery.isFetching && !rosterQuery.isLoading ? 'opacity-70' : 'opacity-100'
                  }`}
                >
                  {items.map((crew) => (
                    <CrewRosterRow key={crew.id} crew={crew} onViewProfile={handleOpenProfile} />
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile/Tablet Cards (< lg) */}
            <div className="lg:hidden divide-y divide-[#101817]/[0.07]">
              {items.map((crew) => {
                const isAccountActive = crew.user.isActive !== false;
                return (
                  <div key={crew.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#101817] truncate">
                          {crew.fullName || 'Unnamed Crew'}
                        </p>
                        <p className="text-xs text-[#52645D] font-mono">
                          {crew.user.phoneNumber || '—'} · {crew.id.slice(0, 8)}…
                        </p>
                      </div>
                      <Badge variant={isAccountActive ? 'emerald' : 'rose'} size="xs">
                        {isAccountActive ? 'ACTIVE' : 'SUSPENDED'}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={crew.serviceType === 'DRIVER' ? 'lime' : 'amber'} size="xs">
                          {crew.serviceType}
                        </Badge>
                        <Badge
                          variant={crew.isBusy ? 'charcoal' : crew.isOnline ? 'emerald' : 'neutral'}
                          size="xs"
                          dot={crew.isBusy || crew.isOnline}
                        >
                          {crew.isBusy ? 'ON JOB' : crew.isOnline ? 'ONLINE' : 'OFFLINE'}
                        </Badge>
                      </div>
                      <Button
                        variant="secondary"
                        size="xs"
                        onClick={() => handleOpenProfile(crew.id)}
                        leftIcon={<Eye className="h-3.5 w-3.5" />}
                      >
                        View Profile
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        <Pagination
          page={currentPage}
          totalPages={totalPages}
          totalItems={total}
          itemLabel="total"
          disabled={rosterQuery.isFetching}
          onPageChange={(nextPage) => onStateChange((prev) => ({ ...prev, page: nextPage }))}
        />
      </Surface>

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
  const isAccountActive = crew.user.isActive !== false;
  const onboardingLabel =
    crew.onboardingType === 'VENDOR_FLEET'
      ? 'AGENCY_AFFILIATED'
      : crew.onboardingType || '—';

  return (
    <tr className="hover:bg-[#EAF2EF]/55 transition-colors text-xs">
      <td
        className="py-3.5 px-4 font-mono text-[11px] text-[#52645D] whitespace-nowrap"
        title={crew.id}
      >
        {crew.id.slice(0, 8)}…
      </td>
      <td className="py-3.5 px-4 min-w-[160px]">
        <div className="font-bold text-[#101817]">{crew.fullName || 'Unnamed Crew'}</div>
        {crew.user.email && (
          <div className="text-[11px] text-[#52645D] truncate max-w-[200px]">{crew.user.email}</div>
        )}
      </td>
      <td className="py-3.5 px-4 text-[#101817] font-mono whitespace-nowrap">
        {crew.user.phoneNumber || '—'}
      </td>
      <td className="py-3.5 px-4 whitespace-nowrap">
        <Badge variant={crew.serviceType === 'DRIVER' ? 'lime' : 'amber'} size="xs">
          {crew.serviceType}
        </Badge>
      </td>
      <td className="py-3.5 px-4 whitespace-nowrap">
        {crew.isBusy ? (
          <Badge variant="charcoal" size="xs" dot pulse>
            ON JOB
          </Badge>
        ) : crew.isOnline === true ? (
          <Badge variant="emerald" size="xs" dot>
            ONLINE
          </Badge>
        ) : crew.isOnline === false ? (
          <Badge variant="neutral" size="xs">
            OFFLINE
          </Badge>
        ) : (
          <span className="text-[#52645D]">—</span>
        )}
      </td>
      <td className="py-3.5 px-4 whitespace-nowrap">
        {crew.onboardingType ? (
          <div>
            <Badge variant="neutral" size="xs">
              {onboardingLabel}
            </Badge>
            {crew.vendorProfile?.companyName && (
              <p className="text-[10.5px] text-[#52645D] mt-0.5 truncate max-w-[160px]">
                {crew.vendorProfile.companyName}
              </p>
            )}
          </div>
        ) : (
          <span className="text-[#52645D]">—</span>
        )}
      </td>
      <td className="py-3.5 px-4 whitespace-nowrap">
        <Badge variant={isAccountActive ? 'emerald' : 'rose'} size="xs">
          {isAccountActive ? 'ACTIVE' : 'SUSPENDED'}
        </Badge>
      </td>
      <td className="py-3.5 px-4 text-right whitespace-nowrap">
        <Button
          variant="secondary"
          size="xs"
          onClick={() => onViewProfile?.(crew.id)}
          aria-label={`View profile for ${crew.fullName || crew.id}`}
          leftIcon={<Eye className="h-3.5 w-3.5" />}
        >
          View Profile
        </Button>
      </td>
    </tr>
  );
}
