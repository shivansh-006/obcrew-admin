'use client';

import React, { useState } from 'react';
import { AlertTriangle, Loader2, X } from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import { useCancelBookingMutation } from '@/hooks/useBookings';

interface CancelBookingModalProps {
  isOpen: boolean;
  bookingId: string;
  bookingCode?: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function CancelBookingModal({
  isOpen,
  bookingId,
  bookingCode,
  onClose,
  onSuccess,
}: CancelBookingModalProps) {
  const [reason, setReason] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const cancelMutation = useCancelBookingMutation();

  if (!isOpen) return null;

  const close = () => {
    if (cancelMutation.isPending) return;
    setReason('');
    setConfirming(false);
    setErrorMessage(null);
    onClose();
  };

  const submit = async () => {
    setErrorMessage(null);
    try {
      await cancelMutation.mutateAsync({
        id: bookingId,
        reason: reason.trim(),
      });
      setReason('');
      setConfirming(false);
      onSuccess();
      onClose();
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Failed to cancel the booking. Please try again.'
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#101817]/60 backdrop-blur-sm"
    >
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#A3B197]/50 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#A3B197]/30 bg-[#EAF2EF]">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-[#D94B45]/12 border border-[#D94B45]/30 text-[#D94B45] flex items-center justify-center">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <h3 className={`${microgrammaBold.className} text-sm font-bold text-[#2A2720]`}>
                Emergency Booking Cancellation
              </h3>
              <p className="text-[11px] text-[#78857F] mt-0.5">
                {bookingCode || bookingId}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={close}
            disabled={cancelMutation.isPending}
            className="p-1.5 rounded-lg text-[#78857F] hover:text-[#2A2720] hover:bg-white disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {!confirming ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1.5">
                  Cancellation reason <span className="text-[#D94B45]">*</span>
                </label>
                <textarea
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  rows={4}
                  maxLength={1000}
                  placeholder="Enter the reason for this administrator override..."
                  className="w-full resize-none rounded-lg border border-[#A3B197]/60 px-3 py-2 text-xs text-[#263431] placeholder:text-[#78857F] outline-none focus:border-[#D94B45] focus:ring-2 focus:ring-[#D94B45]/20"
                />
              </div>
              {errorMessage && (
                <p className="rounded-lg border border-[#D94B45]/30 bg-[#D94B45]/10 px-3 py-2 text-xs text-[#C03D37]">
                  {errorMessage}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={close}
                  className="px-3.5 py-2 rounded-lg border border-[#A3B197]/50 bg-white text-xs font-semibold text-[#263431] hover:bg-[#EAF2EF]"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={!reason.trim()}
                  onClick={() => {
                    setErrorMessage(null);
                    setConfirming(true);
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#D94B45] text-white text-xs font-semibold hover:bg-[#C03D37] disabled:opacity-50"
                >
                  Continue
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs text-[#263431]">
                Confirm cancellation of this booking? This action will be recorded as an administrator override.
              </p>
              <div className="rounded-lg border border-[#A3B197]/40 bg-[#EAF2EF] px-3 py-2 text-xs text-[#263431]">
                <span className="font-semibold">Reason:</span> {reason.trim()}
              </div>
              {errorMessage && (
                <p className="rounded-lg border border-[#D94B45]/30 bg-[#D94B45]/10 px-3 py-2 text-xs text-[#C03D37]">
                  {errorMessage}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  disabled={cancelMutation.isPending}
                  className="px-3.5 py-2 rounded-lg border border-[#A3B197]/50 bg-white text-xs font-semibold text-[#263431] hover:bg-[#EAF2EF] disabled:opacity-50"
                >
                  Edit reason
                </button>
                <button
                  type="button"
                  onClick={submit}
                  disabled={cancelMutation.isPending}
                  className="px-3.5 py-2 rounded-lg bg-[#D94B45] text-white text-xs font-semibold hover:bg-[#C03D37] disabled:opacity-60 inline-flex items-center gap-2"
                >
                  {cancelMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {cancelMutation.isPending ? 'Cancelling…' : 'Confirm cancellation'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
