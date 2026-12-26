'use client';

import React, { useState, useEffect } from 'react';
import {
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RotateCcw,
  ReceiptText,
  AlertCircle,
} from 'lucide-react';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import {
  useCrewPayoutHistoryQuery,
  useReconcilePayoutMutation,
} from '@/hooks/useSettlements';
import type { CrewPayoutRecord, PayoutStatus } from '@/types/settlements';
import {
  Badge,
  Button,
  Drawer,
  EmptyState,
  ErrorState,
  Skeleton,
  type BadgeVariant,
} from '@/components/ui';

const STATUS_META: Record<
  PayoutStatus,
  { label: string; variant: BadgeVariant; icon: React.ComponentType<{ className?: string }> }
> = {
  PAID: { label: 'Paid', variant: 'emerald', icon: CheckCircle2 },
  PROCESSING: { label: 'Processing', variant: 'amber', icon: Clock },
  FAILED: { label: 'Failed', variant: 'rose', icon: AlertTriangle },
  REVERSED: { label: 'Reversed', variant: 'neutral', icon: RotateCcw },
};

function getAdminName(record: CrewPayoutRecord): string | null {
  const admin = record.paidByAdmin;
  if (!admin) return null;
  if (admin.name?.trim()) return admin.name.trim();
  const joined = [admin.firstName, admin.lastName].filter(Boolean).join(' ').trim();
  return joined || null;
}

interface CrewPayoutHistoryDrawerProps {
  isOpen: boolean;
  crewProfileId: string | null;
  crewName?: string | null;
  onClose: () => void;
}

