'use client';

import { Component, type ReactNode } from 'react';
import {
  Users,
  MapPin,
  AlertTriangle,
  ArrowUpRight,
  TrendingUp,
  RefreshCw,
  BarChart3,
  Percent,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { useIsFetching, useQuery, useQueryClient } from '@tanstack/react-query';
import { microgrammaBold } from '@/lib/fonts';
import Link from 'next/link';
import {
  getCrewCount,
  getCrewSurveillance,
  getNewestPendingCrew,
  type CrewSurveillanceResponse,
  type ServiceType,
} from '@/lib/crew-api';
import { fetchIncidents } from '@/lib/api/incidents';
import { fetchBillingSummary, fetchGlobalSettlementLedger } from '@/lib/api/settlements';
import { formatCurrency } from '@/lib/utils';

const REFRESH_INTERVAL = 30_000;

interface DashboardBilling {
  cycleGmv?: number;
  totalGmv?: number;
  cycleCommission?: number;
  allTimePlatformCommission?: number;
  cycleCrewPayoutsPending?: number;
  cycleVendorRetainersPending?: number;
  totalCrewPayoutsPending?: number;
  totalVendorRetainersPending?: number;
  cycleSettledPayouts?: number;
  totalSettledPayouts?: number;
}

const sumAmounts = (...values: (number | undefined)[]) =>
  values.reduce<number>((acc, v) => acc + (v ?? 0), 0);

const SERVICE_LABEL: Record<ServiceType, string> = {
  DRIVER: 'Chauffeur Driver',
  MECHANIC: 'RSA Mechanic',
};

function timeAgo(iso: string | null): string | null {
  if (!iso) return null;
  const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function errorStatus(error: unknown): number | undefined {
  if (error && typeof error === 'object' && 'status' in error) {
    const status = Number((error as { status: unknown }).status);
    return Number.isNaN(status) ? undefined : status;
  }
  return undefined;
}

function errorText(error: unknown): string {
  const status = errorStatus(error);
  if (status === 403) return 'No access';
  if (status === 0) return 'Server unreachable';
  return "Couldn't load";
}

class SectionBoundary extends Component<{ label: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="ob-glass-surface p-5 rounded-2xl text-xs font-medium text-[#C83731]">
          {this.props.label} could not be displayed.
        </div>
      );
    }
    return this.props.children;
  }
}

function liveSummary(res: CrewSurveillanceResponse | undefined, serviceType: ServiceType) {
  const crew = (res?.data ?? []).filter((c) => c.serviceType === serviceType);
  const onTrip = crew.filter((c) => c.liveStatus === 'ON_TRIP').length;
  if (res?.liveLocation === 'available') {
    const live = crew.filter((c) => c.location !== null).length;
    return `${live} live GPS · ${onTrip} on trip`;
  }
  const onDuty = crew.filter((c) => c.isOnline).length;
  return `${onDuty} on duty · ${onTrip} on trip`;
}

