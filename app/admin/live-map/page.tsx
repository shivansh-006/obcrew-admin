'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Radio,
  RefreshCw,
  Users,
  BriefcaseBusiness,
  Radar,
} from 'lucide-react';
import { useAdminSurveillance } from '@/hooks/useAdminSurveillance';
import { useAuthStore } from '@/store/auth.store';
import { useSpatialTelemetryStore } from '@/store/useSpatialTelemetryStore';
import { fetchActiveDispatches } from '@/services/spatial-telemetry.service';
import type { CrewFilter } from '@/types/spatial-telemetry';
import { MapControls, MapEmpty } from '@/components/map/MapControls';
import { CrewDetailsDrawer } from '@/components/map/CrewDetailsDrawer';
import { Badge, Button, KpiCard, PageHeader } from '@/components/ui';

const SpatialMap = dynamic(() => import('@/components/map/SpatialMap'), {
  ssr: false,
  loading: () => <div className="h-full min-h-[460px] animate-pulse bg-[#0E1715]" />,
});

export default function LiveMapPage() {
  return <LiveMapDashboard />;
}

function LiveMapDashboard() {
  useAdminSurveillance();
  const token = useAuthStore((state) => state.token);
  const authenticated = useAuthStore((state) => state.isAuthenticated);
  const crewLocations = useSpatialTelemetryStore((state) => state.crewLocations);
  const selectedCrewId = useSpatialTelemetryStore((state) => state.selectedCrewId);
  const connection = useSpatialTelemetryStore((state) => state.connectionStatus);
  const selectCrew = useSpatialTelemetryStore((state) => state.selectCrew);
  const [filter, setFilter] = useState<CrewFilter>('ALL');
  const [radiusVisible, setRadiusVisible] = useState(false);
  const [page, setPage] = useState(1);

  const dispatchQuery = useQuery({
    queryKey: ['admin-active-dispatches', page],
    queryFn: () => fetchActiveDispatches(token as string, page, 50),
    enabled: !!token && authenticated,
    refetchInterval: 60_000,
  });

  const crew = useMemo(
    () =>
      Object.values(crewLocations).filter(
        (person) => filter === 'ALL' || person.role === filter || person.status === filter
      ),
    [crewLocations, filter]
  );

  const selectedCrew = selectedCrewId ? crewLocations[selectedCrewId] : undefined;
  const dispatch = dispatchQuery.data?.data.find(
    (item) => item.assignedCrew?.id === selectedCrewId
  );

  const statusText =
    connection === 'connected'
      ? 'Telemetry Connected'
      : connection === 'connecting'
        ? 'Connecting'
        : connection === 'reconnecting'
          ? 'Reconnecting'
          : connection === 'error'
            ? 'Authentication Error'
            : 'Disconnected';

  const statusVariant =
    connection === 'connected'
      ? 'emerald'
      : connection === 'error'
        ? 'rose'
        : 'amber';

  const authUnavailable = !authenticated || !token;

  return (
    <div className="space-y-5">
      <PageHeader
        kicker="Command Central · Spatial Telemetry"
        title="Live Fleet"
        accentTitle="Surveillance"
        description="Authenticated real-time crew GPS telemetry and active dispatch monitoring across the operational grid."
        actions={
          <Badge
            variant={statusVariant}
            dot
            pulse={connection === 'connected' || connection === 'connecting' || connection === 'reconnecting'}
            className="bg-white/10 border-white/15 text-white px-3 py-1.5"
          >
            <Radio size={13} className="text-[#D5E24A]" />
            <span>{statusText}</span>
          </Badge>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          title="Visible Crew"
          value={Object.keys(crewLocations).length}
          icon={Users}
          subtitle="Validated location markers"
        />
        <KpiCard
          title="Active Jobs"
          value={dispatchQuery.data?.total ?? '—'}
          icon={BriefcaseBusiness}
          variant="emerald"
          subtitle="Backend dispatch total"
        />
        <KpiCard
          title="Radius Overlay"
          value="5 km"
          icon={Radar}
          variant="charcoal"
          subtitle="Visual around selected crew"
        />
      </div>

      {authUnavailable && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-[#E99A35]/40 bg-[#E99A35]/14 p-4 text-xs text-[#93550B]"
        >
          <AlertTriangle size={17} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-bold">Admin authentication required</p>
            <p className="mt-1 leading-relaxed">
              This session does not contain a verified access token. Sign in with the backend to load dispatches and connect to crew surveillance.
            </p>
          </div>
        </div>
      )}

      {!authUnavailable && connection === 'error' && (
        <div
          role="alert"
          className="rounded-2xl border border-[#C83731]/30 bg-[#C83731]/10 p-4 text-xs font-medium text-[#C83731]"
        >
          Surveillance authentication failed. Please sign in again, then reload this page.
        </div>
      )}

      {dispatchQuery.isError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-[#C83731]/30 bg-[#C83731]/10 p-3.5 text-xs font-medium text-[#C83731]"
        >
          <span>
            {dispatchQuery.error.message === 'AUTHENTICATION'
              ? 'Your session cannot access active dispatches. Sign in again or verify your admin permissions.'
              : 'Active dispatches could not be loaded. The map remains available.'}
          </span>
          <Button
            variant="outline-danger"
            size="xs"
            onClick={() => void dispatchQuery.refetch()}
            leftIcon={<RefreshCw size={13} />}
          >
            Retry
          </Button>
        </div>
      )}

      {/* Spatial Charcoal Command Viewport */}
      <section className="ob-spatial-shell overflow-hidden rounded-[24px]">
        <MapControls
          filter={filter}
          onFilter={setFilter}
          radius={radiusVisible}
          onRadius={() => setRadiusVisible((value) => !value)}
          onRefresh={() => void dispatchQuery.refetch()}
        />

        <div className="relative flex h-[min(70vh,760px)] min-h-[460px]">
          <div className="min-w-0 flex-1 p-2 sm:p-3">
            {crew.length ? (
              <SpatialMap
                crew={crew}
                selectedCrewId={selectedCrewId}
                dispatch={dispatch}
                radiusVisible={radiusVisible}
                onSelect={selectCrew}
              />
            ) : (
              <MapEmpty
                connecting={connection === 'connecting' || connection === 'reconnecting'}
              />
            )}
          </div>
          {selectedCrew && (
            <CrewDetailsDrawer
              crew={selectedCrew}
              dispatch={dispatch}
              connection={connection}
              onClose={() => selectCrew(null)}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 bg-[#0B1211]/80 px-4 sm:px-5 py-3 text-[11px] text-[#A5B7AE]">
          <span className="font-bold uppercase tracking-wider text-white">Legend:</span>
          <span className="flex items-center gap-1.5 text-[#F3F7F4]">
            <i className="h-2.5 w-2.5 rounded-full bg-[#D5E24A] border border-white/40" />
            Driver
          </span>
          <span className="flex items-center gap-1.5 text-[#F3F7F4]">
            <i className="h-2.5 w-2.5 rounded-[3px] bg-[#E99A35] border border-white/40" />
            Mechanic
          </span>
          <span className="sm:ml-auto text-[#A5B7AE]">
            Straight line indicates pickup to destination, not a road route.
          </span>
        </div>
      </section>

      {dispatchQuery.data && dispatchQuery.data.total > 50 && (
        <div className="flex items-center justify-end gap-3 text-xs text-[#52645D]">
          <span>
            Page {dispatchQuery.data.page} of{' '}
            {Math.ceil(dispatchQuery.data.total / dispatchQuery.data.limit)}
          </span>
          <Button
            variant="secondary"
            size="xs"
            disabled={page <= 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          >
            Previous
          </Button>
          <Button
            variant="secondary"
            size="xs"
            disabled={page * dispatchQuery.data.limit >= dispatchQuery.data.total}
            onClick={() => setPage((value) => value + 1)}
          >
            Next
          </Button>
        </div>
      )}

      {dispatchQuery.isSuccess && dispatchQuery.data.total === 0 && (
        <p className="text-xs font-medium text-[#52645D]">
          There are currently no active dispatches. Crew markers still reflect surveillance telemetry only.
        </p>
      )}
    </div>
  );
}
