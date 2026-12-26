'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import {
  useResolveIncidentMutation,
  useDismissIncidentMutation,
} from '@/hooks/useIncidents';
import { formatIncidentTypeLabel, DisputeFindingCategory } from '@/types/incidents';
import { Button, FormField, Modal, RadioCard, Textarea } from '@/components/ui';

export interface IncidentTarget {
  id: string;
  bookingCode?: string;
  type?: string;
  reportedBy?: string;
}

interface DisputeResolutionModalProps {
  isOpen: boolean;
  onClose: () => void;
  incident: IncidentTarget | null;
  mode: 'RESOLVE' | 'DISMISS';
  onSuccess?: () => void;
}

const RESOLUTION_FINDINGS: { value: DisputeFindingCategory; label: string; desc: string }[] = [
  {
    value: 'WARNING_ISSUED',
    label: 'Formal Warning Issued',
    desc: 'Official conduct / safety warning registered against the partner profile.',
  },
  {
    value: 'RETRAINING_ORDERED',
    label: 'Service Quality Retraining',
    desc: 'Partner must complete quality re-induction before next priority dispatch.',
  },
  {
    value: 'CUSTOMER_REFUNDED',
    label: 'Customer Goodwill & Refund',
    desc: 'Customer concern addressed with fare adjustment or goodwill voucher.',
  },
  {
    value: 'ACTION_TAKEN_CLOSED',
    label: 'Corrective Action Completed',
    desc: 'Investigation completed and corrective operational measures enacted.',
  },
];

const DISMISSAL_FINDINGS: { value: DisputeFindingCategory; label: string; desc: string }[] = [
  {
    value: 'DISMISSED_INVALID',
    label: 'Unsubstantiated / Invalid Complaint',
    desc: 'GPS telemetry, booking logs, and partner records verify correct compliance.',
  },
  {
    value: 'DISMISSED_DUPLICATE',
    label: 'Duplicate / Settled Between Parties',
    desc: 'Case duplicate or resolved amicably at vehicle handover.',
  },
];

