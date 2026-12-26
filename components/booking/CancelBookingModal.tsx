'use client';

import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useCancelBookingMutation } from '@/hooks/useBookings';
import { Button, FormField, Modal, Textarea } from '@/components/ui';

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
    <Modal
      isOpen={isOpen}
      onClose={close}
      title="Emergency Booking Cancellation"
      subtitle={bookingCode || bookingId}
      icon={<AlertTriangle className="h-4 w-4 text-[#FF8A85]" />}
      maxWidth="md"
      zIndexClass="z-[70]"
      disableClose={cancelMutation.isPending}
    >
      <div className="space-y-4">
        {!confirming ? (
          <>
            <FormField label="Cancellation reason" required>
              <Textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                rows={4}
                maxLength={1000}
                placeholder="Enter the reason for this administrator override..."
              />
            </FormField>
            {errorMessage && (
              <p className="rounded-xl border border-[#C83731]/30 bg-[#C83731]/10 px-3.5 py-2.5 text-xs font-medium text-[#C83731]">
                {errorMessage}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2 border-t border-[#101817]/10">
              <Button variant="secondary" size="sm" onClick={close}>
                Back
              </Button>
              <Button
                variant="danger"
                size="sm"
                disabled={!reason.trim()}
                onClick={() => {
                  setErrorMessage(null);
                  setConfirming(true);
                }}
              >
                Continue
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="text-xs leading-relaxed text-[#394A43]">
              Confirm cancellation of this booking? This action will be recorded as an administrator override.
            </p>
            <div className="ob-inset-panel rounded-xl px-3.5 py-2.5 text-xs text-[#101817]">
              <span className="font-bold">Reason:</span> {reason.trim()}
            </div>
            {errorMessage && (
              <p className="rounded-xl border border-[#C83731]/30 bg-[#C83731]/10 px-3.5 py-2.5 text-xs font-medium text-[#C83731]">
                {errorMessage}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2 border-t border-[#101817]/10">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setConfirming(false)}
                disabled={cancelMutation.isPending}
              >
                Edit reason
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={submit}
                loading={cancelMutation.isPending}
              >
                {cancelMutation.isPending ? 'Cancelling…' : 'Confirm cancellation'}
              </Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