export default function DashboardPage() {
  const queryClient = useQueryClient();
  const isRefreshing = useIsFetching({ queryKey: ['dashboard'] }) > 0;

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const pendingCrewQuery = useQuery({
    queryKey: ['dashboard', 'pending-crew'],
    refetchInterval: REFRESH_INTERVAL,
    queryFn: () => getNewestPendingCrew(3),
  });

  const driversQuery = useQuery({
    queryKey: ['dashboard', 'crew-count', 'DRIVER'],
    refetchInterval: REFRESH_INTERVAL,
    queryFn: () => getCrewCount('DRIVER'),
  });

  const mechanicsQuery = useQuery({
    queryKey: ['dashboard', 'crew-count', 'MECHANIC'],
    refetchInterval: REFRESH_INTERVAL,
    queryFn: () => getCrewCount('MECHANIC'),
  });

  const liveCrewQuery = useQuery({
    queryKey: ['dashboard', 'surveillance'],
    refetchInterval: REFRESH_INTERVAL,
    queryFn: getCrewSurveillance,
  });

  const openIncidentsQuery = useQuery({
    queryKey: ['dashboard', 'open-incidents'],
    refetchInterval: REFRESH_INTERVAL,
    queryFn: async () => {
      const res = await fetchIncidents({ status: 'OPEN', limit: 1 });
      return res?.total ?? 0;
    },
  });

  const ledgerQuery = useQuery({
    queryKey: ['dashboard', 'ledger'],
    refetchInterval: REFRESH_INTERVAL,
    queryFn: () => fetchGlobalSettlementLedger({ limit: 3 }),
  });

  const billingQuery = useQuery({
    queryKey: ['dashboard', 'billing'],
    refetchInterval: REFRESH_INTERVAL,
    queryFn: async () => (await fetchBillingSummary()) as unknown as DashboardBilling,
  });

  const liveSubtitle = (serviceType: ServiceType) =>
    liveCrewQuery.isError ? 'Live status unavailable' : liveSummary(liveCrewQuery.data, serviceType);

  const stats = [
    {
      label: 'Active Drivers',
      href: '/admin/crew',
      value: driversQuery.data ?? 0,
      error: driversQuery.error,
      retry: () => driversQuery.refetch(),
      valueLoading: driversQuery.isPending,
      valueError: driversQuery.isError,
      change: liveSubtitle('DRIVER'),
      changeLoading: liveCrewQuery.isPending,
      icon: Users,
      color: 'text-[#1B744C]',
      bg: 'bg-[#23865A]/15',
    },
    {
      label: 'Roadside Mechanics',
      href: '/admin/crew',
      value: mechanicsQuery.data ?? 0,
      error: mechanicsQuery.error,
      retry: () => mechanicsQuery.refetch(),
      valueLoading: mechanicsQuery.isPending,
      valueError: mechanicsQuery.isError,
      change: liveSubtitle('MECHANIC'),
      changeLoading: liveCrewQuery.isPending,
      icon: MapPin,
      color: 'text-[#101817]',
      bg: 'bg-[#EAF2EF]',
    },
    {
      label: 'Pending Incidents',
      href: '/admin/incidents',
      value: openIncidentsQuery.data,
      error: openIncidentsQuery.error,
      retry: () => openIncidentsQuery.refetch(),
      valueLoading: openIncidentsQuery.isPending,
      valueError: openIncidentsQuery.isError,
      change: 'Requires resolution',
      changeLoading: false,
      icon: AlertTriangle,
      color: 'text-[#9A5B0E]',
      bg: 'bg-[#E99A35]/20',
    },
  ];

  const pendingTotal = pendingCrewQuery.data?.total;
  const billing = billingQuery.data;
  const billingCards = [
    {
      label: 'GMV',
      value: billing?.cycleGmv,
      allTime: billing?.totalGmv,
      icon: BarChart3,
      color: 'text-[#1B744C]',
      bg: 'bg-[#23865A]/15',
    },
    {
      label: 'Platform Commission',
      value: billing?.cycleCommission,
      allTime: billing?.allTimePlatformCommission,
      icon: Percent,
      color: 'text-[#101817]',
      bg: 'bg-[#EAF2EF]',
    },
    {
      label: 'Payouts Pending',
      value: sumAmounts(billing?.cycleCrewPayoutsPending, billing?.cycleVendorRetainersPending),
      allTime: sumAmounts(billing?.totalCrewPayoutsPending, billing?.totalVendorRetainersPending),
      icon: Clock,
      color: 'text-[#9A5B0E]',
      bg: 'bg-[#E99A35]/20',
    },
    {
      label: 'Payouts Settled',
      value: billing?.cycleSettledPayouts,
      allTime: billing?.totalSettledPayouts,
      icon: CheckCircle2,
      color: 'text-[#1B744C]',
      bg: 'bg-[#23865A]/15',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="ob-hero-glass flex flex-col md:flex-row md:items-center justify-between gap-5 p-6 sm:p-7 rounded-[24px] text-white">
        <div>
          <h1 className={`${microgrammaBold.className} text-xl md:text-2xl font-bold tracking-[0.02em] text-white`}>
            Command <span className="text-[#D5E24A]">Overview</span>
          </h1>
          <p className="text-[0.8125rem] text-[#CFE0D7] mt-1.5 leading-relaxed">
            Real-time telemetry and dispatch status across chauffeur and roadside networks.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            title="Refresh metrics"
            className="ob-glass-btn-dark px-4 py-2 rounded-xl text-xs font-semibold text-white flex items-center gap-1.5 disabled:opacity-65 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Refreshing…' : 'Refresh'}</span>
          </button>
          <Link
            href="/admin/live-map"
            className="ob-glass-btn-dark px-4 py-2 rounded-xl text-xs font-semibold text-white flex items-center gap-1.5"
          >
            <span>Live Radar</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#D5E24A]" />
          </Link>
          <Link
            href="/admin/crew"
            className="ob-clay-btn-lime px-4 py-2 rounded-xl text-xs font-bold"
          >
            {pendingTotal !== undefined ? `Verify Crew (${pendingTotal})` : 'Verify Crew'}
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          const header = (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#3A4B44]">{s.label}</span>
              <div className={`ob-clay-icon h-9 w-9 rounded-xl ${s.bg} ${s.color} flex items-center justify-center shrink-0`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
          );

          if (s.valueError) {
            return (
              <div key={s.label} className="ob-glass-surface p-5 rounded-2xl">
                {header}
                <div className="mt-3">
                  <span className={`${microgrammaBold.className} text-2xl font-bold text-[#78857F]`}>—</span>
                  <p className="text-xs text-[#C83731] mt-1 font-medium">
                    {errorText(s.error)} ·{' '}
                    <button type="button" onClick={s.retry} className="font-semibold underline">
                      Retry
                    </button>
                  </p>
                </div>
              </div>
            );
          }

          return (
            <SectionBoundary key={s.label} label={s.label}>
              <Link href={s.href} className="ob-clay-card block p-5 rounded-2xl">
                {header}
                <div className="mt-3">
                  {s.valueLoading ? (
                    <div className="h-8 w-16 rounded-lg bg-[#D5E2DB] animate-pulse" />
                  ) : (
                    <span className={`${microgrammaBold.className} text-[1.75rem] leading-none font-bold text-[#101817] tabular-nums`}>
                      {s.value ?? 0}
                    </span>
                  )}
                  {s.changeLoading ? (
                    <div className="h-3.5 w-28 mt-2 rounded bg-[#D5E2DB] animate-pulse" />
                  ) : (
                    <p className="text-xs font-medium text-[#4C5E57] mt-2 flex items-center gap-1.5">
                      <TrendingUp className="h-3.5 w-3.5 text-[#1B744C] shrink-0" />
                      <span className="truncate">{s.change}</span>
                    </p>
                  )}
                </div>
              </Link>
            </SectionBoundary>
          );
        })}
      </div>

      <SectionBoundary label="This month's billing">
        <div className="space-y-3">
          <h2 className={`${microgrammaBold.className} text-sm font-bold tracking-[0.02em] text-[#101817]`}>
            This month&apos;s billing
          </h2>
          {billingQuery.isError ? (
            <div className="ob-glass-surface p-5 rounded-2xl text-xs font-medium text-[#C83731]">
              {errorText(billingQuery.error)} billing summary ·{' '}
              <button type="button" onClick={() => billingQuery.refetch()} className="font-semibold underline">
                Retry
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {billingCards.map((b) => {
                const Icon = b.icon;
                return (
                  <Link key={b.label} href="/admin/settlements" className="ob-clay-card block p-5 rounded-2xl">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#3A4B44]">{b.label}</span>
                      <div className={`ob-clay-icon h-9 w-9 rounded-xl ${b.bg} ${b.color} flex items-center justify-center shrink-0`}>
                        <Icon className="h-4 w-4" />
                      </div>
                    </div>
                    <div className="mt-3">
                      {billingQuery.isPending ? (
                        <>
                          <div className="h-8 w-24 rounded-lg bg-[#D5E2DB] animate-pulse" />
                          <div className="h-3.5 w-28 mt-2 rounded bg-[#D5E2DB] animate-pulse" />
                        </>
                      ) : (
                        <>
                          <span className={`${microgrammaBold.className} text-xl leading-none font-bold text-[#101817] tabular-nums`}>
                            {formatCurrency(b.value ?? 0)}
                          </span>
                          <p className="text-xs font-medium text-[#4C5E57] mt-2 tabular-nums">
                            All-time: {formatCurrency(b.allTime ?? 0)}
                          </p>
                        </>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </SectionBoundary>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionBoundary label="Pending Crew KYC Reviews">
          <div className="ob-glass-surface p-6 rounded-[22px] space-y-4 h-full">
            <h2 className={`${microgrammaBold.className} text-sm font-bold text-[#101817] flex items-center justify-between`}>
              <span>Pending Crew KYC Reviews</span>
              <Link href="/admin/crew" className="text-xs font-semibold text-[#1B744C] hover:underline font-sans">
                View all →
              </Link>
            </h2>
            {pendingCrewQuery.isPending ? (
              <div className="space-y-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-[62px] rounded-xl bg-white/60 animate-pulse" />
                ))}
              </div>
            ) : pendingCrewQuery.isError ? (
              <p className="py-6 text-center text-xs font-medium text-[#C83731]">
                {errorText(pendingCrewQuery.error)} pending reviews ·{' '}
                <button type="button" onClick={() => pendingCrewQuery.refetch()} className="font-semibold underline">
                  Retry
                </button>
              </p>
            ) : pendingCrewQuery.data.data.length === 0 ? (
              <div className="ob-clay-row rounded-xl py-8 px-4 text-center">
                <p className="text-xs font-medium text-[#3A4B44]">All caught up — no crew waiting for review.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingCrewQuery.data.data.map((crew) => {
                  const accepted = crew.documents.filter((d) => d.status === 'ACCEPTED').length;
                  const submitted = timeAgo(crew.submittedAt);
                  return (
                    <Link
                      key={crew.id}
                      href={`/admin/crew/${crew.id}`}
                      className="ob-clay-row flex items-center justify-between gap-3 p-3.5 rounded-xl"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#101817] truncate">
                          {crew.fullName || 'Unnamed crew'}
                        </p>
                        <p className="text-[11px] font-medium text-[#4C5E57] mt-0.5">
                          {SERVICE_LABEL[crew.serviceType]} · {crew.user?.phoneNumber || '-'}
                          {submitted ? ` · ${submitted}` : ''}
                        </p>
                      </div>
                      <span className="shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#E99A35]/18 text-[#9A5B0E] border border-[#E99A35]/35">
                        {accepted}/{crew.documents.length} Docs
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </SectionBoundary>

        <SectionBoundary label="Recent Settlements">
          <div className="ob-glass-surface p-6 rounded-[22px] space-y-4 h-full">
            <h2 className={`${microgrammaBold.className} text-sm font-bold text-[#101817] flex items-center justify-between`}>
              <span>Recent Settlements</span>
              <Link href="/admin/settlements" className="text-xs font-semibold text-[#1B744C] hover:underline font-sans">
                Ledgers →
              </Link>
            </h2>
            {ledgerQuery.isPending ? (
              <div className="space-y-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-[62px] rounded-xl bg-white/60 animate-pulse" />
                ))}
              </div>
            ) : ledgerQuery.isError ? (
              <p className="py-6 text-center text-xs font-medium text-[#C83731]">
                {errorText(ledgerQuery.error)} recent settlements ·{' '}
                <button type="button" onClick={() => ledgerQuery.refetch()} className="font-semibold underline">
                  Retry
                </button>
              </p>
            ) : (ledgerQuery.data?.transactions ?? []).length === 0 ? (
              <div className="ob-clay-row rounded-xl py-8 px-4 text-center">
                <p className="text-xs font-medium text-[#3A4B44]">No settlements yet.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {(ledgerQuery.data?.transactions ?? []).map((tx) => {
                  const triParty = tx.splitType === 'TRI_PARTY_70_15_15';
                  const isSettled = tx.status === 'SETTLED';
                  return (
                    <div key={tx.id} className="ob-clay-row p-3.5 rounded-xl space-y-1.5">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-bold text-[#101817] truncate">
                          {tx.bookingCode || tx.bookingId.slice(0, 8)} ·{' '}
                          <span className="text-[#3A4B44] font-semibold">
                            {triParty ? '70/15/15 Tri-Party' : '85/15 Direct'}
                          </span>
                        </span>
                        <span className={`${microgrammaBold.className} text-xs font-bold text-[#1B744C] tabular-nums shrink-0`}>
                          {formatCurrency(tx.tripAmount)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-medium text-[#4C5E57] tabular-nums truncate">
                          Crew {formatCurrency(tx.crewShare)}
                          {triParty ? ` · Agency ${formatCurrency(tx.vendorShare ?? 0)}` : ''}
                          {` · Platform ${formatCurrency(tx.platformCommission)}`}
                        </p>
                        <span
                          className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                            isSettled
                              ? 'bg-[#23865A]/15 text-[#1B744C]'
                              : 'bg-[#E99A35]/18 text-[#9A5B0E]'
                          }`}
                        >
                          {tx.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </SectionBoundary>
      </div>
    </div>
  );
}
