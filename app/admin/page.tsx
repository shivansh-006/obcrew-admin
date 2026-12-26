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
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useIsFetching, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from 'recharts';
import { microgrammaBold } from '@/lib/fonts';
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
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  PageHeader,
  Skeleton,
  Surface,
  SurfaceHeader,
  SurfaceTitle,
} from '@/components/ui';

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

class SectionBoundary extends Component<
  { label: string; children: ReactNode },
  { failed: boolean }
> {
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

function formatCompactInr(val: number): string {
  if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(1)}k`;
  return `₹${val}`;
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
      href: '/admin/crew?tab=roster',
      value: driversQuery.data ?? 0,
      error: driversQuery.error,
      retry: () => driversQuery.refetch(),
      valueLoading: driversQuery.isPending,
      valueError: driversQuery.isError,
      change: liveSubtitle('DRIVER'),
      changeLoading: liveCrewQuery.isPending,
      icon: Users,
      color: 'text-[#1B744C]',
      bg: 'bg-[#1B744C]/14',
    },
    {
      label: 'Roadside Mechanics',
      href: '/admin/crew?tab=roster',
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
      color: 'text-[#93550B]',
      bg: 'bg-[#E99A35]/20',
    },
  ];

  const pendingTotal = pendingCrewQuery.data?.total;
  const billing = billingQuery.data;

  const billingCards = [
    {
      label: 'Cycle GMV',
      value: billing?.cycleGmv,
      allTime: billing?.totalGmv,
      icon: BarChart3,
      color: 'text-[#1B744C]',
      bg: 'bg-[#1B744C]/14',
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
      color: 'text-[#93550B]',
      bg: 'bg-[#E99A35]/20',
    },
    {
      label: 'Payouts Settled',
      value: billing?.cycleSettledPayouts,
      allTime: billing?.totalSettledPayouts,
      icon: CheckCircle2,
      color: 'text-[#1B744C]',
      bg: 'bg-[#1B744C]/14',
    },
  ];

  const billingChartData = [
    {
      metric: 'GMV',
      Cycle: billing?.cycleGmv ?? 0,
      AllTime: billing?.totalGmv ?? 0,
    },
    {
      metric: 'Commission',
      Cycle: billing?.cycleCommission ?? 0,
      AllTime: billing?.allTimePlatformCommission ?? 0,
    },
    {
      metric: 'Pending',
      Cycle: sumAmounts(billing?.cycleCrewPayoutsPending, billing?.cycleVendorRetainersPending),
      AllTime: sumAmounts(billing?.totalCrewPayoutsPending, billing?.totalVendorRetainersPending),
    },
    {
      metric: 'Settled',
      Cycle: billing?.cycleSettledPayouts ?? 0,
      AllTime: billing?.totalSettledPayouts ?? 0,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Mission Control · Operations Hub"
        title="Command"
        accentTitle="Overview"
        description="Real-time telemetry, workforce readiness, and financial settlement status across chauffeur and roadside networks."
        actions={
          <>
            <Button
              variant="dark-glass"
              size="sm"
              onClick={handleRefresh}
              loading={isRefreshing}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              {isRefreshing ? 'Refreshing…' : 'Refresh'}
            </Button>
            <Link
              href="/admin/live-map"
              className="ob-glass-btn-dark h-8 px-3 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5"
            >
              <span>Live Radar</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#D5E24A]" />
            </Link>
            <Link
              href="/admin/crew"
              className="ob-clay-btn-lime h-8 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{pendingTotal !== undefined ? `Verify Crew (${pendingTotal})` : 'Verify Crew'}</span>
            </Link>
          </>
        }
      />

      {/* Top Workforce & Incident Bento Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          const header = (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#394A43]">
                {s.label}
              </span>
              <div
                className={`ob-clay-icon h-9 w-9 rounded-xl ${s.bg} ${s.color} flex items-center justify-center shrink-0`}
              >
                <Icon className="h-4 w-4" />
              </div>
            </div>
          );

          if (s.valueError) {
            return (
              <div key={s.label} className="ob-glass-surface p-5 rounded-2xl">
                {header}
                <div className="mt-3">
                  <span className={`${microgrammaBold.className} text-2xl font-bold text-[#52645D]`}>
                    —
                  </span>
                  <p className="text-xs text-[#C83731] mt-1.5 font-medium">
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
              <Link href={s.href} className="ob-clay-card block p-5 rounded-2xl group">
                {header}
                <div className="mt-3">
                  {s.valueLoading ? (
                    <Skeleton className="h-8 w-16" />
                  ) : (
                    <span
                      className={`${microgrammaBold.className} text-[1.8rem] leading-none font-bold text-[#101817] tabular-nums`}
                    >
                      {s.value ?? 0}
                    </span>
                  )}
                  {s.changeLoading ? (
                    <Skeleton className="h-3.5 w-28 mt-2.5" />
                  ) : (
                    <p className="text-xs font-medium text-[#465851] mt-2 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 min-w-0">
                        <TrendingUp className="h-3.5 w-3.5 text-[#1B744C] shrink-0" />
                        <span className="truncate">{s.change}</span>
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#52645D] opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </p>
                  )}
                </div>
              </Link>
            </SectionBoundary>
          );
        })}
      </div>

      {/* Financial Overview Bento: Cycle KPIs + Real-Data Recharts Breakdown */}
      <SectionBoundary label="This month's billing">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2
              className={`${microgrammaBold.className} text-sm font-bold tracking-[0.02em] text-[#101817]`}
            >
              Financial &amp; Billing Pulse
            </h2>
            <Link
              href="/admin/settlements"
              className="text-xs font-semibold text-[#1B744C] hover:underline inline-flex items-center gap-1"
            >
              <span>Open Settlements</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {billingQuery.isError ? (
            <Surface variant="data" padding="sm">
              <ErrorState
                title="Billing summary unavailable"
                message={`${errorText(billingQuery.error)} billing summary.`}
                onRetry={() => billingQuery.refetch()}
              />
            </Surface>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {billingCards.map((b) => {
                  const Icon = b.icon;
                  return (
                    <Link
                      key={b.label}
                      href="/admin/settlements"
                      className="ob-clay-card flex flex-col justify-between p-5 rounded-2xl"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#394A43]">
                          {b.label}
                        </span>
                        <div
                          className={`ob-clay-icon h-9 w-9 rounded-xl ${b.bg} ${b.color} flex items-center justify-center shrink-0`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                      </div>
                      <div className="mt-3">
                        {billingQuery.isPending ? (
                          <>
                            <Skeleton className="h-7 w-28" />
                            <Skeleton className="h-3.5 w-32 mt-2" />
                          </>
                        ) : (
                          <>
                            <span
                              className={`${microgrammaBold.className} text-xl leading-none font-bold text-[#101817] tabular-nums`}
                            >
                              {formatCurrency(b.value ?? 0)}
                            </span>
                            <p className="text-xs font-medium text-[#52645D] mt-2 tabular-nums">
                              All-time: <span className="text-[#101817] font-semibold">{formatCurrency(b.allTime ?? 0)}</span>
                            </p>
                          </>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* GMV & Commission Visualization */}
              <Surface variant="data" className="xl:col-span-5 flex flex-col">
                <SurfaceHeader className="py-3.5">
                  <div>
                    <SurfaceTitle>GMV &amp; Payout Distribution</SurfaceTitle>
                    <p className="text-[11px] text-[#52645D] mt-0.5">
                      Current cycle vs. all-time cumulative volume
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[10.5px] font-semibold text-[#394A43]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#101817]" />
                      Cycle
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#D5E24A] border border-[#101817]/20" />
                      All-Time
                    </span>
                  </div>
                </SurfaceHeader>
                <div className="flex-1 p-4 min-h-[210px]">
                  {billingQuery.isPending ? (
                    <Skeleton className="h-full min-h-[175px] w-full" />
                  ) : (
                    <ResponsiveContainer width="100%" height={185}>
                      <BarChart
                        data={billingChartData}
                        margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                        barGap={4}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(16, 24, 23, 0.08)" vertical={false} />
                        <XAxis
                          dataKey="metric"
                          tick={{ fill: '#394A43', fontSize: 11, fontWeight: 600 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tickFormatter={formatCompactInr}
                          tick={{ fill: '#52645D', fontSize: 10 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <RechartsTooltip
                          formatter={(val: unknown) => formatCurrency(Number(val) || 0)}
                          contentStyle={{
                            backgroundColor: '#101817',
                            border: '1px solid rgba(255,255,255,0.14)',
                            borderRadius: '12px',
                            color: '#F3F7F4',
                            fontSize: '11px',
                          }}
                          itemStyle={{ color: '#F3F7F4' }}
                          labelStyle={{ color: '#D5E24A', fontWeight: 700, marginBottom: '2px' }}
                        />
                        <Bar dataKey="Cycle" fill="#101817" radius={[5, 5, 0, 0]} maxBarSize={24} />
                        <Bar dataKey="AllTime" fill="#D5E24A" radius={[5, 5, 0, 0]} maxBarSize={24} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </Surface>
            </div>
          )}
        </div>
      </SectionBoundary>

      {/* Bottom Operational Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SectionBoundary label="Pending Crew KYC Reviews">
          <Surface variant="data" className="h-full flex flex-col">
            <SurfaceHeader>
              <div className="flex items-center gap-2">
                <SurfaceTitle>Pending Crew KYC Reviews</SurfaceTitle>
                {pendingTotal !== undefined && pendingTotal > 0 && (
                  <Badge variant="amber" size="xs">
                    {pendingTotal} queued
                  </Badge>
                )}
              </div>
              <Link
                href="/admin/crew"
                className="text-xs font-semibold text-[#1B744C] hover:underline inline-flex items-center gap-1"
              >
                View all <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </SurfaceHeader>

            <div className="p-4 sm:p-5 flex-1">
              {pendingCrewQuery.isPending ? (
                <div className="space-y-3">
                  {[0, 1, 2].map((i) => (
                    <Skeleton key={i} className="h-[64px] w-full" />
                  ))}
                </div>
              ) : pendingCrewQuery.isError ? (
                <ErrorState
                  title="Pending reviews unavailable"
                  message={`${errorText(pendingCrewQuery.error)} pending reviews.`}
                  onRetry={() => pendingCrewQuery.refetch()}
                />
              ) : pendingCrewQuery.data.data.length === 0 ? (
                <EmptyState
                  icon={<ShieldCheck className="h-5 w-5 text-[#1B744C]" />}
                  title="KYC Queue Clear"
                  description="All caught up — no crew members are currently waiting for verification."
                  className="py-8"
                />
              ) : (
                <div className="space-y-3">
                  {pendingCrewQuery.data.data.map((crew) => {
                    const accepted = crew.documents.filter((d) => d.status === 'ACCEPTED').length;
                    const submitted = timeAgo(crew.submittedAt);
                    const initial = (crew.fullName || 'U').charAt(0).toUpperCase();
                    return (
                      <Link
                        key={crew.id}
                        href={`/admin/crew/${crew.id}`}
                        className="ob-clay-row flex items-center justify-between gap-3 p-3.5 rounded-2xl"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-9 w-9 rounded-xl bg-[#101817] text-[#D5E24A] flex items-center justify-center text-xs font-bold shrink-0">
                            {initial}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#101817] truncate">
                              {crew.fullName || 'Unnamed crew'}
                            </p>
                            <p className="text-[11px] font-medium text-[#52645D] mt-0.5 truncate">
                              {SERVICE_LABEL[crew.serviceType]} · {crew.user?.phoneNumber || '-'}
                              {submitted ? ` · ${submitted}` : ''}
                            </p>
                          </div>
                        </div>
                        <Badge variant="amber" size="xs" className="shrink-0 tabular-nums">
                          {accepted}/{crew.documents.length} Docs
                        </Badge>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </Surface>
        </SectionBoundary>

        <SectionBoundary label="Recent Settlements">
          <Surface variant="data" className="h-full flex flex-col">
            <SurfaceHeader>
              <SurfaceTitle>Recent Settlements</SurfaceTitle>
              <Link
                href="/admin/settlements"
                className="text-xs font-semibold text-[#1B744C] hover:underline inline-flex items-center gap-1"
              >
                Ledgers <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </SurfaceHeader>

            <div className="p-4 sm:p-5 flex-1">
              {ledgerQuery.isPending ? (
                <div className="space-y-3">
                  {[0, 1, 2].map((i) => (
                    <Skeleton key={i} className="h-[64px] w-full" />
                  ))}
                </div>
              ) : ledgerQuery.isError ? (
                <ErrorState
                  title="Recent settlements unavailable"
                  message={`${errorText(ledgerQuery.error)} recent settlements.`}
                  onRetry={() => ledgerQuery.refetch()}
                />
              ) : (ledgerQuery.data?.transactions ?? []).length === 0 ? (
                <EmptyState
                  icon={<Wallet className="h-5 w-5" />}
                  title="No Settlements Yet"
                  description="Completed booking revenue splits will appear here automatically."
                  className="py-8"
                />
              ) : (
                <div className="space-y-3">
                  {(ledgerQuery.data?.transactions ?? []).map((tx) => {
                    const triParty = tx.splitType === 'TRI_PARTY_70_15_15';
                    const isSettled = tx.status === 'SETTLED';
                    return (
                      <div key={tx.id} className="ob-clay-row p-3.5 rounded-2xl space-y-1.5">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-bold text-[#101817] truncate">
                            <span className="font-mono">{tx.bookingCode || tx.bookingId.slice(0, 8)}</span>{' '}
                            <span className="text-[#52645D] font-medium">
                              · {triParty ? '70/15/15 Tri-Party' : '85/15 Direct'}
                            </span>
                          </span>
                          <span
                            className={`${microgrammaBold.className} text-xs font-bold text-[#1B744C] tabular-nums shrink-0`}
                          >
                            {formatCurrency(tx.tripAmount)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] font-medium text-[#52645D] tabular-nums truncate">
                            Crew {formatCurrency(tx.crewShare)}
                            {triParty ? ` · Agency ${formatCurrency(tx.vendorShare ?? 0)}` : ''}
                            {` · Platform ${formatCurrency(tx.platformCommission)}`}
                          </p>
                          <Badge variant={isSettled ? 'emerald' : 'amber'} size="xs" className="shrink-0">
                            {tx.status}
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Surface>
        </SectionBoundary>
      </div>
    </div>
  );
}
