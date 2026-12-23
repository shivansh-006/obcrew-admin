'use client';

import React, { useState } from 'react';
import {
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Building2,
  UserCheck,
  Lock,
  Zap,
} from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import { formatCurrency } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import {
  useAutoCrewPayoutMutation,
  useMarkCrewPaidMutation,
  usePayoutConfigQuery,
  useSettleVendorPayoutMutation,
} from '@/hooks/useSettlements';

export interface PayoutRecipient {
  type: 'CREW' | 'VENDOR';
  id: string;
  name: string;
  bankAccountMasked?: string | null;
  bankAccountName?: string | null;
  bankIfscCode?: string | null;
  bankDetailsComplete?: boolean;
  pendingAmount: number;
  pendingJobsCount?: number;
  earningIds?: string[];
}

interface PayoutConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  recipient: PayoutRecipient | null;
}

function getDefaultPeriodDates() {
  const now = new Date();
  const start = new Date(now);
  start.setDate(1);
  const toDateInputString = (d: Date) => d.toISOString().split('T')[0];
  return {
    startStr: toDateInputString(start),
    endStr: toDateInputString(now),
  };
}

export function PayoutConfirmationModal({
  isOpen,
  onClose,
  recipient,
}: PayoutConfirmationModalProps) {
  const user = useAuthStore((state) => state.user);
  const payoutConfigQuery = usePayoutConfigQuery();

  const defaultDates = getDefaultPeriodDates();
  const [payoutMethod, setPayoutMethod] = useState<'AUTO' | 'MANUAL'>('AUTO');
  const [transferMode, setTransferMode] = useState<'IMPS' | 'NEFT' | 'RTGS'>('IMPS');
  const [referenceNote, setReferenceNote] = useState('');
  const [periodStart, setPeriodStart] = useState(defaultDates.startStr);
  const [periodEnd, setPeriodEnd] = useState(defaultDates.endStr);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successResult, setSuccessResult] = useState<{
    payoutRecordId: string;
    amountPaid: number;
    statusLabel: string;
    reference?: string | null;
  } | null>(null);

  const autoPayoutMutation = useAutoCrewPayoutMutation();
  const markCrewPaidMutation = useMarkCrewPaidMutation();
  const settleVendorPayoutMutation = useSettleVendorPayoutMutation();

  if (!isOpen || !recipient) return null;

  const isCrew = recipient.type === 'CREW';
  const autoEnabled = Boolean(payoutConfigQuery.data?.autoEnabled);
  const minPayoutAmount = payoutConfigQuery.data?.minPayoutAmount ?? 100;
  const effectiveMethod: 'AUTO' | 'MANUAL' = isCrew && payoutMethod === 'AUTO' ? 'AUTO' : 'MANUAL';

  const isAuthorizedForCrew =
    user?.role === 'ADMIN_OBCREW' ||
    user?.role === 'SUPER_ADMIN_OBCREW' ||
    user?.role === 'SUPER_ADMIN';

  const isAuthorizedForVendor =
    user?.role === 'ADMIN_OBPARK' ||
    user?.role === 'SUPER_ADMIN_OBPARK' ||
    user?.role === 'ADMIN_OBCREW' ||
    user?.role === 'SUPER_ADMIN_OBCREW' ||
    user?.role === 'SUPER_ADMIN';

  const isCurrentActionAuthorized = isCrew ? isAuthorizedForCrew : isAuthorizedForVendor;
  const isPending =
    autoPayoutMutation.isPending ||
    markCrewPaidMutation.isPending ||
    settleVendorPayoutMutation.isPending;

  const bankReady = Boolean(recipient.bankDetailsComplete);
  const belowMinAmount = recipient.pendingAmount < minPayoutAmount;
  const canSubmitAuto =
    effectiveMethod === 'AUTO' &&
    isCurrentActionAuthorized &&
    autoEnabled &&
    bankReady &&
    !belowMinAmount;
  const canSubmitManual =
    effectiveMethod === 'MANUAL' &&
    isCurrentActionAuthorized &&
    referenceNote.trim().length > 0;

  const handleClose = () => {
    if (isPending) return;
    setReferenceNote('');
    setPeriodStart(defaultDates.startStr);
    setPeriodEnd(defaultDates.endStr);
    setErrorMessage(null);
    setSuccessResult(null);
    onClose();
  };

  const handleConfirmPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!isCurrentActionAuthorized) {
      setErrorMessage('Your account role is not authorized to perform this payout action.');
      return;
    }

    const startIso = new Date(`${periodStart}T00:00:00.000Z`).toISOString();
    const endIso = new Date(`${periodEnd}T23:59:59.999Z`).toISOString();

    if (isCrew && new Date(endIso).getTime() < new Date(startIso).getTime()) {
      setErrorMessage('Period End cannot be earlier than Period Start.');
      return;
    }

    try {
      if (isCrew && effectiveMethod === 'AUTO') {
        const res = await autoPayoutMutation.mutateAsync({
          crewProfileId: recipient.id,
          payload: {
            mode: transferMode,
            earningIds: recipient.earningIds,
            periodStart: startIso,
            periodEnd: endIso,
            referenceNote: referenceNote.trim() || undefined,
          },
        });
        setSuccessResult({
          payoutRecordId: res.payout.id,
          amountPaid: res.payout.amountPaid,
          statusLabel: res.payout.status === 'PAID' ? 'Transferred & Paid' : 'Processing via RazorpayX',
          reference: res.payout.utr || res.payout.providerPayoutId,
        });
      } else if (isCrew) {
        if (!referenceNote.trim()) {
          setErrorMessage('Bank transaction reference or UTR number is required for audit reconciliation.');
          return;
        }
        const res = await markCrewPaidMutation.mutateAsync({
          crewProfileId: recipient.id,
          payload: {
            referenceNote: referenceNote.trim(),
            earningIds: recipient.earningIds,
            periodStart: startIso,
            periodEnd: endIso,
          },
        });
        setSuccessResult({
          payoutRecordId: res.payout?.id || 'settled-record',
          amountPaid: res.payout?.amountPaid ?? recipient.pendingAmount,
          statusLabel: 'Recorded as Paid',
          reference: referenceNote.trim(),
        });
      } else {
        if (!referenceNote.trim()) {
          setErrorMessage('Bank transaction reference or UTR number is required for audit reconciliation.');
          return;
        }
        const res = await settleVendorPayoutMutation.mutateAsync({
          vendorProfileId: recipient.id,
          payload: {
            referenceNote: referenceNote.trim(),
            earningIds: recipient.earningIds,
          },
        });
        setSuccessResult({
          payoutRecordId: res.payoutId || 'vendor-settled-record',
          amountPaid: res.amountSettled ?? recipient.pendingAmount,
          statusLabel: 'Recorded as Paid',
          reference: referenceNote.trim(),
        });
      }
    } catch (err: any) {
      setErrorMessage(
        err?.message || 'Failed to process payout. Please try again.'
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#101817]/60 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div className="relative w-full max-w-lg ob-glass-surface rounded-[24px] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/60 bg-white/55">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[#101817] text-[#D5E24A] flex items-center justify-center shadow-xs">
              {isCrew ? <UserCheck className="h-4 w-4" /> : <Building2 className="h-4 w-4" />}
            </div>
            <div>
              <h3 className={`${microgrammaBold.className} text-sm font-bold text-[#101817] tracking-wide`}>
                {effectiveMethod === 'AUTO' ? 'Send Automated Payout' : 'Record External Disbursal'}
              </h3>
              <p className="text-[11px] font-medium text-[#4C5E57]">
                {isCrew ? 'Crew Payout Settlement' : 'Vendor Settlement Record'}
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            disabled={isPending}
            aria-label="Close payout dialog"
            className="p-1.5 rounded-xl text-[#4C5E57] hover:text-[#101817] hover:bg-white/80 transition-colors disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {successResult ? (
            <div className="space-y-4 py-2 text-center animate-in fade-in duration-200">
              <div className="h-12 w-12 rounded-full bg-[#23865A]/15 text-[#1B744C] flex items-center justify-center mx-auto border border-[#23865A]/30">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h4 className={`${microgrammaBold.className} text-base font-bold text-[#101817]`}>
                  {successResult.statusLabel}
                </h4>
                <p className="text-xs font-medium text-[#4C5E57] max-w-xs mx-auto">
                  The payout record has been saved to the audit ledger.
                </p>
              </div>

              <div className="ob-clay-row rounded-xl p-4 text-left space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#4C5E57]">Payee:</span>
                  <span className="font-semibold text-[#101817]">{recipient.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4C5E57]">Amount:</span>
                  <span className="font-bold text-[#1B744C]">
                    {formatCurrency(successResult.amountPaid)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#4C5E57]">Record ID:</span>
                  <span className="font-mono text-[10px] text-[#101817] truncate max-w-[210px]">
                    {successResult.payoutRecordId}
                  </span>
                </div>
                {successResult.reference && (
                  <div className="flex justify-between gap-2">
                    <span className="text-[#4C5E57]">Reference / UTR:</span>
                    <span className="font-mono text-[#101817] truncate max-w-[210px]">
                      {successResult.reference}
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="ob-clay-btn-lime w-full py-2.5 rounded-xl text-xs font-bold"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleConfirmPayout} className="space-y-4">
              {isCrew && (
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white/60 border border-white/80">
                  <button
                    type="button"
                    onClick={() => setPayoutMethod('AUTO')}
                    className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      payoutMethod === 'AUTO'
                        ? 'bg-[#101817] text-[#D5E24A] shadow-sm'
                        : 'text-[#3A4B44] hover:bg-white/80'
                    }`}
                  >
                    <Zap className="h-3.5 w-3.5" />
                    RazorpayX Auto
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayoutMethod('MANUAL')}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                      payoutMethod === 'MANUAL'
                        ? 'bg-[#101817] text-[#D5E24A] shadow-sm'
                        : 'text-[#3A4B44] hover:bg-white/80'
                    }`}
                  >
                    Manual Record
                  </button>
                </div>
              )}

              {effectiveMethod === 'MANUAL' ? (
                <div className="p-3 rounded-xl bg-white/65 border border-white/85 text-[#101817] text-xs">
                  <p className="font-bold">Manual Payout Record Audit</p>
                  <p className="text-[11px] font-medium text-[#4C5E57] mt-0.5 leading-relaxed">
                    This action records an externally completed transaction (Bank NEFT/RTGS or UPI). It does <strong>not</strong> initiate an automatic banking disbursement or money transfer.
                  </p>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-white/65 border border-white/85 text-[#101817] text-xs">
                  <p className="font-bold">RazorpayX Direct Bank Transfer</p>
                  <p className="text-[11px] font-medium text-[#4C5E57] mt-0.5 leading-relaxed">
                    Earnings are locked in <strong>PROCESSING</strong> and automatically marked <strong>PAID</strong> once RazorpayX confirms the bank transfer via webhook.
                  </p>
                </div>
              )}

              <div className="ob-clay-row p-4 rounded-xl space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-[#4C5E57] uppercase tracking-wider block">
                      Payee Information
                    </span>
                    <p className="text-sm font-bold text-[#101817] mt-0.5 truncate">{recipient.name}</p>
                    <p className="text-xs font-medium text-[#3A4B44]">
                      A/C: {recipient.bankAccountMasked || 'Not provided'}
                      {recipient.bankIfscCode ? ` · ${recipient.bankIfscCode}` : ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] font-bold text-[#4C5E57] uppercase tracking-wider block">
                      Net Payable
                    </span>
                    <span className="text-lg font-bold text-[#1B744C] tabular-nums block mt-0.5">
                      {formatCurrency(recipient.pendingAmount)}
                    </span>
                    {recipient.pendingJobsCount !== undefined && (
                      <span className="text-[11px] font-medium text-[#4C5E57]">
                        {recipient.pendingJobsCount} pending job(s)
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {!isCurrentActionAuthorized && (
                <div className="p-3 rounded-xl bg-[#E99A35]/15 border border-[#E99A35]/40 text-[#9A5B0E] text-xs flex items-start gap-2">
                  <Lock className="h-4 w-4 shrink-0 mt-0.5" />
                  <p>Your account role is not authorized to settle payouts.</p>
                </div>
              )}

              {effectiveMethod === 'AUTO' && !autoEnabled && (
                <div className="p-3 rounded-xl bg-[#E99A35]/15 border border-[#E99A35]/40 text-[#9A5B0E] text-xs flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <p>
                    RazorpayX automated payouts are not configured yet on the backend. Add <code>PAYOUT_AUTO_ENABLED=true</code> and your <code>RAZORPAYX_*</code> keys, or switch to <strong>Manual Record</strong>.
                  </p>
                </div>
              )}

              {effectiveMethod === 'AUTO' && autoEnabled && !bankReady && (
                <div className="p-3 rounded-xl bg-[#D94B45]/12 border border-[#D94B45]/35 text-[#A92F29] text-xs flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <p>Account holder name, bank account number, and IFSC code are required before sending an automated payout.</p>
                </div>
              )}

              {effectiveMethod === 'AUTO' && autoEnabled && bankReady && belowMinAmount && (
                <div className="p-3 rounded-xl bg-[#E99A35]/15 border border-[#E99A35]/40 text-[#9A5B0E] text-xs flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <p>Minimum automated payout amount is {formatCurrency(minPayoutAmount)}.</p>
                </div>
              )}

              {effectiveMethod === 'AUTO' ? (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#101817] block">Transfer Mode</label>
                  <select
                    value={transferMode}
                    onChange={(e) => setTransferMode(e.target.value as 'IMPS' | 'NEFT' | 'RTGS')}
                    className="w-full px-3 py-2 text-xs font-semibold bg-white/85 border border-white text-[#101817] rounded-xl outline-none focus:ring-2 focus:ring-[#D5E24A]/50"
                  >
                    <option value="IMPS">IMPS (Instant 24×7)</option>
                    <option value="NEFT">NEFT</option>
                    <option value="RTGS">RTGS</option>
                  </select>
                </div>
              ) : null}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#101817] flex items-center justify-between">
                  <span>
                    {effectiveMethod === 'AUTO' ? 'Internal Note (Optional)' : 'Bank UTR / UPI Reference '}
                    {effectiveMethod === 'MANUAL' && <span className="text-[#C83731]">*</span>}
                  </span>
                  <span className="text-[10px] text-[#4C5E57] font-medium">Audit trail</span>
                </label>
                <input
                  type="text"
                  required={effectiveMethod === 'MANUAL'}
                  placeholder={
                    effectiveMethod === 'AUTO'
                      ? 'Optional note for payout record'
                      : 'e.g. NEFT-AXIS-982341203 or UPI-REF-123456'
                  }
                  value={referenceNote}
                  onChange={(e) => setReferenceNote(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white/85 border border-white text-[#101817] placeholder:text-[#5C6F67] rounded-xl outline-none focus:border-[#101817]/40 focus:ring-2 focus:ring-[#D5E24A]/45 transition-all font-mono"
                />
              </div>

              {isCrew && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#101817] block">
                      Period Start <span className="text-[#C83731]">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={periodStart}
                      onChange={(e) => setPeriodStart(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white/85 border border-white text-[#101817] rounded-xl outline-none focus:ring-2 focus:ring-[#D5E24A]/45"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#101817] block">
                      Period End <span className="text-[#C83731]">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={periodEnd}
                      onChange={(e) => setPeriodEnd(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white/85 border border-white text-[#101817] rounded-xl outline-none focus:ring-2 focus:ring-[#D5E24A]/45"
                    />
                  </div>
                </div>
              )}

              {errorMessage && (
                <div className="flex items-start gap-2 p-3 bg-[#D94B45]/12 border border-[#D94B45]/35 rounded-xl text-xs text-[#A92F29]">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <p>{errorMessage}</p>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/60">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isPending}
                  className="px-4 py-2 text-xs font-semibold text-[#3A4B44] hover:bg-white/80 rounded-xl transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending || (effectiveMethod === 'AUTO' ? !canSubmitAuto : !canSubmitManual)}
                  className={
                    effectiveMethod === 'AUTO'
                      ? 'ob-clay-btn-lime px-4 py-2 text-xs font-bold rounded-xl flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed'
                      : 'px-4 py-2 bg-[#1F8A5B] hover:bg-[#187049] text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed'
                  }
                >
                  {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {effectiveMethod === 'AUTO' ? 'Send via RazorpayX' : 'Record Payout'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
