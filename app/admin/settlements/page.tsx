'use client';

import React, { useState, useMemo } from 'react';
import {
  Download,
  RefreshCw,
  AlertCircle,
  Wallet,
  Users,
  ReceiptText,
  Calendar,
  ArrowRight,
  History,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { formatCurrency, formatDateTime, exportToCSV } from '@/lib/utils';
import {
  usePendingCrewPayoutsQuery,
  useAllPayoutRecordsQuery,
  useReconcilePayoutMutation,
  useGlobalSettlementLedgerQuery,
  useBillingSummaryQuery,
} from '@/hooks/useSettlements';
import {
  PayoutConfirmationModal,
  PayoutRecipient,
} from '@/components/settlements/PayoutConfirmationModal';
import { CrewPayoutHistoryDrawer } from '@/components/settlements/CrewPayoutHistoryDrawer';
import {
  AdminPayoutRecordItem,
  PendingCrewPayout,
  LedgerTransaction,
  GlobalLedgerQueryFilters,
  PayoutStatus,
} from '@/types/settlements';
import { useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Input,
  KpiCard,
  PageHeader,
  Pagination,
  Select,
  Surface,
  SurfaceHeader,
  SurfaceTitle,
  TableSkeleton,
  Tabs,
  type BadgeVariant,
} from '@/components/ui';

type SettlementsTab = 'PENDING_PAYOUTS' | 'PAYOUT_RECORDS' | 'GLOBAL_LEDGER';

const PAYOUT_STATUS_META: Record<
  PayoutStatus,
  { label: string; variant: BadgeVariant; icon: React.ComponentType<{ className?: string }> }
> = {
  PAID: { label: 'Paid', variant: 'emerald', icon: CheckCircle2 },
  PROCESSING: { label: 'Processing', variant: 'amber', icon: Clock },
  FAILED: { label: 'Failed', variant: 'rose', icon: AlertTriangle },
  REVERSED: { label: 'Reversed', variant: 'neutral', icon: RotateCcw },
};

export default function SettlementsPage() {
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<SettlementsTab>('PENDING_PAYOUTS');
  const [selectedRecipient, setSelectedRecipient] = useState<PayoutRecipient | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [historyTarget, setHistoryTarget] = useState<{
    crewProfileId: string;
    crewName: string;
  } | null>(null);

  const [recordStatusFilter, setRecordStatusFilter] = useState<'' | PayoutStatus>('');
  const [reconcilingId, setReconcilingId] = useState<string | null>(null);
  const [reconcileFeedback, setReconcileFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [selectedCycle, setSelectedCycle] = useState<string>(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  });

  const [ledgerPage, setLedgerPage] = useState<number>(1);
  const [ledgerLimit] = useState<number>(20);
  const [ledgerStartDate, setLedgerStartDate] = useState<string>('');
  const [ledgerEndDate, setLedgerEndDate] = useState<string>('');
  const [ledgerStatus, setLedgerStatus] = useState<'' | 'SETTLED' | 'PENDING'>('');

  const ledgerFilters: GlobalLedgerQueryFilters = useMemo(
    () => ({
      page: ledgerPage,
      limit: ledgerLimit,
      ...(ledgerStartDate ? { startDate: ledgerStartDate } : {}),
      ...(ledgerEndDate ? { endDate: ledgerEndDate } : {}),
      ...(ledgerStatus ? { status: ledgerStatus } : {}),
    }),
    [ledgerPage, ledgerLimit, ledgerStartDate, ledgerEndDate, ledgerStatus]
  );

  const pendingCrewPayoutsQuery = usePendingCrewPayoutsQuery();
  const billingSummaryQuery = useBillingSummaryQuery(selectedCycle, true);
  const payoutRecordsQuery = useAllPayoutRecordsQuery(recordStatusFilter || undefined, true);
  const globalLedgerQuery = useGlobalSettlementLedgerQuery(ledgerFilters, true);
  const reconcileMutation = useReconcilePayoutMutation();

  const pendingCrews: PendingCrewPayout[] = pendingCrewPayoutsQuery.data?.crews ?? [];
  const payoutRecords: AdminPayoutRecordItem[] = payoutRecordsQuery.data?.records ?? [];
  const totalPayoutRecords = payoutRecordsQuery.data?.total ?? 0;
  const processingPayoutCount = payoutRecordsQuery.data?.processingCount ?? 0;
  const globalLedger: LedgerTransaction[] = globalLedgerQuery.data?.transactions ?? [];
  const totalLedgerRecords = globalLedgerQuery.data?.total ?? 0;
  const totalLedgerPages = globalLedgerQuery.data?.totalPages ?? 1;

  const totalPendingCrewAmount = useMemo(() => {
    return pendingCrews.reduce((acc, c) => acc + (c.pendingAmount || 0), 0);
  }, [pendingCrews]);

  const hasExportableData =
    (activeTab === 'PENDING_PAYOUTS' && pendingCrews.length > 0) ||
    (activeTab === 'PAYOUT_RECORDS' && payoutRecords.length > 0) ||
    (activeTab === 'GLOBAL_LEDGER' && globalLedger.length > 0);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ['settlements'] });
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const handleOpenHistory = (crewProfileId: string, crewName?: string | null) => {
    setHistoryTarget({
      crewProfileId,
      crewName: crewName || 'Crew Partner',
    });
  };

  const handleReconcileRecord = async (record: AdminPayoutRecordItem) => {
    setReconcileFeedback(null);
    setReconcilingId(record.id);
    try {
      const result = await reconcileMutation.mutateAsync(record.id);
      setReconcileFeedback({
        type: 'success',
        message: `${record.crewName}: reconciled as ${result.status}${result.utr ? ` (UTR: ${result.utr})` : ''}`,
      });
    } catch (error) {
      setReconcileFeedback({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Failed to reconcile payout status with RazorpayX.',
      });
    } finally {
      setReconcilingId(null);
    }
  };

  const handleExportCSV = () => {
    const todayStr = new Date().toISOString().slice(0, 10);
    if (activeTab === 'PENDING_PAYOUTS' && pendingCrews.length > 0) {
      const headers = [
        'Crew Profile ID',
        'Full Name',
        'Phone Number',
        'Email',
        'Bank Account (Masked)',
        'IFSC',
        'Pending Amount (INR)',
        'Pending Jobs Count',
      ];
      const rows = pendingCrews.map((c) => [
        c.crewProfileId,
        c.fullName || 'Unknown',
        c.phoneNumber || 'N/A',
        c.email || 'N/A',
        c.bankAccountMasked || 'Not provided',
        c.bankIfscCode || 'N/A',
        c.pendingAmount,
        c.pendingJobs ?? 0,
      ]);
      exportToCSV(`OBCrew_Pending_Payouts_${todayStr}.csv`, headers, rows);
    } else if (activeTab === 'PAYOUT_RECORDS' && payoutRecords.length > 0) {
      const headers = [
        'Payout Record ID',
        'Crew Name',
        'Status',
        'Mode',
        'Amount (INR)',
        'Jobs Count',
        'UTR',
        'RazorpayX Payout ID',
        'Reference Note',
        'Failure Reason',
        'Created At',
      ];
      const rows = payoutRecords.map((r) => [
        r.id,
        r.crewName,
        r.status,
        r.mode,
        r.amount,
        r.jobsCount,
        r.utr || '',
        r.providerPayoutId || '',
        r.referenceNote || '',
        r.failureReason || '',
        r.createdAt,
      ]);
      exportToCSV(`OBCrew_Payout_Records_${todayStr}.csv`, headers, rows);
    } else if (activeTab === 'GLOBAL_LEDGER' && globalLedger.length > 0) {
      const headers = [
        'Transaction ID',
        'Booking Code',
        'Crew Name',
        'Trip Amount (INR)',
        'Crew Share (INR)',
        'Vendor Share (INR)',
        'Platform Fee (INR)',
        'Split Type',
        'Status',
        'Created At',
      ];
      const rows = globalLedger.map((tx) => [
        tx.id,
        tx.bookingCode || tx.bookingId,
        tx.crewName || 'Crew Partner',
        tx.tripAmount,
        tx.crewShare,
        tx.vendorShare ?? 0,
        tx.platformCommission,
        tx.splitType,
        tx.status,
        tx.createdAt,
      ]);
      exportToCSV(`OBPlatform_Settlement_Ledger_${todayStr}.csv`, headers, rows);
    }
  };

  const handleOpenCrewPayout = (crew: PendingCrewPayout) => {
    setSelectedRecipient({
      type: 'CREW',
      id: crew.crewProfileId,
      name: crew.fullName || 'Crew Partner',
      bankAccountMasked: crew.bankAccountMasked || 'Not provided',
      bankAccountName: crew.bankAccountName ?? null,
      bankIfscCode: crew.bankIfscCode ?? null,
      bankDetailsComplete: Boolean(crew.bankDetailsComplete),
      pendingAmount: crew.pendingAmount,
      pendingJobsCount: crew.pendingJobs ?? 0,
    });
    setIsModalOpen(true);
  };

  const tabOptions = [
    {
      id: 'PENDING_PAYOUTS' as const,
      label: 'Pending Crew Payouts',
      count: pendingCrews.length,
    },
    {
      id: 'PAYOUT_RECORDS' as const,
      label: 'Payout Records',
      count: totalPayoutRecords,
      badge:
        processingPayoutCount > 0 ? (
          <span className="px-1.5 py-0.5 rounded-full bg-[#E99A35] text-white text-[10px] font-bold leading-none tabular-nums">
            {processingPayoutCount}
          </span>
        ) : undefined,
    },
    {
      id: 'GLOBAL_LEDGER' as const,
      label: 'Booking Split Ledgers',
      count: totalLedgerRecords,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Financials & Quality · Treasury"
        title="Payouts &"
        accentTitle="Ledgers"
        description="Manage automated RazorpayX transfers, manual bank/UPI disbursals, reconciliation, and booking split ledgers."
        actions={
          <>
            <div className="flex items-center gap-1.5 rounded-xl bg-white/12 border border-white/18 px-3 py-1.5 text-xs text-white focus-within:ring-2 focus-within:ring-[#D5E24A] focus-within:ring-offset-1 focus-within:ring-offset-[#0E1715]">
              <Calendar className="h-3.5 w-3.5 text-[#D5E24A] shrink-0" />
              <label htmlFor="billing-cycle" className="text-[11px] font-semibold text-[#CFE0D7]">
                Cycle:
              </label>
              <input
                id="billing-cycle"
                type="month"
                value={selectedCycle}
                onChange={(e) => setSelectedCycle(e.target.value)}
                className="bg-transparent text-xs text-white font-semibold focus:outline-none cursor-pointer [color-scheme:dark]"
              />
            </div>

            <Button
              variant="dark-glass"
              size="sm"
              onClick={handleRefresh}
              loading={isRefreshing}
              title="Refresh financial data"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Refresh
            </Button>

            <Button
              variant="lime"
              size="sm"
              onClick={handleExportCSV}
              disabled={!hasExportableData}
              leftIcon={<Download className="h-3.5 w-3.5" />}
            >
              Export CSV
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          title={`Platform Commission (${selectedCycle})`}
          value={
            billingSummaryQuery.data?.cycleCommission !== undefined
              ? formatCurrency(billingSummaryQuery.data.cycleCommission)
              : billingSummaryQuery.data?.totalPlatformCommission !== undefined
                ? formatCurrency(billingSummaryQuery.data.totalPlatformCommission)
                : '—'
          }
          icon={ReceiptText}
          isLoading={billingSummaryQuery.isLoading}
          subtitle={
            <span>
              All-Time:{' '}
              <strong className="text-[#101817]">
                {billingSummaryQuery.data?.allTimePlatformCommission !== undefined
                  ? formatCurrency(billingSummaryQuery.data.allTimePlatformCommission)
                  : '—'}
              </strong>
            </span>
          }
        />

        <KpiCard
          title="Pending Crew Disbursals"
          value={formatCurrency(totalPendingCrewAmount)}
          icon={Users}
          variant="emerald"
          isLoading={pendingCrewPayoutsQuery.isLoading}
          subtitle={`${pendingCrews.length} partner(s) in queue`}
        />

        <KpiCard
          title="In-Transit Payouts"
          value={String(processingPayoutCount)}
          icon={Clock}
          variant={processingPayoutCount > 0 ? 'amber' : 'default'}
          isLoading={payoutRecordsQuery.isLoading}
          subtitle={
            processingPayoutCount > 0
              ? 'Awaiting RazorpayX confirmation'
              : 'All payouts reconciled'
          }
        />
      </div>

      <div>
        <Tabs
          tabs={tabOptions}
          value={activeTab}
          onChange={setActiveTab}
          ariaLabel="Settlements views"
          idPrefix="settlements-tab"
        />
      </div>

      {/* Tab 1: Pending Crew Payouts Queue */}
      {activeTab === 'PENDING_PAYOUTS' && (
        <Surface variant="data" className="overflow-hidden">
          <SurfaceHeader>
            <div>
              <SurfaceTitle>Actionable Crew Disbursal Queue</SurfaceTitle>
              <p className="text-[11px] text-[#52645D] mt-0.5">
                Initiate an automated RazorpayX payout or record a manual bank/UPI transfer.
              </p>
            </div>
            <span className="text-xs font-bold text-[#101817] tabular-nums">
              Total: {formatCurrency(totalPendingCrewAmount)}
            </span>
          </SurfaceHeader>

          {pendingCrewPayoutsQuery.isLoading ? (
            <TableSkeleton rows={4} cols={4} />
          ) : pendingCrewPayoutsQuery.isError ? (
            <ErrorState
              title="Failed to Load Crew Payouts"
              message={
                pendingCrewPayoutsQuery.error.message ||
                'Unable to load crew payouts. Please try again.'
              }
              onRetry={() => pendingCrewPayoutsQuery.refetch()}
            />
          ) : pendingCrews.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-5 w-5 text-[#1B744C]" />}
              title="All Crew Earnings Settled"
              description="There are currently no unpaid earnings waiting in the queue."
            />
          ) : (
            <div className="divide-y divide-[#101817]/[0.07]">
              {pendingCrews.map((crew) => (
                <div
                  key={crew.crewProfileId}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#EAF2EF]/45 transition-colors"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#101817]">
                        {crew.fullName || 'Crew Partner'}
                      </span>
                      <Badge variant="neutral" size="xs" className="tabular-nums">
                        {crew.pendingJobs ?? 0} job(s)
                      </Badge>
                      {crew.bankDetailsComplete === false ? (
                        <Badge variant="rose" size="xs">
                          Bank details missing
                        </Badge>
                      ) : crew.bankIfscCode ? (
                        <Badge variant="emerald" size="xs" className="font-mono">
                          {crew.bankIfscCode}
                        </Badge>
                      ) : null}
                    </div>

                    <div className="text-[11px] text-[#52645D] flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span>Phone: {crew.phoneNumber || 'N/A'}</span>
                      <span>Email: {crew.email || 'N/A'}</span>
                      <span className="font-mono text-[#101817] font-medium">
                        Bank A/C: {crew.bankAccountMasked || 'Not provided'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-center shrink-0">
                    <div className="text-left lg:text-right mr-2">
                      <span className="text-[10px] text-[#52645D] block font-bold uppercase tracking-wider">
                        Unpaid Net
                      </span>
                      <span className="text-sm font-bold text-[#1B744C] block tabular-nums">
                        {formatCurrency(crew.pendingAmount)}
                      </span>
                    </div>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleOpenHistory(crew.crewProfileId, crew.fullName)}
                      leftIcon={<History className="h-3.5 w-3.5" />}
                    >
                      History
                    </Button>

                    <Button
                      variant="lime"
                      size="sm"
                      onClick={() => handleOpenCrewPayout(crew)}
                      rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                    >
                      Pay / Record
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Surface>
      )}

      {/* Tab 2: Payout Records & Reconciliation */}
      {activeTab === 'PAYOUT_RECORDS' && (
        <Surface variant="data" className="overflow-hidden">
          <SurfaceHeader>
            <div>
              <SurfaceTitle>Payout Records &amp; Reconciliation</SurfaceTitle>
              <p className="text-[11px] text-[#52645D] mt-0.5">
                Audit every automated and manual payout, including in-transit transfers awaiting RazorpayX confirmation.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['', 'PROCESSING', 'PAID', 'FAILED', 'REVERSED'] as const).map((status) => (
                <button
                  key={status || 'ALL'}
                  type="button"
                  onClick={() => {
                    setRecordStatusFilter(status);
                    setReconcileFeedback(null);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors border ${
                    recordStatusFilter === status
                      ? 'bg-[#101817] text-[#D5E24A] border-[#101817]'
                      : 'bg-white text-[#394A43] border-[#101817]/12 hover:bg-[#EAF2EF]'
                  }`}
                >
                  {status || 'ALL'}
                </button>
              ))}
            </div>
          </SurfaceHeader>

          {reconcileFeedback && (
            <div
              role="status"
              className={`mx-4 sm:mx-5 mt-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium flex items-start gap-2 ${
                reconcileFeedback.type === 'success'
                  ? 'bg-[#1B744C]/12 border-[#1B744C]/30 text-[#1B744C]'
                  : 'bg-[#C83731]/10 border-[#C83731]/30 text-[#C83731]'
              }`}
            >
              {reconcileFeedback.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              )}
              <span>{reconcileFeedback.message}</span>
            </div>
          )}

          {payoutRecordsQuery.isLoading ? (
            <TableSkeleton rows={4} cols={6} />
          ) : payoutRecordsQuery.isError ? (
            <ErrorState
              title="Failed to Load Payout Records"
              message={
                payoutRecordsQuery.error.message ||
                'Unable to fetch payout records. Ensure backend is updated.'
              }
              onRetry={() => payoutRecordsQuery.refetch()}
            />
          ) : payoutRecords.length === 0 ? (
            <EmptyState
              icon={<ReceiptText className="h-5 w-5" />}
              title="No Payout Records Found"
              description={
                recordStatusFilter
                  ? `No payouts currently have status ${recordStatusFilter}.`
                  : 'Initiated automated and manual payouts will appear here.'
              }
            />
          ) : (
            <>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#F2F6F3] text-[#394A43] font-bold uppercase text-[10.5px] tracking-[0.07em] border-b border-[#101817]/[0.08]">
                    <tr>
                      <th className="py-3 px-4">Partner</th>
                      <th className="py-3 px-4">Status &amp; Mode</th>
                      <th className="py-3 px-4">UTR / Provider Ref</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4 text-right">Date</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#101817]/[0.06] text-[#101817]">
                    {payoutRecords.map((record) => {
                      const meta = PAYOUT_STATUS_META[record.status] ?? PAYOUT_STATUS_META.PAID;
                      const StatusIcon = meta.icon;
                      const isReconciling = reconcilingId === record.id;

                      return (
                        <tr key={record.id} className="hover:bg-[#EAF2EF]/50 transition-colors">
                          <td className="py-3.5 px-4">
                            <p className="font-bold text-[#101817]">{record.crewName}</p>
                            <p className="text-[11px] font-mono text-[#52645D]">
                              {record.bankAccountMasked || 'Not linked'}
                              {record.bankIfscCode ? ` · ${record.bankIfscCode}` : ''}
                            </p>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge variant={meta.variant} size="xs">
                                <StatusIcon className="h-3 w-3" />
                                {meta.label}
                              </Badge>
                              <Badge variant="neutral" size="xs">
                                {record.mode}
                              </Badge>
                            </div>
                            {record.failureReason && (
                              <p
                                className="text-[10.5px] text-[#C83731] mt-1 max-w-xs truncate"
                                title={record.failureReason}
                              >
                                {record.failureReason}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[11px]">
                            <p className="text-[#101817] font-semibold">{record.utr || '—'}</p>
                            {record.providerPayoutId && (
                              <p className="text-[#52645D] text-[10px]">{record.providerPayoutId}</p>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right tabular-nums">
                            <p className="font-bold text-[#101817]">{formatCurrency(record.amount)}</p>
                            <p className="text-[10.5px] text-[#52645D]">{record.jobsCount} job(s)</p>
                          </td>
                          <td className="py-3.5 px-4 text-right text-[11px] text-[#52645D] whitespace-nowrap tabular-nums">
                            {formatDateTime(record.paidAt || record.createdAt)}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {record.status === 'PROCESSING' && record.providerPayoutId && (
                                <Button
                                  variant="charcoal"
                                  size="xs"
                                  loading={isReconciling}
                                  disabled={isReconciling || reconcileMutation.isPending}
                                  onClick={() => handleReconcileRecord(record)}
                                  leftIcon={<RefreshCw className="h-3 w-3" />}
                                >
                                  {isReconciling ? 'Checking' : 'Reconcile'}
                                </Button>
                              )}
                              <Button
                                variant="secondary"
                                size="xs"
                                onClick={() => handleOpenHistory(record.crewProfileId, record.crewName)}
                                leftIcon={<History className="h-3 w-3" />}
                              >
                                History
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Payout Cards */}
              <div className="md:hidden divide-y divide-[#101817]/[0.07]">
                {payoutRecords.map((record) => {
                  const meta = PAYOUT_STATUS_META[record.status] ?? PAYOUT_STATUS_META.PAID;
                  const isReconciling = reconcilingId === record.id;
                  return (
                    <div key={record.id} className="p-4 space-y-2.5 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-[#101817]">{record.crewName}</p>
                          <p className="text-[11px] font-mono text-[#52645D]">
                            {record.utr || record.bankAccountMasked || '—'}
                          </p>
                        </div>
                        <span className="font-bold text-[#101817] tabular-nums">
                          {formatCurrency(record.amount)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Badge variant={meta.variant} size="xs">
                            {meta.label}
                          </Badge>
                          <Badge variant="neutral" size="xs">
                            {record.mode}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {record.status === 'PROCESSING' && record.providerPayoutId && (
                            <Button
                              variant="charcoal"
                              size="xs"
                              loading={isReconciling}
                              onClick={() => handleReconcileRecord(record)}
                            >
                              Reconcile
                            </Button>
                          )}
                          <Button
                            variant="secondary"
                            size="xs"
                            onClick={() => handleOpenHistory(record.crewProfileId, record.crewName)}
                          >
                            History
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </Surface>
      )}

      {/* Tab 3: Global Settled Ledgers Table */}
      {activeTab === 'GLOBAL_LEDGER' && (
        <Surface variant="data" className="overflow-hidden">
          <SurfaceHeader>
            <div>
              <SurfaceTitle>Booking Split Ledgers</SurfaceTitle>
              <p className="text-[11px] text-[#52645D] mt-0.5">
                Per-booking revenue splits across completed driver and mechanic jobs. Click any partner to view payout history.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 ob-input rounded-xl px-2.5 py-1.5 text-xs focus-within:ring-2 focus-within:ring-[#101817]">
                <label htmlFor="ledger-start-date" className="text-[10px] font-bold uppercase text-[#465851]">From:</label>
                <input
                  id="ledger-start-date"
                  type="date"
                  value={ledgerStartDate}
                  onChange={(e) => {
                    setLedgerStartDate(e.target.value);
                    setLedgerPage(1);
                  }}
                  className="bg-transparent text-[11px] text-[#101817] focus:outline-none cursor-pointer"
                />
              </div>

              <div className="flex items-center gap-1.5 ob-input rounded-xl px-2.5 py-1.5 text-xs focus-within:ring-2 focus-within:ring-[#101817]">
                <label htmlFor="ledger-end-date" className="text-[10px] font-bold uppercase text-[#465851]">To:</label>
                <input
                  id="ledger-end-date"
                  type="date"
                  value={ledgerEndDate}
                  onChange={(e) => {
                    setLedgerEndDate(e.target.value);
                    setLedgerPage(1);
                  }}
                  className="bg-transparent text-[11px] text-[#101817] focus:outline-none cursor-pointer"
                />
              </div>

              <div className="w-36">
                <Select
                  value={ledgerStatus}
                  onChange={(e) => {
                    setLedgerStatus(e.target.value as '' | 'SETTLED' | 'PENDING');
                    setLedgerPage(1);
                  }}
                >
                  <option value="">All Statuses</option>
                  <option value="SETTLED">SETTLED</option>
                  <option value="PENDING">PENDING</option>
                </Select>
              </div>

              {(ledgerStartDate || ledgerEndDate || ledgerStatus) && (
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => {
                    setLedgerStartDate('');
                    setLedgerEndDate('');
                    setLedgerStatus('');
                    setLedgerPage(1);
                  }}
                >
                  Reset
                </Button>
              )}

              <Badge variant="neutral" size="xs" className="font-mono tabular-nums">
                {totalLedgerRecords} record{totalLedgerRecords !== 1 ? 's' : ''}
              </Badge>
            </div>
          </SurfaceHeader>

          {globalLedgerQuery.isLoading ? (
            <TableSkeleton rows={5} cols={7} />
          ) : globalLedgerQuery.isError ? (
            <ErrorState
              title="Failed to Load Ledgers"
              message={
                globalLedgerQuery.error.message || 'Unable to fetch global settlement ledger.'
              }
              onRetry={() => globalLedgerQuery.refetch()}
            />
          ) : globalLedger.length === 0 ? (
            <EmptyState
              icon={<ReceiptText className="h-5 w-5" />}
              title="No Ledger Transactions Found"
              description="Completed bookings will record commission distributions in this ledger."
            />
          ) : (
            <>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#F2F6F3] text-[#394A43] font-bold uppercase text-[10.5px] tracking-[0.07em] border-b border-[#101817]/[0.08]">
                    <tr>
                      <th className="py-3 px-4">Booking Code</th>
                      <th className="py-3 px-4">Partner</th>
                      <th className="py-3 px-4">Split Model</th>
                      <th className="py-3 px-4 text-right">Gross Trip</th>
                      <th className="py-3 px-4 text-right">Crew Share</th>
                      <th className="py-3 px-4 text-right">Platform Fee</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#101817]/[0.06] text-[#101817]">
                    {globalLedger.map((tx) => (
                      <tr key={tx.id} className="hover:bg-[#EAF2EF]/50 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-[#101817]">
                          {tx.bookingCode || tx.bookingId.slice(0, 8)}
                        </td>
                        <td className="py-3 px-4">
                          {tx.crewProfileId ? (
                            <button
                              type="button"
                              onClick={() => handleOpenHistory(tx.crewProfileId!, tx.crewName)}
                              className="inline-flex items-center gap-1 text-left font-semibold text-[#101817] hover:text-[#1B744C] hover:underline"
                            >
                              <span>{tx.crewName || 'Crew Partner'}</span>
                              <History className="h-3 w-3 opacity-60" />
                            </button>
                          ) : (
                            <span className="font-medium">{tx.crewName || 'Crew Partner'}</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <Badge
                            variant={tx.splitType === 'TRI_PARTY_70_15_15' ? 'neutral' : 'emerald'}
                            size="xs"
                          >
                            {tx.splitType === 'TRI_PARTY_70_15_15' ? '70/15/15 Split' : '85/15 Direct'}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-[#101817] tabular-nums">
                          {formatCurrency(tx.tripAmount)}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-[#1B744C] tabular-nums">
                          {formatCurrency(tx.crewShare)}
                        </td>
                        <td className="py-3 px-4 text-right font-medium text-[#394A43] tabular-nums">
                          {formatCurrency(tx.platformCommission)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <Badge
                            variant={tx.status === 'SETTLED' ? 'emerald' : 'amber'}
                            size="xs"
                          >
                            {tx.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right text-[#52645D] text-[11px] whitespace-nowrap tabular-nums">
                          {formatDateTime(tx.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Ledger Cards */}
              <div className="md:hidden divide-y divide-[#101817]/[0.07]">
                {globalLedger.map((tx) => (
                  <div key={tx.id} className="p-4 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono font-bold text-[#101817]">
                          {tx.bookingCode || tx.bookingId.slice(0, 8)}
                        </p>
                        <p className="text-[#394A43] font-medium mt-0.5">
                          {tx.crewName || 'Crew Partner'}
                        </p>
                      </div>
                      <Badge variant={tx.status === 'SETTLED' ? 'emerald' : 'amber'} size="xs">
                        {tx.status}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-[11px] tabular-nums">
                      <span className="text-[#52645D]">
                        Gross {formatCurrency(tx.tripAmount)} · Crew{' '}
                        <strong className="text-[#1B744C]">{formatCurrency(tx.crewShare)}</strong>
                      </span>
                      <span className="text-[#52645D]">{formatDateTime(tx.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>

              <Pagination
                page={ledgerPage}
                totalPages={totalLedgerPages}
                totalItems={totalLedgerRecords}
                itemLabel="transactions"
                onPageChange={setLedgerPage}
              />
            </>
          )}
        </Surface>
      )}

      {isModalOpen && selectedRecipient && (
        <PayoutConfirmationModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedRecipient(null);
          }}
          recipient={selectedRecipient}
        />
      )}

      <CrewPayoutHistoryDrawer
        isOpen={Boolean(historyTarget)}
        crewProfileId={historyTarget?.crewProfileId ?? null}
        crewName={historyTarget?.crewName}
        onClose={() => setHistoryTarget(null)}
      />
    </div>
  );
}
