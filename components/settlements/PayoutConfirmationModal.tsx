'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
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
import { Button, FormField, Input, Modal, Select } from '@/components/ui';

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

  const isCrew = recipient?.type === 'CREW';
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

  const bankReady = Boolean(recipient?.bankDetailsComplete);
  const belowMinAmount = (recipient?.pendingAmount ?? 0) < minPayoutAmount;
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
    if (!recipient) return;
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
          statusLabel:
            res.payout.status === 'PAID' ? 'Transferred & Paid' : 'Processing via RazorpayX',
          reference: res.payout.utr || res.payout.providerPayoutId,
        });
      } else if (isCrew) {
        if (!referenceNote.trim()) {
          setErrorMessage(
            'Bank transaction reference or UTR number is required for audit reconciliation.'
          );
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
          setErrorMessage(
            'Bank transaction reference or UTR number is required for audit reconciliation.'
          );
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
      setErrorMessage(err?.message || 'Failed to process payout. Please try again.');
    }
  };

  return (
    <Modal
      isOpen={Boolean(isOpen && recipient)}
      onClose={handleClose}
      title={effectiveMethod === 'AUTO' ? 'Send Automated Payout' : 'Record External Disbursal'}
      subtitle={isCrew ? 'Crew Payout Settlement' : 'Vendor Settlement Record'}
      icon={isCrew ? <UserCheck className="h-4 w-4" /> : <Building2 className="h-4 w-4" />}
      maxWidth="lg"
      disableClose={isPending}
    >
      {recipient &&
        (successResult ? (
          <div className="space-y-4 py-2 text-center">
            <div className="h-12 w-12 rounded-full bg-[#1B744C]/15 text-[#1B744C] flex items-center justify-center mx-auto border border-[#1B744C]/30">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h4 className={`${microgrammaBold.className} text-base font-bold text-[#101817]`}>
                {successResult.statusLabel}
              </h4>
              <p className="text-xs font-medium text-[#52645D] max-w-xs mx-auto">
                The payout record has been saved to the audit ledger.
              </p>
            </div>

            <div className="ob-inset-panel rounded-2xl p-4 text-left space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#52645D]">Payee:</span>
                <span className="font-bold text-[#101817]">{recipient.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#52645D]">Amount:</span>
                <span className="font-bold text-[#1B744C] tabular-nums">
                  {formatCurrency(successResult.amountPaid)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#52645D]">Record ID:</span>
                <span className="font-mono text-[11px] text-[#101817] truncate max-w-[210px]">
                  {successResult.payoutRecordId}
                </span>
              </div>
              {successResult.reference && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#52645D]">Reference / UTR:</span>
                  <span className="font-mono text-[#101817] truncate max-w-[210px]">
                    {successResult.reference}
                  </span>
                </div>
              )}
            </div>

            <Button variant="lime" size="md" className="w-full" onClick={handleClose}>
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleConfirmPayout} className="space-y-4">
            {isCrew && (
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white border border-[#101817]/10">
                <button
                  type="button"
                  onClick={() => setPayoutMethod('AUTO')}
                  className={`py-2 px-3 rounded-lg text-xs leading-[1.4] font-bold flex items-center justify-center gap-1.5 transition-[background-color,color,box-shadow] duration-150 ${
                    payoutMethod === 'AUTO'
                      ? 'bg-[#101817] text-[#D5E24A] shadow-xs'
                      : 'text-[#394A43] hover:bg-[#EAF2EF]'
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" />
                  RazorpayX Auto
                </button>
                <button
                  type="button"
                  onClick={() => setPayoutMethod('MANUAL')}
                  className={`py-2 px-3 rounded-lg text-xs leading-[1.4] font-bold transition-[background-color,color,box-shadow] duration-150 ${
                    payoutMethod === 'MANUAL'
                      ? 'bg-[#101817] text-[#D5E24A] shadow-xs'
                      : 'text-[#394A43] hover:bg-[#EAF2EF]'
                  }`}
                >
                  Manual Record
                </button>
              </div>
            )}

            {effectiveMethod === 'MANUAL' ? (
              <div className="ob-inset-panel p-3.5 rounded-xl text-[#101817] text-xs">
                <p className="font-bold">Manual Payout Record Audit</p>
                <p className="text-[11px] font-medium text-[#52645D] mt-0.5 leading-relaxed">
                  This action records an externally completed transaction (Bank NEFT/RTGS or UPI). It does <strong>not</strong> initiate an automatic banking disbursement or money transfer.
                </p>
              </div>
            ) : (
              <div className="ob-inset-panel p-3.5 rounded-xl text-[#101817] text-xs">
                <p className="font-bold">RazorpayX Direct Bank Transfer</p>
                <p className="text-[11px] font-medium text-[#52645D] mt-0.5 leading-relaxed">
                  Earnings are locked in <strong>PROCESSING</strong> and automatically marked <strong>PAID</strong> once RazorpayX confirms the bank transfer via webhook.
                </p>
              </div>
            )}

            <div className="rounded-2xl border border-[#101817]/10 bg-white p-4 space-y-2 shadow-2xs">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-[#52645D] uppercase tracking-wider block">
                    Payee Information
                  </span>
                  <p className="text-sm font-bold text-[#101817] mt-0.5 truncate">{recipient.name}</p>
                  <p className="text-xs font-mono text-[#394A43]">
                    A/C: {recipient.bankAccountMasked || 'Not provided'}
                    {recipient.bankIfscCode ? ` · ${recipient.bankIfscCode}` : ''}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[10px] font-bold text-[#52645D] uppercase tracking-wider block">
                    Net Payable
                  </span>
                  <span className="text-lg font-bold text-[#1B744C] tabular-nums block mt-0.5">
                    {formatCurrency(recipient.pendingAmount)}
                  </span>
                  {recipient.pendingJobsCount !== undefined && (
                    <span className="text-[11px] font-medium text-[#52645D]">
                      {recipient.pendingJobsCount} pending job(s)
                    </span>
                  )}
                </div>
              </div>
            </div>

            {!isCurrentActionAuthorized && (
              <div className="p-3 rounded-xl bg-[#E99A35]/15 border border-[#E99A35]/40 text-[#93550B] text-xs flex items-start gap-2">
                <Lock className="h-4 w-4 shrink-0 mt-0.5" />
                <p>Your account role is not authorized to settle payouts.</p>
              </div>
            )}

            {effectiveMethod === 'AUTO' && !autoEnabled && (
              <div className="p-3 rounded-xl bg-[#E99A35]/15 border border-[#E99A35]/40 text-[#93550B] text-xs flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <p>
                  RazorpayX automated payouts are not configured yet on the backend. Add <code>PAYOUT_AUTO_ENABLED=true</code> and your <code>RAZORPAYX_*</code> keys, or switch to <strong>Manual Record</strong>.
                </p>
              </div>
            )}

            {effectiveMethod === 'AUTO' && autoEnabled && !bankReady && (
              <div className="p-3 rounded-xl bg-[#C83731]/10 border border-[#C83731]/30 text-[#C83731] text-xs flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <p>
                  Account holder name, bank account number, and IFSC code are required before sending an automated payout.
                </p>
              </div>
            )}

            {effectiveMethod === 'AUTO' && autoEnabled && bankReady && belowMinAmount && (
              <div className="p-3 rounded-xl bg-[#E99A35]/15 border border-[#E99A35]/40 text-[#93550B] text-xs flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <p>Minimum automated payout amount is {formatCurrency(minPayoutAmount)}.</p>
              </div>
            )}

            {effectiveMethod === 'AUTO' && (
              <FormField label="Transfer Mode">
                <Select
                  value={transferMode}
                  onChange={(e) => setTransferMode(e.target.value as 'IMPS' | 'NEFT' | 'RTGS')}
                >
                  <option value="IMPS">IMPS (Instant 24×7)</option>
                  <option value="NEFT">NEFT</option>
                  <option value="RTGS">RTGS</option>
                </Select>
              </FormField>
            )}

            <FormField
              label={effectiveMethod === 'AUTO' ? 'Internal Note (Optional)' : 'Bank UTR / UPI Reference'}
              required={effectiveMethod === 'MANUAL'}
              hint="Recorded in the permanent financial audit trail"
            >
              <Input
                type="text"
                required={effectiveMethod === 'MANUAL'}
                placeholder={
                  effectiveMethod === 'AUTO'
                    ? 'Optional note for payout record'
                    : 'e.g. NEFT-AXIS-982341203 or UPI-REF-123456'
                }
                value={referenceNote}
                onChange={(e) => setReferenceNote(e.target.value)}
                className="font-mono"
              />
            </FormField>

            {isCrew && (
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Period Start" required>
                  <Input
                    type="date"
                    required
                    value={periodStart}
                    onChange={(e) => setPeriodStart(e.target.value)}
                  />
                </FormField>
                <FormField label="Period End" required>
                  <Input
                    type="date"
                    required
                    value={periodEnd}
                    onChange={(e) => setPeriodEnd(e.target.value)}
                  />
                </FormField>
              </div>
            )}

            {errorMessage && (
              <div className="flex items-start gap-2 p-3 bg-[#C83731]/10 border border-[#C83731]/30 rounded-xl text-xs font-medium text-[#C83731]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <p>{errorMessage}</p>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#101817]/10">
              <Button variant="secondary" size="sm" onClick={handleClose} disabled={isPending}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant={effectiveMethod === 'AUTO' ? 'lime' : 'success'}
                size="sm"
                loading={isPending}
                disabled={isPending || (effectiveMethod === 'AUTO' ? !canSubmitAuto : !canSubmitManual)}
              >
                {effectiveMethod === 'AUTO' ? 'Send via RazorpayX' : 'Record Payout'}
              </Button>
            </div>
          </form>
        ))}
    </Modal>
  );
}
