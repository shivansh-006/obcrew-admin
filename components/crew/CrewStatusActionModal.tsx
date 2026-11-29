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
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="crew-status-modal-title"
        className="relative z-10 w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div
              className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                isSuspending ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              {isSuspending ? <ShieldAlert size={18} /> : <CheckCircle2 size={18} />}
            </div>
            <div>
              <h3
                id="crew-status-modal-title"
                className={`${microgrammaBold.className} text-sm font-bold text-slate-900`}
              >
                {isSuspending ? 'Suspend Crew Account' : 'Reactivate Crew Account'}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {crew.fullName || 'Crew Member'} · {crew.serviceType}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close confirmation modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-40"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Crew Identification */}
          <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3 text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Crew ID</span>
              <span className="font-mono text-[11px] text-slate-700">{crew.id}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Phone</span>
              <span className="font-medium text-slate-700">
                {crew.user.phoneNumber || 'Not supplied'}
              </span>
            </div>
          </div>

          {isSuspending ? (
            <>
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" />
                <p>
                  Suspending this account will immediately revoke active sessions, force the crew member offline, and block dispatch eligibility.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="suspension-reason-input"
                  className="block text-xs font-semibold text-slate-800"
                >
                  Suspension Reason <span className="text-rose-600">*</span>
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
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-[#074139] focus:ring-2 focus:ring-[#074139]/15 disabled:bg-slate-50 resize-none"
                />
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-rose-600 font-medium">
                    {validationError || ''}
                  </span>
                  <span className="text-slate-400">{reason.length}/500</span>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-2.5 text-xs text-slate-600">
              <p>
                Are you sure you want to reactivate this crew member&apos;s account? They will regain login access and dispatch eligibility.
              </p>
              {crew.suspensionReason && (
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-[11px] text-slate-600">
                  <span className="font-semibold text-slate-700">Previous suspension reason: </span>
                  {crew.suspensionReason}
                </div>
              )}
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
            >
              {errorMessage}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (isSuspending && !trimmedReason)}
              className={`px-4 py-2 rounded-lg text-xs font-bold text-white disabled:opacity-50 transition-colors ${
                isSuspending
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-[#074139] hover:bg-[#0a5e52]'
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
