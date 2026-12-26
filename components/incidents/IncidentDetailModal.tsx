'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Eye,
  ExternalLink,
  ShieldAlert,
  FileText,
  Phone,
  Mail,
  Paperclip,
} from 'lucide-react';
import { formatDateTime } from '@/lib/utils';
import {
  useIncidentDetailQuery,
  useReviewIncidentMutation,
} from '@/hooks/useIncidents';
import {
  formatIncidentTypeLabel,
  getIncidentSeverity,
  IncidentStatus,
} from '@/types/incidents';
import { IncidentTarget } from './DisputeResolutionModal';
import { Badge, Button, ErrorState, Modal, Skeleton, type BadgeVariant } from '@/components/ui';

interface IncidentDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  incidentId: string | null;
  onOpenResolve: (incident: IncidentTarget) => void;
  onOpenDismiss: (incident: IncidentTarget) => void;
}

const STATUS_BADGE: Record<IncidentStatus, BadgeVariant> = {
  OPEN: 'amber',
  UNDER_REVIEW: 'cyan',
  RESOLVED: 'emerald',
  DISMISSED: 'neutral',
};

function severityBadgeVariant(severity: string): BadgeVariant {
  if (severity === 'HIGH') return 'rose';
  if (severity === 'MEDIUM') return 'amber';
  return 'neutral';
}