export function CrewPayoutHistoryDrawer({
  isOpen,
  crewProfileId,
  crewName,
  onClose,
}: CrewPayoutHistoryDrawerProps) {
  const historyQuery = useCrewPayoutHistoryQuery(isOpen && crewProfileId ? crewProfileId : '');
  const reconcileMutation = useReconcilePayoutMutation();
  const [reconcilingId, setReconcilingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    setFeedback(null);
  }, [crewProfileId, isOpen]);

  const data = historyQuery.data;
  const payouts = data?.payouts ?? [];
  const displayName = data?.crewProfile?.fullName || crewName || 'Crew Partner';

  const handleReconcile = async (record: CrewPayoutRecord) => {
    setFeedback(null);
    setReconcilingId(record.id);
    try {
      const result = await reconcileMutation.mutateAsync(record.id);
      setFeedback({
        type: 'success',
        message: `Reconciled: ${result.status}${result.utr ? ` (UTR: ${result.utr})` : ''}`,
      });
      await historyQuery.refetch();
    } catch (error) {
      setFeedback({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to reconcile payout status with RazorpayX.',
      });
    } finally {
      setReconcilingId(null);
    }
  };

  return (
    <Drawer
      isOpen={Boolean(isOpen && crewProfileId)}
      onClose={onClose}
      kicker="Financial Audit"
      title="Payout History"
      subtitle={displayName}
      ariaLabel={`Payout history for ${displayName}`}
      headerActions={
        <Button
          variant="secondary"
          size="icon"
          onClick={() => historyQuery.refetch()}
          disabled={historyQuery.isFetching}
          title="Refresh payout history"
          aria-label="Refresh payout history"
        >
          <RefreshCw className={`h-4 w-4 ${historyQuery.isFetching ? 'animate-spin' : ''}`} />
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <div className="ob-clay-card rounded-2xl px-4 py-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#52645D] block">
            Total Paid
          </span>
          <span className="text-base font-bold text-[#1B744C] tabular-nums mt-0.5 block">
            {data ? formatCurrency(data.totalPaid) : '—'}
          </span>
        </div>
        <div className="ob-clay-card rounded-2xl px-4 py-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#52645D] block">
            Records
          </span>
          <span className="text-base font-bold text-[#101817] tabular-nums mt-0.5 block">
            {data ? data.total : '—'}
          </span>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium flex items-start gap-2 ${
            feedback.type === 'success'
              ? 'bg-[#1B744C]/12 border-[#1B744C]/30 text-[#1B744C]'
              : 'bg-[#C83731]/10 border-[#C83731]/30 text-[#C83731]'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {historyQuery.isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      ) : historyQuery.isError ? (
        <ErrorState
          title="Failed to Load Payout History"
          message={historyQuery.error.message || 'Unable to fetch payout audit records.'}
          onRetry={() => historyQuery.refetch()}
        />
      ) : payouts.length === 0 ? (
        <EmptyState
          icon={<ReceiptText className="h-5 w-5" />}
          title="No Payout Records Yet"
          description="Automated and manual payouts for this partner will appear here."
        />
      ) : (
        <div className="space-y-3">
          {payouts.map((record) => {
            const status: PayoutStatus = record.status ?? 'PAID';
            const meta = STATUS_META[status] ?? STATUS_META.PAID;
            const StatusIcon = meta.icon;
            const adminName = getAdminName(record);
            const bookingCodes = (record.earnings ?? [])
              .map((e) => e.bookingCode || e.booking?.bookingCode)
              .filter((code): code is string => Boolean(code));
            const isReconciling = reconcilingId === record.id;

            return (
              <div
                key={record.id}
                className="rounded-2xl border border-[#101817]/10 bg-white p-4 shadow-2xs space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={meta.variant} size="xs">
                      <StatusIcon className="h-3 w-3" />
                      {meta.label}
                    </Badge>
                    <Badge variant="neutral" size="xs">
                      {record.mode ?? 'MANUAL'}
                    </Badge>
                  </div>
                  <span className="text-sm font-bold text-[#101817] tabular-nums shrink-0">
                    {formatCurrency(Number(record.amount))}
                  </span>
                </div>

                <div className="text-[11px] text-[#52645D] space-y-1">
                  <div className="flex flex-wrap justify-between gap-1">
                    <span>{formatDateTime(record.paidAt || record.createdAt || '')}</span>
                    {adminName && <span>By {adminName}</span>}
                  </div>
                  {record.utr && (
                    <p className="font-mono text-[#101817]">
                      UTR: <span className="font-semibold">{record.utr}</span>
                    </p>
                  )}
                  {record.providerPayoutId && (
                    <p className="font-mono text-[10.5px] text-[#52645D]">
                      RazorpayX ID: {record.providerPayoutId}
                    </p>
                  )}
                  {record.referenceNote && (
                    <p className="text-[#394A43]">{record.referenceNote}</p>
                  )}
                  {record.failureReason && (
                    <p className="rounded-lg bg-[#C83731]/10 px-2.5 py-1.5 text-[10.5px] text-[#C83731]">
                      {record.failureReason}
                    </p>
                  )}
                  {bookingCodes.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {bookingCodes.slice(0, 6).map((code) => (
                        <span
                          key={code}
                          className="px-1.5 py-0.5 rounded bg-[#EAF2EF] font-mono text-[10px] text-[#101817]"
                        >
                          {code}
                        </span>
                      ))}
                      {bookingCodes.length > 6 && (
                        <span className="px-1.5 py-0.5 text-[10px] text-[#52645D]">
                          +{bookingCodes.length - 6} more
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {status === 'PROCESSING' && (
                  <div className="pt-2 border-t border-[#101817]/[0.08] flex items-center justify-between gap-2">
                    {record.providerPayoutId ? (
                      <>
                        <span className="text-[10.5px] font-medium text-[#93550B]">
                          Awaiting bank confirmation
                        </span>
                        <Button
                          variant="charcoal"
                          size="xs"
                          loading={isReconciling}
                          disabled={isReconciling || reconcileMutation.isPending}
                          onClick={() => handleReconcile(record)}
                          leftIcon={<RefreshCw className="h-3 w-3" />}
                        >
                          {isReconciling ? 'Checking…' : 'Reconcile'}
                        </Button>
                      </>
                    ) : (
                      <p className="text-[10.5px] text-[#93550B]">
                        No RazorpayX ID recorded — check RazorpayX dashboard using{' '}
                        <span className="font-mono font-semibold">{record.id}</span> before retrying.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Drawer>
  );
}
