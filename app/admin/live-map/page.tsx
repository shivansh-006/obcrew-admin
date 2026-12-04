'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  AlertTriangle,
  Car,
  Crosshair,
  Loader2,
  Navigation,
  Radio,
  RefreshCw,
  Users,
  WifiOff,
  Wrench,
} from 'lucide-react';
import { SurveillanceCrewMember } from '@/types/live-map';
import { microgrammaBold } from '@/lib/fonts';
import { formatDateTime } from '@/lib/utils';
import { useLiveMap } from '@/hooks/useLiveMap';
import { TelemetryFilterBar } from '@/components/live-map/TelemetryFilterBar';
import { CrewInspectorDrawer } from '@/components/live-map/CrewInspectorDrawer';

const TelemetryMapCanvas = dynamic(
  () => import('@/components/live-map/TelemetryMapCanvas'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[540px] lg:h-[600px] rounded-2xl bg-[#0B1528] border border-slate-800 flex flex-col items-center justify-center gap-3 text-slate-300">
        <Loader2 className="h-7 w-7 animate-spin text-[#00E5FF]" aria-hidden="true" />
        <p className="text-xs font-medium tracking-wide">
          Initializing Spatial Telemetry Radar…
        </p>
      </div>
    ),
  }
);

const CrewRosterRow = React.memo(function CrewRosterRow({
  crew,
  isSelected,
  onLocate,
}: {
  crew: SurveillanceCrewMember;
  isSelected: boolean;
  onLocate: (crewId: string) => void;
}) {
  return (
    <tr
      className={`transition-colors ${
        isSelected ? 'bg-[#074139]/5' : 'hover:bg-slate-50/80'
      }`}
    >
      <td className="px-4 py-3">
        <div className="font-semibold text-slate-900">
          {crew.fullName?.trim() || 'Unnamed Crew'}
        </div>
        <div className="text-[11px] font-mono text-slate-500">
          {crew.user?.phoneNumber || '—'}
        </div>
      </td>
      <td className="px-4 py-3">
        <span
          className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
            crew.serviceType === 'DRIVER'
              ? 'bg-cyan-50 text-cyan-900 border-cyan-200'
              : 'bg-amber-50 text-amber-900 border-amber-200'
          }`}
        >
          {crew.serviceType}
        </span>
      </td>
      <td className="px-4 py-3">
        <span
          className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
            crew.liveStatus === 'ON_TRIP'
              ? 'bg-blue-50 text-blue-800 border-blue-200'
              : crew.liveStatus === 'IDLE'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-slate-100 text-slate-700 border-slate-200'
          }`}
        >
          {crew.liveStatus}
        </span>
      </td>
      <td className="px-4 py-3 font-mono text-[11px] text-slate-700">
        {crew.location ? (
          <span>
            {crew.location.latitude.toFixed(5)},{' '}
            {crew.location.longitude.toFixed(5)}
          </span>
        ) : (
          <span className="font-sans text-slate-400">No live GPS</span>
        )}
      </td>
      <td className="px-4 py-3 font-mono text-[11px] text-slate-700">
        {crew.activeBookingCode ?? (
          <span className="font-sans text-slate-400">—</span>
        )}
      </td>
      <td className="px-4 py-3 text-right">
        <button
          type="button"
          onClick={() => onLocate(crew.id)}
          className="min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white hover:bg-[#074139] hover:text-white hover:border-[#074139] text-slate-700 text-[11px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#074139]"
        >
          <Crosshair className="h-3 w-3" aria-hidden="true" />
          <span>{crew.location ? 'Locate' : 'Inspect'}</span>
        </button>
      </td>
    </tr>
  );
});

