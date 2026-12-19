'use client';

import React, { useState } from 'react';
import {
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Building2,
  UserCheck,
  ShieldCheck,
  Lock,
} from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import { formatCurrency } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import {
  useMarkCrewPaidMutation,
  useSettleVendorPayoutMutation,
} from '@/hooks/useSettlements';

export interface PayoutRecipient {
  type: 'CREW' | 'VENDOR';
  id: string; // crewProfileId or vendorProfileId
  name: string;
  bankAccountMasked?: string | null;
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
  start.setDate(1); // Default to start of month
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

  const defaultDates = getDefaultPeriodDates();
  const [referenceNote, setReferenceNote] = useState('');
  const [periodStart, setPeriodStart] = useState(defaultDates.startStr);
  const [periodEnd, setPeriodEnd] = useState(defaultDates.endStr);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successResult, setSuccessResult] = useState<{
    payoutRecordId: string;
    amountPaid: number;
  } | null>(null);

  const markCrewPaidMutation = useMarkCrewPaidMutation();
  const settleVendorPayoutMutation = useSettleVendorPayoutMutation();

  if (!isOpen || !recipient) return null;

  const isCrew = recipient.type === 'CREW';
  const isVendor = recipient.type === 'VENDOR';

  // Role permissions:
  // Crew payout requires: ADMIN_OBCREW, SUPER_ADMIN_OBCREW, or SUPER_ADMIN
  const isAuthorizedForCrew =
    user?.role === 'ADMIN_OBCREW' ||
    user?.role === 'SUPER_ADMIN_OBCREW' ||
    user?.role === 'SUPER_ADMIN';

  // Vendor payout requires: ADMIN_OBPARK, SUPER_ADMIN_OBPARK, or SUPER_ADMIN
  const isAuthorizedForVendor =
    user?.role === 'ADMIN_OBPARK' ||
    user?.role === 'SUPER_ADMIN_OBPARK' ||
    user?.role === 'SUPER_ADMIN';

  const isCurrentActionAuthorized = isCrew ? isAuthorizedForCrew : isAuthorizedForVendor;

  const isPending =
    markCrewPaidMutation.isPending || settleVendorPayoutMutation.isPending;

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
      setErrorMessage(
        isCrew
          ? 'Authorization Error: Crew payout recording requires ADMIN_OBCREW or SUPER_ADMIN_OBCREW role.'
          : 'Authorization Error: Vendor settlement recording requires ADMIN_OBPARK or SUPER_ADMIN_OBPARK role.'
      );
      return;
    }

    if (!referenceNote.trim()) {
      setErrorMessage('Bank transaction reference or UTR number is required for audit reconciliation.');
      return;
    }

    try {
      if (isCrew) {
        const startIso = new Date(`${periodStart}T00:00:00.000Z`).toISOString();
        const endIso = new Date(`${periodEnd}T23:59:59.999Z`).toISOString();

        if (new Date(endIso).getTime() < new Date(startIso).getTime()) {
          setErrorMessage('Period End cannot be earlier than Period Start.');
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
        });
      } else {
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
        });
      }
    } catch (err: any) {
      setErrorMessage(
        err?.message || 'Failed to record payout. Please verify backend connectivity and try again.'
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#101817]/60 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div className="relative w-full max-w-lg bg-white rounded-2xl border border-[#A3B197]/50 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#A3B197]/35 bg-[#EAF2EF]">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[#101817] text-[#D5E24A] flex items-center justify-center shadow-xs">
              {isCrew ? <UserCheck className="h-4 w-4" /> : <Building2 className="h-4 w-4" />}
            </div>
            <div>
              <h3 className={`${microgrammaBold.className} text-sm font-bold text-[#2A2720] tracking-wide`}>
                Record External Disbursal
              </h3>
              <p className="text-[11px] text-[#78857F]">
                {isCrew ? 'Crew Payout Ledger Record' : 'Fleet Agency Retainer Settlement Record'}
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            disabled={isPending}
            className="p-1.5 rounded-xl text-[#78857F] hover:text-[#2A2720] hover:bg-white transition-colors disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {successResult ? (
            <div className="space-y-4 py-2 text-center animate-in fade-in duration-200">
              <div className="h-12 w-12 rounded-full bg-[#23865A]/12 text-[#23865A] flex items-center justify-center mx-auto border border-[#23865A]/30">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h4 className={`${microgrammaBold.className} text-base font-bold text-[#2A2720]`}>
                  Payout Successfully Recorded!
                </h4>
                <p className="text-xs text-[#78857F] max-w-xs mx-auto">
                  Earnings have been settled in the backend audit ledger.
                </p>
              </div>

              <div className="bg-[#EAF2EF]/70 rounded-xl p-4 border border-[#A3B197]/40 text-left space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#78857F]">Payee:</span>
                  <span className="font-semibold text-[#263431]">{recipient.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#78857F]">Amount Settled:</span>
                  <span className="font-bold text-[#23865A]">
                    {formatCurrency(successResult.amountPaid)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#78857F]">Payout Record ID:</span>
                  <span className="font-mono text-[10px] text-[#263431] truncate max-w-[200px]">
                    {successResult.payoutRecordId}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#78857F]">Bank Reference / UTR:</span>
                  <span className="font-mono text-[#263431]">{referenceNote}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="w-full py-2.5 rounded-lg bg-[#D5E24A] hover:bg-[#C6D43B] text-[#2A2720] text-xs font-bold transition-all shadow-sm"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleConfirmPayout} className="space-y-4">
              {/* Critical Legal Disclaimer */}
              <div className="p-3 rounded-lg bg-[#EAF2EF] border border-[#A3B197]/60 text-[#263431] text-xs">
                <p className="font-bold text-[#2A2720]">Manual Payout Record Audit</p>
                <p className="text-[11px] text-[#78857F] mt-0.5 leading-relaxed">
                  This action records an externally completed transaction (Bank NEFT/RTGS or UPI). It does <strong>not</strong> initiate an automatic banking disbarment or money transfer.
                </p>
              </div>

              {/* Recipient Details Card */}
              <div className="p-4 rounded-xl bg-[#EAF2EF]/60 border border-[#A3B197]/45 space-y-2.5">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-[#78857F] uppercase tracking-wider block">
                      Payee Information
                    </span>
                    <p className="text-sm font-bold text-[#2A2720] mt-0.5">{recipient.name}</p>
                    <p className="text-xs text-[#78857F]">
                      Bank A/C: {recipient.bankAccountMasked || 'Not provided'}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-[#78857F] uppercase tracking-wider block">
                      Net Payable
                    </span>
                    <span className="text-lg font-bold text-[#23865A] block mt-0.5">
                      {formatCurrency(recipient.pendingAmount)}
                    </span>
                    {recipient.pendingJobsCount !== undefined && (
                      <span className="text-[10px] text-[#78857F]">
                        {recipient.pendingJobsCount} pending job(s)
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pt-1 text-[11px] text-[#78857F] border-t border-[#A3B197]/35">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#23865A] shrink-0" />
                  <span>
                    Backend Endpoint: {isCrew ? 'POST /admin/crew/:id/mark-paid' : 'POST /vendor/wallet/admin/settle/:id'}
                  </span>
                </div>
              </div>

              {/* Role Authorization Alert */}
              {!isCurrentActionAuthorized && (
                <div className="p-3 rounded-lg bg-[#E99A35]/12 border border-[#E99A35]/35 text-[#B57018] text-xs flex items-start gap-2">
                  <Lock className="h-4 w-4 text-[#B57018] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Authorization Restriction</p>
                    <p className="text-[11px] text-[#B57018] mt-0.5">
                      {isCrew
                        ? 'Crew payouts require ADMIN_OBCREW or SUPER_ADMIN_OBCREW role.'
                        : 'Vendor settlements require ADMIN_OBPARK or SUPER_ADMIN_OBPARK role.'}
                    </p>
                  </div>
                </div>
              )}

              {/* Bank Reference Note (Required) */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#263431] flex items-center justify-between">
                  <span>Bank UTR / UPI Transaction Reference <span className="text-[#D94B45]">*</span></span>
                  <span className="text-[10px] text-[#78857F] font-normal">Audit requirement</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. NEFT-AXIS-982341203 or UPI-REF-123456"
                  value={referenceNote}
                  onChange={(e) => setReferenceNote(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#A3B197]/60 text-[#263431] placeholder:text-[#78857F] rounded-lg outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/40 transition-all font-mono"
                />
              </div>

              {/* Date Range for Crew Payouts (Required by backend DTO) */}
              {isCrew && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#263431] block">
                      Period Start <span className="text-[#D94B45]">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={periodStart}
                      onChange={(e) => setPeriodStart(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#A3B197]/60 text-[#263431] rounded-lg outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/40"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#263431] block">
                      Period End <span className="text-[#D94B45]">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={periodEnd}
                      onChange={(e) => setPeriodEnd(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#A3B197]/60 text-[#263431] rounded-lg outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/40"
                    />
                  </div>
                </div>
              )}

              {errorMessage && (
                <div className="flex items-start gap-2 p-3 bg-[#D94B45]/10 border border-[#D94B45]/30 rounded-lg text-xs text-[#C03D37]">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#D94B45]" />
                  <p>{errorMessage}</p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#A3B197]/30">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isPending}
                  className="px-4 py-2 text-xs font-semibold text-[#263431] hover:bg-[#EAF2EF] rounded-lg transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending || !referenceNote.trim() || !isCurrentActionAuthorized}
                  className="px-4 py-2 bg-[#23865A] hover:bg-[#1C6D49] text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Record Payout in Ledger
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
