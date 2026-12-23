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
  ChevronLeft,
  ChevronRight,
  History,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import { formatCurrency, formatDateTime, exportToCSV } from '@/lib/utils';
import { KpiCard } from '@/components/ui/KpiCard';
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

type SettlementsTab = 'PENDING_PAYOUTS' | 'PAYOUT_RECORDS' | 'GLOBAL_LEDGER';

const PAYOUT_STATUS_BADGE: Record<
  PayoutStatus,
  { label: string; className: string; icon: React.ComponentType<{ className?: string }> }
> = {
  PAID: {
    label: 'Paid',
    className: 'bg-[#23865A]/12 text-[#1B744C] border-[#23865A]/30',
    icon: CheckCircle2,
  },
  PROCESSING: {
    label: 'Processing',
    className: 'bg-[#E99A35]/15 text-[#9A5B0E] border-[#E99A35]/35',
    icon: Clock,
  },
  FAILED: {
    label: 'Failed',
    className: 'bg-[#D94B45]/12 text-[#C83731] border-[#D94B45]/30',
    icon: AlertTriangle,
  },
  REVERSED: {
    label: 'Reversed',
    className: 'bg-[#78857F]/15 text-[#3A4B44] border-[#78857F]/35',
    icon: RotateCcw,
  },
};

function maskBankAccount(accountNumber: string | null | undefined): string {
  if (!accountNumber) return 'Not provided';
  const clean = accountNumber.trim();
  if (clean.length <= 4) return '••••';
  return `•••• •••• ${clean.slice(-4)}`;
}