export function IncidentDetailModal({
  isOpen,
  onClose,
  incidentId,
  onOpenResolve,
  onOpenDismiss,
}: IncidentDetailModalProps) {
  const [actionError, setActionError] = useState<string | null>(null);

  const {
    data: incident,
    isLoading,
    isError,
    error,
    refetch,
  } = useIncidentDetailQuery(incidentId || '');

  const reviewMutation = useReviewIncidentMutation();

  const handleStartReview = async () => {
    if (!incidentId) return;
    setActionError(null);
    try {
      await reviewMutation.mutateAsync(incidentId);
      await refetch();
    } catch (err: any) {
      setActionError(
        err?.message || 'Failed to mark incident as under review. Please try again.'
      );
    }
  };

  return (
    <Modal
      isOpen={Boolean(isOpen && incidentId)}
      onClose={onClose}
      title={incidentId ? `Dispute Case #${incidentId.slice(0, 8)}` : 'Dispute Case'}
      subtitle={incidentId ? `UUID: ${incidentId}` : undefined}
      icon={<ShieldAlert className="h-4 w-4" />}
      maxWidth="2xl"
      headerActions={
        incident ? (
          <Badge variant={STATUS_BADGE[incident.status] ?? 'neutral'} size="xs">
            {incident.status.replace('_', ' ')}
          </Badge>
        ) : undefined
      }
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] text-[#52645D]">
            {incident && (
              <span>
                Service Status:{' '}
                <strong className="text-[#101817]">{incident.booking.status}</strong>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>

            {incident && incident.status === 'OPEN' && (
              <Button
                variant="charcoal"
                size="sm"
                loading={reviewMutation.isPending}
                onClick={handleStartReview}
              >
                Start Review
              </Button>
            )}

            {incident && (incident.status === 'OPEN' || incident.status === 'UNDER_REVIEW') && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    onOpenDismiss({
                      id: incident.incidentId,
                      bookingCode: incident.booking.bookingCode,
                      type: incident.type,
                      reportedBy:
                        incident.reportedBy.email || incident.reportedBy.phone || undefined,
                    })
                  }
                >
                  Dismiss Claim
                </Button>
                <Button
                  variant="success"
                  size="sm"
                  onClick={() =>
                    onOpenResolve({
                      id: incident.incidentId,
                      bookingCode: incident.booking.bookingCode,
                      type: incident.type,
                      reportedBy:
                        incident.reportedBy.email || incident.reportedBy.phone || undefined,
                    })
                  }
                >
                  Resolve &amp; Close
                </Button>
              </>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-5 text-[#394A43] text-xs">
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-16" />
            <Skeleton className="h-24" />
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
            </div>
          </div>
        ) : isError || !incident ? (
          <ErrorState
            title="Failed to Load Incident Details"
            message={error?.message || 'Unable to retrieve incident from backend.'}
            onRetry={() => refetch()}
          />
        ) : (
          <>
            {/* Category, Severity & Booking Overview Banner */}
            <div className="ob-inset-panel p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-[#52645D] uppercase tracking-wider block">
                  Incident Classification
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-[#101817]">
                    {formatIncidentTypeLabel(incident.type)}
                  </span>
                  <Badge
                    variant={severityBadgeVariant(getIncidentSeverity(incident.type))}
                    size="xs"
                  >
                    {getIncidentSeverity(incident.type)} SEVERITY
                  </Badge>
                </div>
              </div>

              <div className="text-left sm:text-right space-y-0.5">
                <span className="text-[10px] font-bold text-[#52645D] uppercase tracking-wider block">
                  Booking Reference
                </span>
                <span className="font-mono font-bold text-[#101817] text-xs">
                  {incident.booking.bookingCode}
                </span>
                <span className="text-[10.5px] text-[#52645D] block">
                  Service: {incident.booking.serviceType.replace('_', ' ')}
                </span>
              </div>
            </div>

            {/* Incident Description */}
            <div className="space-y-1.5">
              <h4 className="font-bold text-[#101817] uppercase tracking-wider text-[10.5px] flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-[#52645D]" />
                Incident Statement / Description
              </h4>
              <div className="rounded-xl bg-white border border-[#101817]/10 p-3.5 text-[#101817] leading-relaxed text-xs whitespace-pre-wrap shadow-2xs">
                &ldquo;{incident.description || 'No detailed statement provided.'}&rdquo;
              </div>
              <span className="text-[10.5px] text-[#52645D] block">
                Filed on: {formatDateTime(incident.createdAt)}
              </span>
            </div>

            {/* Evidence URLs & Attachments */}
            <div className="space-y-2">
              <h4 className="font-bold text-[#101817] uppercase tracking-wider text-[10.5px] flex items-center gap-1.5">
                <Paperclip className="h-3.5 w-3.5 text-[#52645D]" />
                Evidence Attachments ({incident.evidenceUrls?.length || 0})
              </h4>

              {incident.evidenceUrls && incident.evidenceUrls.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {incident.evidenceUrls.map((url, idx) => (
                    <a
                      key={idx}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3 rounded-xl border border-[#101817]/12 bg-white hover:border-[#101817]/35 hover:bg-[#EAF2EF]/50 transition-[border-color,background-color] duration-150 flex items-center justify-between group"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <Eye className="h-3.5 w-3.5 text-[#52645D] group-hover:text-[#101817] shrink-0" />
                        <span className="text-xs text-[#101817] font-semibold truncate">
                          Evidence Attachment #{idx + 1}
                        </span>
                      </div>
                      <ExternalLink className="h-3.5 w-3.5 text-[#52645D] group-hover:text-[#101817] shrink-0" />
                    </a>
                  ))}
                </div>
              ) : (
                <p className="ob-inset-panel text-xs text-[#52645D] italic p-3 rounded-xl">
                  No external photographic or document evidence files uploaded for this dispute.
                </p>
              )}
            </div>

            {/* Stakeholder Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="ob-inset-panel p-3.5 rounded-xl space-y-1.5">
                <span className="text-[10px] font-bold text-[#52645D] uppercase tracking-wider block">
                  Reported By
                </span>
                <div className="space-y-1 text-[#101817]">
                  {incident.reportedBy.email && (
                    <div className="flex items-center gap-1.5 truncate">
                      <Mail className="h-3 w-3 text-[#52645D] shrink-0" />
                      <span className="truncate font-medium">{incident.reportedBy.email}</span>
                    </div>
                  )}
                  {incident.reportedBy.phone && (
                    <div className="flex items-center gap-1.5 font-mono">
                      <Phone className="h-3 w-3 text-[#52645D] shrink-0" />
                      <span>{incident.reportedBy.phone}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="ob-inset-panel p-3.5 rounded-xl space-y-1.5">
                <span className="text-[10px] font-bold text-[#52645D] uppercase tracking-wider block">
                  Customer Account
                </span>
                <p className="font-bold text-[#101817]">
                  {[incident.booking.customer.firstName, incident.booking.customer.lastName]
                    .filter(Boolean)
                    .join(' ') || 'Customer'}
                </p>
                <div className="space-y-0.5 text-[#52645D] text-[11px]">
                  <p className="truncate">{incident.booking.customer.email || '-'}</p>
                  <p className="font-mono">{incident.booking.customer.phoneNumber || '-'}</p>
                </div>
              </div>

              <div className="ob-inset-panel p-3.5 rounded-xl space-y-1.5">
                <span className="text-[10px] font-bold text-[#52645D] uppercase tracking-wider block">
                  Assigned Crew
                </span>
                {incident.booking.crew ? (
                  <>
                    <p className="font-bold text-[#101817]">
                      {incident.booking.crew.fullName || 'Crew Member'}
                    </p>
                    <div className="space-y-0.5 text-[#52645D] text-[11px]">
                      <p className="truncate">{incident.booking.crew.email || '-'}</p>
                      <p className="font-mono">{incident.booking.crew.phone || '-'}</p>
                    </div>
                  </>
                ) : (
                  <p className="text-[#52645D] italic">No crew assigned</p>
                )}
              </div>
            </div>

            {(incident.status === 'RESOLVED' || incident.status === 'DISMISSED') && (
              <div
                className={`p-4 rounded-2xl border space-y-2.5 ${
                  incident.status === 'RESOLVED'
                    ? 'bg-[#1B744C]/10 border-[#1B744C]/28'
                    : 'ob-inset-panel'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                      incident.status === 'RESOLVED' ? 'text-[#1B744C]' : 'text-[#101817]'
                    }`}
                  >
                    {incident.status === 'RESOLVED' ? (
                      <CheckCircle2 className="h-4 w-4 text-[#1B744C]" />
                    ) : (
                      <XCircle className="h-4 w-4 text-[#52645D]" />
                    )}
                    Final Adjudication Finding: {incident.status}
                  </span>
                  <span className="text-[10.5px] text-[#52645D]">
                    Resolved: {formatDateTime(incident.resolvedAt || '')}
                  </span>
                </div>

                <div className="bg-white p-3 rounded-xl border border-[#101817]/10 text-xs text-[#101817] italic">
                  &ldquo;{incident.adminNotes || 'No administrative notes recorded.'}&rdquo;
                </div>

                {incident.resolvedByAdmin && (
                  <div className="text-[11px] text-[#52645D] flex items-center gap-1">
                    <span>Adjudicated by Admin:</span>
                    <span className="font-bold text-[#101817]">{incident.resolvedByAdmin}</span>
                  </div>
                )}
              </div>
            )}

            {actionError && (
              <div className="p-3 rounded-xl bg-[#C83731]/10 border border-[#C83731]/30 text-[#C83731] text-xs font-medium flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <p>{actionError}</p>
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