export function DisputeResolutionModal({
  isOpen,
  onClose,
  incident,
  mode,
  onSuccess,
}: DisputeResolutionModalProps) {
  const isResolve = mode === 'RESOLVE';

  const [finding, setFinding] = useState<DisputeFindingCategory>(
    isResolve ? 'WARNING_ISSUED' : 'DISMISSED_INVALID'
  );
  const [adminNotes, setAdminNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successResult, setSuccessResult] = useState<{
    status: string;
    findingLabel: string;
    resolvedAt?: string;
  } | null>(null);

  useEffect(() => {
    setFinding(isResolve ? 'WARNING_ISSUED' : 'DISMISSED_INVALID');
    setErrorMessage(null);
    setSuccessResult(null);
    setAdminNotes('');
  }, [isResolve, incident?.id, isOpen]);

  const resolveMutation = useResolveIncidentMutation();
  const dismissMutation = useDismissIncidentMutation();

  const isPending = resolveMutation.isPending || dismissMutation.isPending;

  const handleClose = () => {
    if (isPending) return;
    setAdminNotes('');
    setFinding(isResolve ? 'WARNING_ISSUED' : 'DISMISSED_INVALID');
    setErrorMessage(null);
    setSuccessResult(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incident) return;
    setErrorMessage(null);

    const trimmedNotes = adminNotes.trim();
    if (!trimmedNotes || trimmedNotes.length < 5) {
      setErrorMessage(
        'Please enter detailed audit findings (at least 5 characters) for the record.'
      );
      return;
    }
    if (trimmedNotes.length > 2000) {
      setErrorMessage('Administrative audit notes cannot exceed 2000 characters.');
      return;
    }

    const findingList = isResolve ? RESOLUTION_FINDINGS : DISMISSAL_FINDINGS;
    const selectedObj = findingList.find((f) => f.value === finding);
    const findingPrefix = selectedObj ? `[${selectedObj.label}] ` : '';
    const finalNotes = `${findingPrefix}${trimmedNotes}`;

    try {
      if (isResolve) {
        const res = await resolveMutation.mutateAsync({
          id: incident.id,
          payload: { adminNotes: finalNotes },
        });
        setSuccessResult({
          status: res.status,
          findingLabel: selectedObj?.label || 'Case Resolved',
          resolvedAt: res.resolvedAt,
        });
      } else {
        const res = await dismissMutation.mutateAsync({
          id: incident.id,
          payload: { adminNotes: finalNotes },
        });
        setSuccessResult({
          status: res.status,
          findingLabel: selectedObj?.label || 'Case Dismissed',
          resolvedAt: res.resolvedAt,
        });
      }

      if (onSuccess) {
        onSuccess();
      }
    } catch (err: any) {
      setErrorMessage(
        err?.message ||
          `Failed to ${isResolve ? 'resolve' : 'dismiss'} the incident. Please check server connectivity.`
      );
    }
  };

  const activeFindings = isResolve ? RESOLUTION_FINDINGS : DISMISSAL_FINDINGS;

  return (
    <Modal
      isOpen={Boolean(isOpen && incident)}
      onClose={handleClose}
      title={isResolve ? 'Adjudicate & Resolve Dispute' : 'Dismiss Incident Complaint'}
      subtitle={
        incident
          ? `Booking: ${incident.bookingCode || incident.id} · ${
              incident.type ? formatIncidentTypeLabel(incident.type) : 'Incident'
            }`
          : undefined
      }
      icon={
        isResolve ? (
          <CheckCircle2 className="h-4 w-4 text-[#D5E24A]" />
        ) : (
          <XCircle className="h-4 w-4 text-[#A5B7AE]" />
        )
      }
      maxWidth="lg"
      disableClose={isPending}
    >
      {incident &&
        (successResult ? (
          <div className="space-y-4 py-2 text-center">
            <div
              className={`h-12 w-12 rounded-full flex items-center justify-center mx-auto border ${
                isResolve
                  ? 'bg-[#1B744C]/12 text-[#1B744C] border-[#1B744C]/30'
                  : 'bg-[#EAF2EF] text-[#101817] border-[#101817]/15'
              }`}
            >
              {isResolve ? <CheckCircle2 className="h-6 w-6" /> : <XCircle className="h-6 w-6" />}
            </div>
            <div className="space-y-1">
              <h4 className={`${microgrammaBold.className} text-base font-bold text-[#101817]`}>
                {isResolve ? 'Incident Formally Resolved' : 'Incident Dismissed'}
              </h4>
              <p className="text-xs text-[#52645D] max-w-sm mx-auto">
                The case status has been updated in the backend Quality Loop registry.
              </p>
            </div>

            <div className="ob-inset-panel rounded-2xl p-4 text-left space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-[#52645D]">Finding Category:</span>
                <span className="font-bold text-[#101817]">{successResult.findingLabel}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#52645D]">New Status:</span>
                <span className="font-bold text-[#101817]">{successResult.status}</span>
              </div>
              {successResult.resolvedAt && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#52645D]">Timestamp:</span>
                  <span className="font-mono text-[#52645D]">{successResult.resolvedAt}</span>
                </div>
              )}
            </div>

            <Button variant="lime" size="md" className="w-full" onClick={handleClose}>
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-[0.07em] text-[#394A43] block">
                Adjudication Finding <span className="text-[#C83731]">*</span>
              </label>
              <div className="space-y-2">
                {activeFindings.map((f) => (
                  <RadioCard
                    key={f.value}
                    name="finding"
                    value={f.value}
                    checked={finding === f.value}
                    onChange={() => setFinding(f.value)}
                    title={f.label}
                    description={f.desc}
                  />
                ))}
              </div>
            </div>

            <FormField
              label={
                <span className="flex items-center justify-between w-full">
                  <span>Audit Notes &amp; Actions Taken</span>
                  <span className="font-mono font-normal text-[#52645D]">
                    {adminNotes.length} / 2000
                  </span>
                </span>
              }
              required
              hint="Permanent audit record. Minimum 5 characters required by backend."
            >
              <Textarea
                required
                rows={4}
                maxLength={2000}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder={
                  isResolve
                    ? 'Specify findings, warning communicated, customer compensation, or retraining assigned…'
                    : 'State clear objective reasons why this incident is unfounded or duplicate…'
                }
              />
            </FormField>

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
                variant={isResolve ? 'success' : 'charcoal'}
                size="sm"
                loading={isPending}
                disabled={isPending || adminNotes.trim().length < 5}
              >
                {isResolve ? 'Resolve Case' : 'Dismiss Case'}
              </Button>
            </div>
          </form>
        ))}
    </Modal>
  );
}