export default function SettlementsPage() {
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<SettlementsTab>('PENDING_PAYOUTS');

  // Payout Confirmation Modal State
  const [selectedRecipient, setSelectedRecipient] = useState<PayoutRecipient | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Payout History Drawer State
  const [historyTarget, setHistoryTarget] = useState<{
    crewProfileId: string;
    crewName: string;
  } | null>(null);

  // Payout Records Tab Filter + Inline Reconcile State
  const [recordStatusFilter, setRecordStatusFilter] = useState<'' | PayoutStatus>('');
  const [reconcilingId, setReconcilingId] = useState<string | null>(null);
  const [reconcileFeedback, setReconcileFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Selected Billing Cycle (defaults to current month YYYY-MM)
  const [selectedCycle, setSelectedCycle] = useState<string>(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  });

  // Global Ledger Filters & Pagination State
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

  // Queries
  const pendingCrewPayoutsQuery = usePendingCrewPayoutsQuery();
  const billingSummaryQuery = useBillingSummaryQuery(selectedCycle, true);
  const payoutRecordsQuery = useAllPayoutRecordsQuery(
    recordStatusFilter || undefined,
    true
  );
  const globalLedgerQuery = useGlobalSettlementLedgerQuery(ledgerFilters, true);
  const reconcileMutation = useReconcilePayoutMutation();

  // Computed values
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

  return (
    <div className="space-y-6">
      {/* Page Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className={`${microgrammaBold.className} text-xl font-bold text-[#101817] tracking-wide`}>
            Payouts & Ledgers
          </h1>
          <p className="text-xs text-[#4C5E57] mt-1">
            Manage automated RazorpayX transfers, manual payouts, reconciliation, and booking split ledgers for drivers and mechanics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-white/85 backdrop-blur-sm border border-[#A3B197]/50 rounded-xl px-2.5 py-1.5 shadow-2xs text-xs">
            <Calendar className="h-3.5 w-3.5 text-[#4C5E57] shrink-0" />
            <label htmlFor="billing-cycle" className="text-[11px] font-semibold text-[#4C5E57]">
              Cycle:
            </label>
            <input
              id="billing-cycle"
              type="month"
              value={selectedCycle}
              onChange={(e) => setSelectedCycle(e.target.value)}
              className="bg-transparent text-xs text-[#101817] font-medium outline-none cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            title="Refresh financial data"
            className="p-2 bg-white/85 border border-[#A3B197]/50 rounded-xl text-[#101817] hover:bg-[#EAF2EF] transition-colors shadow-2xs disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            disabled={!hasExportableData}
            className="px-3.5 py-2 rounded-xl bg-white/85 border border-[#A3B197]/50 text-xs font-semibold text-[#101817] hover:bg-[#EAF2EF] flex items-center gap-1.5 transition-colors shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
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
              <strong>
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
          isLoading={pendingCrewPayoutsQuery.isLoading}
          subtitle={`${pendingCrews.length} partner(s) in queue`}
        />

        <KpiCard
          title="In-Transit Payouts"
          value={String(processingPayoutCount)}
          icon={Clock}
          isLoading={payoutRecordsQuery.isLoading}
          subtitle={
            processingPayoutCount > 0
              ? 'Awaiting RazorpayX confirmation'
              : 'All payouts reconciled'
          }
        />
      </div>

      {/* Tabs Selection Bar */}
      <div className="flex items-center justify-between border-b border-[#A3B197]/40 pb-2 overflow-x-auto">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('PENDING_PAYOUTS')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'PENDING_PAYOUTS'
                ? 'bg-[#101817] text-[#D5E24A] shadow-sm'
                : 'text-[#4C5E57] hover:text-[#101817] hover:bg-[#EAF2EF]'
            }`}
          >
            Pending Crew Payouts ({pendingCrews.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('PAYOUT_RECORDS')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all inline-flex items-center gap-1.5 ${
              activeTab === 'PAYOUT_RECORDS'
                ? 'bg-[#101817] text-[#D5E24A] shadow-sm'
                : 'text-[#4C5E57] hover:text-[#101817] hover:bg-[#EAF2EF]'
            }`}
          >
            <span>Payout Records ({totalPayoutRecords})</span>
            {processingPayoutCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#E99A35] text-white text-[10px] font-bold leading-none">
                {processingPayoutCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('GLOBAL_LEDGER')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'GLOBAL_LEDGER'
                ? 'bg-[#101817] text-[#D5E24A] shadow-sm'
                : 'text-[#4C5E57] hover:text-[#101817] hover:bg-[#EAF2EF]'
            }`}
          >
            Booking Split Ledgers ({totalLedgerRecords})
          </button>
        </div>
      </div>

      {/* Tab 1: Pending Crew Payouts Queue */}
      {activeTab === 'PENDING_PAYOUTS' && (
        <div className="ob-glass-surface rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-[#A3B197]/35 flex items-center justify-between">
            <div>
              <h3 className={`${microgrammaBold.className} text-xs font-bold text-[#101817]`}>
                Actionable Crew Disbursal Queue
              </h3>
              <p className="text-[11px] text-[#4C5E57] mt-0.5">
                Initiate an automated RazorpayX payout or record a manual bank/UPI transfer.
              </p>
            </div>
            <span className="text-[11px] font-semibold text-[#3A4B44] tabular-nums">
              Total: {formatCurrency(totalPendingCrewAmount)}
            </span>
          </div>

          {pendingCrewPayoutsQuery.isLoading ? (
            <div className="p-8 space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center justify-between p-4 border border-[#A3B197]/30 rounded-lg animate-pulse">
                  <div className="space-y-2">
                    <div className="h-4 w-40 bg-[#EAF2EF] rounded" />
                    <div className="h-3 w-60 bg-[#EAF2EF]/70 rounded" />
                  </div>
                  <div className="h-8 w-24 bg-[#EAF2EF] rounded" />
                </div>
              ))}
            </div>
          ) : pendingCrewPayoutsQuery.isError ? (
            <div className="p-12 text-center space-y-3">
              <div className="h-10 w-10 rounded-full bg-[#D94B45]/12 text-[#C83731] flex items-center justify-center mx-auto">
                <AlertCircle className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold text-[#101817]">Failed to Load Crew Payouts</p>
                <p className="text-[11px] text-[#4C5E57] max-w-sm mx-auto">
                  {pendingCrewPayoutsQuery.error.message || 'Unable to load crew payouts. Please try again.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => pendingCrewPayoutsQuery.refetch()}
                className="px-3 py-1.5 rounded-lg bg-[#EAF2EF] hover:bg-[#D0DDD4] text-xs font-semibold text-[#101817] transition-colors"
              >
                Retry
              </button>
            </div>
          ) : pendingCrews.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="h-10 w-10 rounded-full bg-[#23865A]/12 text-[#1B744C] flex items-center justify-center mx-auto border border-[#23865A]/30">
                <Wallet className="h-5 w-5" />
              </div>
              <div>
                <p className={`${microgrammaBold.className} text-xs font-bold text-[#101817]`}>
                  All Crew Earnings Settled
                </p>
                <p className="text-[11px] text-[#4C5E57] mt-1">
                  There are currently no unpaid earnings waiting in the queue.
                </p>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[#A3B197]/25">
              {pendingCrews.map((crew) => (
                <div
                  key={crew.crewProfileId}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#EAF2EF]/45 transition-colors"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#101817]">
                        {crew.fullName || 'Crew Partner'}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#EAF2EF] text-[#263431]">
                        {crew.pendingJobs ?? 0} job(s)
                      </span>
                    </div>

                    <div className="text-[11px] text-[#4C5E57] flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span>Phone: {crew.phoneNumber || 'N/A'}</span>
                      <span>Email: {crew.email || 'N/A'}</span>
                      <span className="font-mono text-[#101817]">
                        Bank A/C: {crew.bankAccountMasked || 'Not provided'}
                      </span>
                      {crew.bankDetailsComplete === false ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#D94B45]/12 text-[#C83731]">
                          Bank details missing
                        </span>
                      ) : crew.bankIfscCode ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#23865A]/12 text-[#1B744C] font-mono">
                          {crew.bankIfscCode}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 self-start sm:self-center">
                    <div className="text-right mr-1">
                      <span className="text-[10px] text-[#4C5E57] block font-medium uppercase">
                        Unpaid Net
                      </span>
                      <span className="text-sm font-bold text-[#1B744C] block tabular-nums">
                        {formatCurrency(crew.pendingAmount)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenHistory(crew.crewProfileId, crew.fullName)}
                      className="px-3 py-2 bg-white border border-[#A3B197]/50 hover:bg-[#EAF2EF] text-[#101817] text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors"
                    >
                      <History className="h-3.5 w-3.5" />
                      <span>History</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenCrewPayout(crew)}
                      className="px-3.5 py-2 ob-clay-btn-lime text-xs font-bold rounded-lg inline-flex items-center gap-1.5"
                    >
                      <span>Pay / Record</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Payout Records & Reconciliation */}
      {activeTab === 'PAYOUT_RECORDS' && (
        <div className="ob-glass-surface rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-[#A3B197]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className={`${microgrammaBold.className} text-xs font-bold text-[#101817]`}>
                Payout Records & Reconciliation
              </h3>
              <p className="text-[11px] text-[#4C5E57] mt-0.5">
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
                  className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold transition-colors border ${
                    recordStatusFilter === status
                      ? 'bg-[#101817] text-[#D5E24A] border-[#101817]'
                      : 'bg-white/80 text-[#3A4B44] border-[#A3B197]/45 hover:bg-[#EAF2EF]'
                  }`}
                >
                  {status || 'ALL'}
                </button>
              ))}
            </div>
          </div>

          {reconcileFeedback && (
            <div
              className={`mx-4 mt-3 rounded-xl border px-3.5 py-2.5 text-xs flex items-start gap-2 ${
                reconcileFeedback.type === 'success'
                  ? 'bg-[#23865A]/10 border-[#23865A]/30 text-[#1B744C]'
                  : 'bg-[#D94B45]/10 border-[#D94B45]/30 text-[#C83731]'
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
            <div className="p-8 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 bg-[#EAF2EF] animate-pulse rounded-lg" />
              ))}
            </div>
          ) : payoutRecordsQuery.isError ? (
            <div className="p-12 text-center space-y-3">
              <AlertCircle className="h-6 w-6 text-[#C83731] mx-auto" />
              <p className="text-xs font-bold text-[#101817]">Failed to Load Payout Records</p>
              <p className="text-[11px] text-[#4C5E57] max-w-sm mx-auto">
                {payoutRecordsQuery.error.message ||
                  'Unable to fetch payout records. Ensure backend is updated.'}
              </p>
              <button
                type="button"
                onClick={() => payoutRecordsQuery.refetch()}
                className="px-3 py-1.5 rounded-lg bg-[#EAF2EF] hover:bg-[#D0DDD4] text-xs font-semibold text-[#101817]"
              >
                Retry
              </button>
            </div>
          ) : payoutRecords.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <ReceiptText className="h-7 w-7 text-[#4C5E57] mx-auto" />
              <p className={`${microgrammaBold.className} text-xs font-bold text-[#101817]`}>
                No Payout Records Found
              </p>
              <p className="text-[11px] text-[#4C5E57]">
                {recordStatusFilter
                  ? `No payouts currently have status ${recordStatusFilter}.`
                  : 'Initiated automated and manual payouts will appear here.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#EAF2EF] text-[#3A4B44] font-semibold uppercase text-[10px] border-b border-[#A3B197]/35">
                  <tr>
                    <th className="py-2.5 px-3">Partner</th>
                    <th className="py-2.5 px-3">Status & Mode</th>
                    <th className="py-2.5 px-3">UTR / Provider Ref</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                    <th className="py-2.5 px-3 text-right">Date</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#A3B197]/25 text-[#263431]">
                  {payoutRecords.map((record) => {
                    const meta = PAYOUT_STATUS_BADGE[record.status] ?? PAYOUT_STATUS_BADGE.PAID;
                    const StatusIcon = meta.icon;
                    const isReconciling = reconcilingId === record.id;

                    return (
                      <tr key={record.id} className="hover:bg-[#EAF2EF]/45 transition-colors">
                        <td className="py-3 px-3">
                          <p className="font-semibold text-[#101817]">{record.crewName}</p>
                          <p className="text-[10.5px] font-mono text-[#4C5E57]">
                            {record.bankAccountMasked || 'Not linked'}
                            {record.bankIfscCode ? ` · ${record.bankIfscCode}` : ''}
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${meta.className}`}
                            >
                              <StatusIcon className="h-3 w-3" />
                              {meta.label}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-[#EAF2EF] text-[10px] font-semibold text-[#3A4B44]">
                              {record.mode}
                            </span>
                          </div>
                          {record.failureReason && (
                            <p className="text-[10px] text-[#C83731] mt-1 max-w-xs truncate" title={record.failureReason}>
                              {record.failureReason}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-3 font-mono text-[10.5px]">
                          {record.utr ? (
                            <p className="text-[#101817] font-semibold">{record.utr}</p>
                          ) : (
                            <p className="text-[#4C5E57]">—</p>
                          )}
                          {record.providerPayoutId && (
                            <p className="text-[#4C5E57] text-[10px]">{record.providerPayoutId}</p>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums">
                          <p className="font-bold text-[#101817]">{formatCurrency(record.amount)}</p>
                          <p className="text-[10px] text-[#4C5E57]">{record.jobsCount} job(s)</p>
                        </td>
                        <td className="py-3 px-3 text-right text-[11px] text-[#4C5E57] whitespace-nowrap">
                          {formatDateTime(record.paidAt || record.createdAt)}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {record.status === 'PROCESSING' && record.providerPayoutId && (
                              <button
                                type="button"
                                onClick={() => handleReconcileRecord(record)}
                                disabled={isReconciling || reconcileMutation.isPending}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#101817] hover:bg-[#1E2B29] text-[#D5E24A] text-[10.5px] font-bold disabled:opacity-50"
                              >
                                <RefreshCw className={`h-3 w-3 ${isReconciling ? 'animate-spin' : ''}`} />
                                <span>{isReconciling ? 'Checking' : 'Reconcile'}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleOpenHistory(record.crewProfileId, record.crewName)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#A3B197]/45 hover:bg-[#EAF2EF] text-[#101817] text-[10.5px] font-semibold"
                            >
                              <History className="h-3 w-3" />
                              <span>History</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Global Settled Ledgers Table */}
      {activeTab === 'GLOBAL_LEDGER' && (
        <div className="ob-glass-surface rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-[#A3B197]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className={`${microgrammaBold.className} text-xs font-bold text-[#101817]`}>
                Booking Split Ledgers
              </h3>
              <p className="text-[11px] text-[#4C5E57] mt-0.5">
                Per-booking revenue splits across completed driver and mechanic jobs. Click any partner to view payout history.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 bg-[#EAF2EF]/70 border border-[#A3B197]/50 rounded-lg px-2 py-1 text-xs">
                <span className="text-[10px] font-semibold text-[#4C5E57]">From:</span>
                <input
                  type="date"
                  value={ledgerStartDate}
                  onChange={(e) => {
                    setLedgerStartDate(e.target.value);
                    setLedgerPage(1);
                  }}
                  className="bg-transparent text-[11px] text-[#101817] outline-none cursor-pointer"
                />
              </div>

              <div className="flex items-center gap-1.5 bg-[#EAF2EF]/70 border border-[#A3B197]/50 rounded-lg px-2 py-1 text-xs">
                <span className="text-[10px] font-semibold text-[#4C5E57]">To:</span>
                <input
                  type="date"
                  value={ledgerEndDate}
                  onChange={(e) => {
                    setLedgerEndDate(e.target.value);
                    setLedgerPage(1);
                  }}
                  className="bg-transparent text-[11px] text-[#101817] outline-none cursor-pointer"
                />
              </div>

              <select
                value={ledgerStatus}
                onChange={(e) => {
                  setLedgerStatus(e.target.value as '' | 'SETTLED' | 'PENDING');
                  setLedgerPage(1);
                }}
                className="bg-[#EAF2EF]/70 border border-[#A3B197]/50 rounded-lg px-2.5 py-1 text-[11px] font-medium text-[#101817] outline-none cursor-pointer"
              >
                <option value="">All Statuses</option>
                <option value="SETTLED">SETTLED</option>
                <option value="PENDING">PENDING</option>
              </select>

              {(ledgerStartDate || ledgerEndDate || ledgerStatus) && (
                <button
                  type="button"
                  onClick={() => {
                    setLedgerStartDate('');
                    setLedgerEndDate('');
                    setLedgerStatus('');
                    setLedgerPage(1);
                  }}
                  className="text-[11px] text-[#4C5E57] hover:text-[#101817] underline px-1"
                >
                  Reset
                </button>
              )}

              <span className="text-[11px] text-[#4C5E57] font-mono ml-1">
                {totalLedgerRecords} record{totalLedgerRecords !== 1 ? 's' : ''}
              </span>
            </div>
          </div>

          {globalLedgerQuery.isLoading ? (
            <div className="p-8 space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-10 bg-[#EAF2EF] animate-pulse rounded-lg" />
              ))}
            </div>
          ) : globalLedgerQuery.isError ? (
            <div className="p-12 text-center space-y-3">
              <div className="h-10 w-10 rounded-full bg-[#D94B45]/12 text-[#C83731] flex items-center justify-center mx-auto">
                <AlertCircle className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold text-[#101817]">Failed to Load Ledgers</p>
                <p className="text-[11px] text-[#4C5E57] max-w-sm mx-auto">
                  {globalLedgerQuery.error.message || 'Unable to fetch global settlement ledger.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => globalLedgerQuery.refetch()}
                className="px-3 py-1.5 rounded-lg bg-[#EAF2EF] hover:bg-[#D0DDD4] text-xs font-semibold text-[#101817] transition-colors"
              >
                Retry
              </button>
            </div>
          ) : globalLedger.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="h-10 w-10 rounded-full bg-[#EAF2EF] text-[#101817] flex items-center justify-center mx-auto border border-[#A3B197]/50">
                <ReceiptText className="h-5 w-5" />
              </div>
              <div>
                <p className={`${microgrammaBold.className} text-xs font-bold text-[#101817]`}>
                  No Ledger Transactions Found
                </p>
                <p className="text-[11px] text-[#4C5E57] mt-1">
                  Completed bookings will record commission distributions in this ledger.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#EAF2EF] text-[#3A4B44] font-semibold uppercase text-[10px] border-b border-[#A3B197]/35">
                    <tr>
                      <th className="py-2.5 px-3">Booking Code</th>
                      <th className="py-2.5 px-3">Partner</th>
                      <th className="py-2.5 px-3">Split Model</th>
                      <th className="py-2.5 px-3 text-right">Gross Trip</th>
                      <th className="py-2.5 px-3 text-right">Crew Share</th>
                      <th className="py-2.5 px-3 text-right">Platform Fee</th>
                      <th className="py-2.5 px-3 text-center">Status</th>
                      <th className="py-2.5 px-3 text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#A3B197]/25 text-[#263431]">
                    {globalLedger.map((tx) => (
                      <tr key={tx.id} className="hover:bg-[#EAF2EF]/45 transition-colors">
                        <td className="py-2.5 px-3 font-mono font-semibold text-[#101817]">
                          {tx.bookingCode || tx.bookingId.slice(0, 8)}
                        </td>
                        <td className="py-2.5 px-3">
                          {tx.crewProfileId ? (
                            <button
                              type="button"
                              onClick={() => handleOpenHistory(tx.crewProfileId!, tx.crewName)}
                              className="inline-flex items-center gap-1 text-left font-medium text-[#101817] hover:text-[#1B744C] hover:underline"
                            >
                              <span>{tx.crewName || 'Crew Partner'}</span>
                              <History className="h-3 w-3 opacity-60" />
                            </button>
                          ) : (
                            <span>{tx.crewName || 'Crew Partner'}</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              tx.splitType === 'TRI_PARTY_70_15_15'
                                ? 'bg-[#D0DDD4]/70 text-[#101817] border border-[#A3B197]'
                                : 'bg-[#23865A]/12 text-[#1B744C] border border-[#23865A]/30'
                            }`}
                          >
                            {tx.splitType === 'TRI_PARTY_70_15_15' ? '70/15/15 Split' : '85/15 Direct'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-medium text-[#101817] tabular-nums">
                          {formatCurrency(tx.tripAmount)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-medium text-[#1B744C] tabular-nums">
                          {formatCurrency(tx.crewShare)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-medium text-[#263431] tabular-nums">
                          {formatCurrency(tx.platformCommission)}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              tx.status === 'SETTLED'
                                ? 'bg-[#23865A]/12 text-[#1B744C]'
                                : 'bg-[#E99A35]/15 text-[#9A5B0E]'
                            }`}
                          >
                            {tx.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right text-[#4C5E57] text-[11px] whitespace-nowrap">
                          {formatDateTime(tx.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="p-3 border-t border-[#A3B197]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#4C5E57]">
                <span>
                  Showing {totalLedgerRecords > 0 ? (ledgerPage - 1) * ledgerLimit + 1 : 0} to{' '}
                  {Math.min(ledgerPage * ledgerLimit, totalLedgerRecords)} of {totalLedgerRecords} transactions
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setLedgerPage((p) => Math.max(1, p - 1))}
                    disabled={ledgerPage <= 1}
                    className="p-1.5 rounded-lg border border-[#A3B197]/50 bg-white hover:bg-[#EAF2EF] text-[#101817] disabled:opacity-40 disabled:cursor-not-allowed"
                    title="Previous page"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <span className="font-medium text-[#101817]">
                    Page {ledgerPage} of {totalLedgerPages}
                  </span>

                  <button
                    type="button"
                    onClick={() => setLedgerPage((p) => Math.min(totalLedgerPages, p + 1))}
                    disabled={ledgerPage >= totalLedgerPages}
                    className="p-1.5 rounded-lg border border-[#A3B197]/50 bg-white hover:bg-[#EAF2EF] text-[#101817] disabled:opacity-40 disabled:cursor-not-allowed"
                    title="Next page"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Payout Confirmation Modal */}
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

      {/* Crew Payout History & Reconciliation Drawer */}
      <CrewPayoutHistoryDrawer
        isOpen={Boolean(historyTarget)}
        crewProfileId={historyTarget?.crewProfileId ?? null}
        crewName={historyTarget?.crewName}
        onClose={() => setHistoryTarget(null)}
      />
    </div>
  );
}
