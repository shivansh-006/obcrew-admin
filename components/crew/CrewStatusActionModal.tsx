'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { CrewDetails, UpdateCrewStatusPayload } from '@/types/crew';
import { Button, Modal, Textarea } from '@/components/ui';

interface CrewStatusActionModalProps {
  crew: CrewDetails | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onConfirm: (payload: UpdateCrewStatusPayload) => void;
}

/** Confirmation modal for suspending or reactivating a crew member account. */
export function CrewStatusActionModal({
  crew,
  isSubmitting,
  errorMessage,
  onClose,
  onConfirm,
}: CrewStatusActionModalProps) {
  const [reason, setReason] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setReason('');
    setValidationError(null);
  }, [crew?.id, crew?.user.isActive]);

  const isSuspending = Boolean(crew?.user.isActive);
  const trimmedReason = reason.trim();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!crew || isSubmitting) return;

    if (isSuspending) {
      if (!trimmedReason) {
        setValidationError('Suspension reason is required and cannot be blank.');
        return;
      }
      setValidationError(null);
      onConfirm({ isActive: false, suspensionReason: trimmedReason });
      return;
    }

    onConfirm({ isActive: true });
  };

  return (
    <Modal
      isOpen={Boolean(crew)}
      onClose={onClose}
      title={isSuspending ? 'Suspend Crew Account' : 'Reactivate Crew Account'}
      subtitle={crew ? `${crew.fullName || 'Crew Member'} · ${crew.serviceType}` : undefined}
      icon={
        isSuspending ? (
          <ShieldAlert className="h-4 w-4 text-[#FF8A85]" />
        ) : (
          <CheckCircle2 className="h-4 w-4 text-[#D5E24A]" />
        )
      }
      maxWidth="md"
      zIndexClass="z-[60]"
      disableClose={isSubmitting}
    >
      {crew && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="ob-inset-panel rounded-xl p-3.5 text-xs space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#52645D] font-medium">Crew ID</span>
              <span className="font-mono text-[11px] text-[#101817] truncate">{crew.id}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#52645D] font-medium">Phone</span>
              <span className="font-mono font-semibold text-[#101817]">
                {crew.user.phoneNumber || 'Not supplied'}
              </span>
            </div>
          </div>

          {isSuspending ? (
            <>
              <div className="flex items-start gap-2.5 rounded-xl border border-[#E99A35]/40 bg-[#E99A35]/14 p-3 text-xs text-[#93550B]">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                <p className="leading-relaxed">
                  Suspending this account will immediately revoke active sessions, force the crew member offline, and block dispatch eligibility.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="suspension-reason-input"
                  className="block text-[11px] font-bold uppercase tracking-[0.07em] text-[#394A43]"
                >
                  Suspension Reason <span className="text-[#C83731]">*</span>
                </label>
                <Textarea
                  id="suspension-reason-input"
                  rows={3}
                  maxLength={500}
                  disabled={isSubmitting}
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    if (validationError && e.target.value.trim()) {
                      setValidationError(null);
                    }
                  }}
                  placeholder="Enter reason for suspension (e.g., Repeated customer complaints)…"
                />
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#C83731] font-medium">{validationError || ''}</span>
                  <span className="text-[#52645D] font-mono">{reason.length}/500</span>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-2.5 text-xs text-[#394A43]">
              <p className="leading-relaxed">
                Are you sure you want to reactivate this crew member&apos;s account? They will regain login access and dispatch eligibility.
              </p>
              {crew.suspensionReason && (
                <div className="ob-inset-panel rounded-xl p-3 text-[11px] text-[#394A43]">
                  <span className="font-bold text-[#101817]">Previous suspension reason: </span>
                  {crew.suspensionReason}
                </div>
              )}
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-[#C83731]/30 bg-[#C83731]/10 p-3 text-xs font-medium text-[#C83731]"
            >
              {errorMessage}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#101817]/10">
            <Button variant="secondary" size="sm" disabled={isSubmitting} onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant={isSuspending ? 'danger' : 'success'}
              size="sm"
              loading={isSubmitting}
              disabled={isSubmitting || (isSuspending && !trimmedReason)}
            >
              {isSuspending ? 'Confirm Suspension' : 'Confirm Reactivation'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
