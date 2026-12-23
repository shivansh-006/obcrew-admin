'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RotateCcw,
  ReceiptText,
  AlertCircle,
} from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import {
  useCrewPayoutHistoryQuery,
  useReconcilePayoutMutation,
} from '@/hooks/useSettlements';
import type { CrewPayoutRecord, PayoutStatus } from '@/types/settlements';

const STATUS_META: Record<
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

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !crewProfileId) return null;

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
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Payout history for ${displayName}`}
    >
      <div
        className="absolute inset-0 bg-[#101817]/45 backdrop-blur-xs"
        onClick={onClose}
      />

      <aside className="relative z-10 flex h-full w-full max-w-lg flex-col bg-[#F4F8F5] border-l border-white/60 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#A3B197]/35 bg-white/75 backdrop-blur-md px-5 py-4">
          <div className="min-w-0">
            <h2 className={`${microgrammaBold.className} text-sm font-bold text-[#101817] truncate`}>
              Payout History
            </h2>
            <p className="text-xs text-[#4C5E57] mt-0.5 truncate">{displayName}</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => historyQuery.refetch()}
              disabled={historyQuery.isFetching}
              title="Refresh payout history"
              aria-label="Refresh payout history"
              className="p-2 rounded-xl border border-[#A3B197]/40 bg-white text-[#263431] hover:bg-[#EAF2EF] disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${historyQuery.isFetching ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close payout history drawer"
              className="p-2 rounded-xl border border-[#A3B197]/40 bg-white text-[#263431] hover:bg-[#EAF2EF]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 gap-3 px-5 py-3.5 border-b border-[#A3B197]/25 bg-white/50">
          <div className="rounded-xl border border-white/70 bg-white/80 px-3.5 py-2.5 shadow-2xs">
            <span className="text-[10px] font-semibold uppercase text-[#4C5E57] block">
              Total Paid
            </span>
            <span className="text-sm font-bold text-[#1B744C] tabular-nums">
              {data ? formatCurrency(data.totalPaid) : '—'}
            </span>
          </div>
          <div className="rounded-xl border border-white/70 bg-white/80 px-3.5 py-2.5 shadow-2xs">
            <span className="text-[10px] font-semibold uppercase text-[#4C5E57] block">
              Records
            </span>
            <span className="text-sm font-bold text-[#101817] tabular-nums">
              {data ? data.total : '—'}
            </span>
          </div>
        </div>

        {/* Inline Reconcile Feedback */}
        {feedback && (
          <div
            className={`mx-5 mt-3 rounded-xl border px-3.5 py-2.5 text-xs flex items-start gap-2 ${
              feedback.type === 'success'
                ? 'bg-[#23865A]/10 border-[#23865A]/30 text-[#1B744C]'
                : 'bg-[#D94B45]/10 border-[#D94B45]/30 text-[#C83731]'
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {historyQuery.isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-28 rounded-2xl bg-white/70 border border-[#A3B197]/30 animate-pulse"
                />
              ))}
            </div>
          ) : historyQuery.isError ? (
            <div className="rounded-2xl border border-[#D94B45]/30 bg-white p-6 text-center space-y-2">
              <AlertCircle className="h-6 w-6 text-[#C83731] mx-auto" />
              <p className="text-xs font-bold text-[#101817]">Failed to Load Payout History</p>
              <p className="text-[11px] text-[#4C5E57]">
                {historyQuery.error.message || 'Unable to fetch payout audit records.'}
              </p>
              <button
                type="button"
                onClick={() => historyQuery.refetch()}
                className="mt-2 px-3 py-1.5 rounded-lg bg-[#EAF2EF] hover:bg-[#D0DDD4] text-xs font-semibold text-[#101817]"
              >
                Retry
              </button>
            </div>
          ) : payouts.length === 0 ? (
            <div className="rounded-2xl border border-[#A3B197]/35 bg-white/80 p-10 text-center space-y-2">
              <ReceiptText className="h-7 w-7 text-[#4C5E57] mx-auto" />
              <p className={`${microgrammaBold.className} text-xs font-bold text-[#101817]`}>
                No Payout Records Yet
              </p>
              <p className="text-[11px] text-[#4C5E57]">
                Automated and manual payouts for this partner will appear here.
              </p>
            </div>
          ) : (
            payouts.map((record) => {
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
                  className="rounded-2xl border border-white/70 bg-white/85 backdrop-blur-sm p-4 shadow-xs space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${meta.className}`}
                      >
                        <StatusIcon className="h-3 w-3" />
                        {meta.label}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#EAF2EF] text-[#3A4B44] text-[10px] font-semibold">
                        {record.mode ?? 'MANUAL'}
                      </span>
                    </div>
                    <span className="text-sm font-bold text-[#101817] tabular-nums shrink-0">
                      {formatCurrency(Number(record.amount))}
                    </span>
                  </div>

                  <div className="text-[11px] text-[#4C5E57] space-y-1">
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
                      <p className="font-mono text-[10px] text-[#4C5E57]">
                        RazorpayX ID: {record.providerPayoutId}
                      </p>
                    )}
                    {record.referenceNote && (
                      <p className="text-[#3A4B44]">{record.referenceNote}</p>
                    )}
                    {record.failureReason && (
                      <p className="rounded-lg bg-[#D94B45]/10 px-2.5 py-1.5 text-[10.5px] text-[#C83731]">
                        {record.failureReason}
                      </p>
                    )}
                    {bookingCodes.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {bookingCodes.slice(0, 6).map((code) => (
                          <span
                            key={code}
                            className="px-1.5 py-0.5 rounded bg-[#EAF2EF] font-mono text-[10px] text-[#263431]"
                          >
                            {code}
                          </span>
                        ))}
                        {bookingCodes.length > 6 && (
                          <span className="px-1.5 py-0.5 text-[10px] text-[#4C5E57]">
                            +{bookingCodes.length - 6} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {status === 'PROCESSING' && (
                    <div className="pt-2 border-t border-[#A3B197]/25 flex items-center justify-between gap-2">
                      {record.providerPayoutId ? (
                        <>
                          <span className="text-[10.5px] text-[#9A5B0E]">
                            Awaiting bank confirmation
                          </span>
                          <button
                            type="button"
                            onClick={() => handleReconcile(record)}
                            disabled={isReconciling || reconcileMutation.isPending}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#101817] hover:bg-[#1E2B29] text-[#D5E24A] text-[11px] font-bold disabled:opacity-50"
                          >
                            <RefreshCw className={`h-3 w-3 ${isReconciling ? 'animate-spin' : ''}`} />
                            <span>{isReconciling ? 'Checking…' : 'Reconcile'}</span>
                          </button>
                        </>
                      ) : (
                        <p className="text-[10.5px] text-[#9A5B0E]">
                          No RazorpayX ID recorded — check RazorpayX dashboard using{' '}
                          <span className="font-mono font-semibold">{record.id}</span> before retrying.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