export default function LiveMapPage() {
  const {
    crewList,
    filteredCrew,
    metrics,
    filters,
    setFilters,
    resetFilters,
    selectedCrewId,
    selectedCrewSummary,
    selectCrew,
    focusCrewOnMap,
    focusRequestNonce,
    surveillanceQuery,
    detailQuery,
    healthQuery,
    socketStatus,
    socketReason,
    lastWsEventAt,
    refreshAll,
  } = useLiveMap();

  const isRefreshing = surveillanceQuery.isFetching || healthQuery.isFetching;
  const isInitialLoad = surveillanceQuery.isLoading;
  const hasStats = !isInitialLoad && !surveillanceQuery.isError;

  const mapsState = (() => {
    if (healthQuery.isLoading && surveillanceQuery.isLoading) {
      return {
        label: 'Maps Service: Checking…',
        tone: 'bg-slate-100 border-slate-200 text-slate-700',
        dot: 'bg-slate-400',
      };
    }
    if (
      healthQuery.data?.status === 'ok' &&
      surveillanceQuery.data?.liveLocation !== 'unavailable'
    ) {
      return {
        label: 'Maps Service: Connected (Port 3002)',
        tone: 'bg-emerald-50 border-emerald-200 text-emerald-900',
        dot: 'bg-emerald-500',
      };
    }
    if (healthQuery.data?.mapsService === 'not_ready') {
      return {
        label: 'Maps Service: Redis Not Ready',
        tone: 'bg-amber-50 border-amber-200 text-amber-900',
        dot: 'bg-amber-500',
      };
    }
    return {
      label: 'Maps Service: Unreachable',
      tone: 'bg-red-50 border-red-200 text-red-900',
      dot: 'bg-red-500',
    };
  })();

  const socketBadge = (() => {
    if (socketStatus === 'connected') {
      return {
        label: 'WebSocket: Connected',
        tone: 'bg-cyan-50 border-cyan-200 text-cyan-950',
      };
    }
    if (socketStatus === 'reconnecting') {
      return {
        label: 'WebSocket: Reconnecting',
        tone: 'bg-amber-50 border-amber-200 text-amber-900',
      };
    }
    return {
      label: 'WebSocket: Disconnected / REST Polling',
      tone: 'bg-slate-100 border-slate-200 text-slate-700',
    };
  })();

  const statCards = [
    {
      label: 'Online Crew',
      value: hasStats ? String(metrics.onlineCount) : '—',
      subtext: hasStats
        ? `${metrics.gpsActiveCount} with live GPS`
        : 'Awaiting telemetry sync',
      icon: Users,
      iconBg: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    },
    {
      label: 'Drivers (Chauffeur)',
      value: hasStats ? String(metrics.driverCount) : '—',
      subtext: 'Cyan #00E5FF markers',
      icon: Car,
      iconBg: 'bg-cyan-50 text-cyan-800 border-cyan-200/70',
    },
    {
      label: 'RSA Mechanics',
      value: hasStats ? String(metrics.mechanicCount) : '—',
      subtext: 'Amber #F59E0B markers',
      icon: Wrench,
      iconBg: 'bg-amber-50 text-amber-800 border-amber-200/70',
    },
    {
      label: 'Active Trips',
      value: hasStats ? String(metrics.onTripCount) : '—',
      subtext: hasStats ? `${metrics.idleCount} idle ready` : 'Awaiting dispatch state',
      icon: Navigation,
      iconBg: 'bg-blue-50 text-blue-700 border-blue-200/70',
    },
  ];

  const isAuthFailure =
    surveillanceQuery.isError &&
    /unauthorized|forbidden|401|403|token|jwt/i.test(
      surveillanceQuery.error?.message ?? ''
    );

  return (
    <div className="space-y-5">
      {/* Header & Service State */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1
            className={`${microgrammaBold.className} text-xl md:text-2xl font-bold text-slate-900 tracking-wide`}
          >
            Spatial Telemetry Radar
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Live fleet surveillance sourced from{' '}
            <code className="font-mono text-[11px] bg-slate-100 px-1.5 py-0.5 rounded">
              GET /admin/crew/surveillance
            </code>{' '}
            via authenticated OBCREW core backend.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Maps Service Health Badge */}
          <div
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold ${mapsState.tone}`}
          >
            <span className={`h-2 w-2 rounded-full ${mapsState.dot}`} aria-hidden="true" />
            <span>{mapsState.label}</span>
          </div>

          {/* Real-Time /admin-radar WebSocket Status */}
          <div
            title={socketReason || 'Real-time Socket.IO stream (/admin-radar)'}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold ${socketBadge.tone}`}
          >
            {socketStatus === 'connected' ? (
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-500 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-600" />
              </span>
            ) : socketStatus === 'reconnecting' ? (
              <Radio className="h-3.5 w-3.5 animate-pulse text-amber-600" aria-hidden="true" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            )}
            <span>{socketBadge.label}</span>
          </div>

          <button
            type="button"
            onClick={() => void refreshAll()}
            aria-label="Refresh fleet telemetry"
            title="Refresh fleet telemetry"
            className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#074139]"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-[#074139]' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Real-Time Fleet KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl bg-white border border-slate-200/80 shadow-sm p-4 flex items-center justify-between gap-3"
            >
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
                  {card.label}
                </span>
                <span
                  className={`${microgrammaBold.className} text-2xl font-bold text-slate-900 mt-1 block`}
                >
                  {card.value}
                </span>
                <span className="text-[11px] text-slate-400 mt-0.5 block">
                  {card.subtext}
                </span>
              </div>
              <div
                className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${card.iconBg}`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
          );
        })}
      </div>

      {/* API Error Notice */}
      {surveillanceQuery.isError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-900"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-bold">
                Unable to load live surveillance roster from backend API
              </p>
              <p className="text-red-700 mt-0.5">
                {surveillanceQuery.error?.message ||
                  'Check backend availability on configured NEXT_PUBLIC_BACKEND_URL.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {isAuthFailure && (
              <Link
                href="/login"
                className="px-3 py-1.5 rounded-lg bg-[#074139] text-white font-semibold hover:bg-[#0a5e52] transition-colors"
              >
                Sign In
              </Link>
            )}
            <button
              type="button"
              onClick={() => void refreshAll()}
              className="px-3 py-1.5 rounded-lg bg-white border border-red-200 font-semibold text-red-800 hover:bg-red-100/60 transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Filter Toolbar */}
      <TelemetryFilterBar
        filters={filters}
        onChangeFilters={setFilters}
        onResetFilters={resetFilters}
        totalCount={crewList.length}
        filteredCount={filteredCrew.length}
      />

      {/* Interactive Radar + Inspector Drawer Workspace */}
      <div className="flex flex-col xl:flex-row gap-4 items-stretch">
        <div className="flex-1 min-w-0">
          <TelemetryMapCanvas
            crewList={filteredCrew}
            selectedCrewId={selectedCrewId}
            focusRequestNonce={focusRequestNonce}
            liveLocationAvailability={
              surveillanceQuery.data?.liveLocation ?? 'unavailable'
            }
            isLoading={isInitialLoad}
            onSelectCrew={selectCrew}
          />
        </div>

        <CrewInspectorDrawer
          crewId={selectedCrewId}
          summary={selectedCrewSummary}
          detail={detailQuery.data}
          isLoading={detailQuery.isFetching}
          isError={detailQuery.isError}
          errorMessage={detailQuery.error?.message}
          onClose={() => selectCrew(null)}
          onRefresh={() => void detailQuery.refetch()}
          onFocusOnMap={focusCrewOnMap}
        />
      </div>

      {/* Synchronized Crew Telemetry Roster */}
      <section className="rounded-xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className={`${microgrammaBold.className} text-sm font-bold text-slate-900`}>
              Active Surveillance Roster ({filteredCrew.length})
            </h2>
            <p className="text-[11px] text-slate-500">
              Select any crew member to open the telemetry inspector or pan the radar map.
            </p>
          </div>
          {(surveillanceQuery.dataUpdatedAt > 0 || lastWsEventAt || socketReason) && (
            <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1">
              {socketReason && <span>{socketReason}</span>}
              {lastWsEventAt && (
                <span>WS event: {formatDateTime(lastWsEventAt)}</span>
              )}
              {surveillanceQuery.dataUpdatedAt > 0 && (
                <span>
                  Last REST sync:{' '}
                  {formatDateTime(
                    new Date(surveillanceQuery.dataUpdatedAt).toISOString()
                  )}
                </span>
              )}
            </div>
          )}
        </div>

        {isInitialLoad ? (
          <div className="p-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-[#074139]" aria-hidden="true" />
            <span>Loading crew surveillance roster…</span>
          </div>
        ) : filteredCrew.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 space-y-2">
            <p className="font-semibold text-slate-700">
              No crew members match the active telemetry filters.
            </p>
            {crewList.length > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#074139] hover:bg-slate-50"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/70 text-[11px] uppercase tracking-wider text-slate-500">
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Crew Member
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Role
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Live Status
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Coordinates
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold">
                    Active Booking
                  </th>
                  <th scope="col" className="px-4 py-2.5 font-semibold text-right">
                    Inspect
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredCrew.map((crew) => (
                  <CrewRosterRow
                    key={crew.id}
                    crew={crew}
                    isSelected={selectedCrewId === crew.id}
                    onLocate={focusCrewOnMap}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
