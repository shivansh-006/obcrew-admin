'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert, X } from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import type { CrewDetails, UpdateCrewStatusPayload } from '@/types/crew';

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

  useEffect(() => {
    if (!crew) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [crew, isSubmitting, onClose]);

  if (!crew) return null;

  const isSuspending = crew.user.isActive;
  const trimmedReason = reason.trim();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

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
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#101817]/55 backdrop-blur-[1px]"
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="crew-status-modal-title"
        className="relative z-10 w-full max-w-md rounded-2xl bg-white border border-[#A3B197]/50 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-[#A3B197]/30 bg-[#EAF2EF]">
          <div className="flex items-center gap-2.5">
            <div
              className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                isSuspending ? 'bg-[#D94B45]/12 text-[#D94B45]' : 'bg-[#23865A]/12 text-[#23865A]'
              }`}
            >
              {isSuspending ? <ShieldAlert size={18} /> : <CheckCircle2 size={18} />}
            </div>
            <div>
              <h3
                id="crew-status-modal-title"
                className={`${microgrammaBold.className} text-sm font-bold text-[#2A2720]`}
              >
                {isSuspending ? 'Suspend Crew Account' : 'Reactivate Crew Account'}
              </h3>
              <p className="text-[11px] text-[#78857F] mt-0.5">
                {crew.fullName || 'Crew Member'} · {crew.serviceType}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close confirmation modal"
            className="rounded-lg p-1.5 text-[#78857F] hover:bg-white hover:text-[#2A2720] disabled:opacity-40"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Crew Identification */}
          <div className="rounded-xl bg-[#EAF2EF]/70 border border-[#A3B197]/40 p-3 text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[#78857F]">Crew ID</span>
              <span className="font-mono text-[11px] text-[#263431]">{crew.id}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#78857F]">Phone</span>
              <span className="font-medium text-[#263431]">
                {crew.user.phoneNumber || 'Not supplied'}
              </span>
            </div>
          </div>

          {isSuspending ? (
            <>
              <div className="flex items-start gap-2.5 rounded-xl border border-[#E99A35]/35 bg-[#E99A35]/12 p-3 text-xs text-[#B57018]">
                <AlertTriangle size={16} className="mt-0.5 shrink-0 text-[#B57018]" />
                <p>
                  Suspending this account will immediately revoke active sessions, force the crew member offline, and block dispatch eligibility.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="suspension-reason-input"
                  className="block text-xs font-semibold text-[#263431]"
                >
                  Suspension Reason <span className="text-[#D94B45]">*</span>
                </label>
                <textarea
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
                  className="w-full px-3 py-2 text-xs bg-white border border-[#A3B197]/60 text-[#263431] placeholder:text-[#78857F] rounded-lg outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/40 disabled:bg-[#EAF2EF] resize-none"
                />
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#D94B45] font-medium">
                    {validationError || ''}
                  </span>
                  <span className="text-[#78857F]">{reason.length}/500</span>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-2.5 text-xs text-[#263431]">
              <p>
                Are you sure you want to reactivate this crew member&apos;s account? They will regain login access and dispatch eligibility.
              </p>
              {crew.suspensionReason && (
                <div className="rounded-lg bg-[#EAF2EF] border border-[#A3B197]/40 p-2.5 text-[11px] text-[#263431]">
                  <span className="font-semibold text-[#2A2720]">Previous suspension reason: </span>
                  {crew.suspensionReason}
                </div>
              )}
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-[#D94B45]/30 bg-[#D94B45]/10 p-3 text-xs text-[#C03D37]"
            >
              {errorMessage}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#A3B197]/30">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#A3B197]/50 text-xs font-semibold text-[#263431] hover:bg-[#EAF2EF] disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (isSuspending && !trimmedReason)}
              className={`px-4 py-2 rounded-lg text-xs font-bold text-white disabled:opacity-50 transition-colors ${
                isSuspending
                  ? 'bg-[#D94B45] hover:bg-[#C03D37]'
                  : 'bg-[#23865A] hover:bg-[#1C6D49]'
              }`}
            >
              {isSubmitting
                ? isSuspending
                  ? 'Suspending…'
                  : 'Reactivating…'
                : isSuspending
                  ? 'Confirm Suspension'
                  : 'Confirm Reactivation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
