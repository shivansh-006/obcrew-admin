'use client';

import React, { useState } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  Clock,
  Filter,
  RefreshCw,
  Eye,
} from 'lucide-react';
import { formatDateTime } from '@/lib/utils';
import {
  useIncidentsQuery,
  useReviewIncidentMutation,
} from '@/hooks/useIncidents';
import {
  IncidentStatus,
  IncidentType,
  IncidentListItem,
  formatIncidentTypeLabel,
  getIncidentSeverity,
} from '@/types/incidents';
import {
  DisputeResolutionModal,
  IncidentTarget,
} from '@/components/incidents/DisputeResolutionModal';
import { IncidentDetailModal } from '@/components/incidents/IncidentDetailModal';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  KpiCard,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
  Surface,
  Tabs,
  useToast,
  type BadgeVariant,
} from '@/components/ui';

const INCIDENT_CATEGORIES: { value: IncidentType | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'All Incident Categories' },
  { value: 'PROPERTY_DAMAGE', label: 'Property Damage' },
  { value: 'MISCONDUCT', label: 'Misconduct / Harassment' },
  { value: 'FRAUD', label: 'Fraud / Fare Spoofing' },
  { value: 'SAFETY_CONCERN', label: 'Safety Concern' },
  { value: 'SERVICE_QUALITY', label: 'Service Quality' },
  { value: 'OVERCHARGING', label: 'Overcharging Dispute' },
  { value: 'OTHER', label: 'Other Complaints' },
];

const STATUS_TABS: { id: IncidentStatus | 'ALL'; label: string }[] = [
  { id: 'ALL', label: 'All Cases' },
  { id: 'OPEN', label: 'Open' },
  { id: 'UNDER_REVIEW', label: 'Under Review' },
  { id: 'RESOLVED', label: 'Resolved' },
  { id: 'DISMISSED', label: 'Dismissed' },
];

const STATUS_BADGE: Record<IncidentStatus, BadgeVariant> = {
  OPEN: 'amber',
  UNDER_REVIEW: 'cyan',
  RESOLVED: 'emerald',
  DISMISSED: 'neutral',
};

function severityBadgeVariant(type: IncidentType | string): BadgeVariant {
  const severity = getIncidentSeverity(type);
  if (severity === 'HIGH') return 'rose';
  if (severity === 'MEDIUM') return 'amber';
  return 'neutral';
}

export default function IncidentsDesk() {
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState<IncidentStatus | 'ALL'>('ALL');
  const [typeFilter, setTypeFilter] = useState<IncidentType | 'ALL'>('ALL');
  const [page, setPage] = useState<number>(1);
  const limit = 10;

  const [selectedDetailId, setSelectedDetailId] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<{
    incident: IncidentTarget;
    mode: 'RESOLVE' | 'DISMISS';
  } | null>(null);

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useIncidentsQuery({
    status: statusFilter === 'ALL' ? undefined : statusFilter,
    type: typeFilter === 'ALL' ? undefined : typeFilter,
    page,
    limit,
  });

  const reviewMutation = useReviewIncidentMutation();

  const incidents = data?.incidents || [];
  const total = data?.total || 0;
  const totalPages = data?.totalPages || 1;

  const handleStatusTabChange = (status: IncidentStatus | 'ALL') => {
    setStatusFilter(status);
    setPage(1);
  };

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setTypeFilter(e.target.value as IncidentType | 'ALL');
    setPage(1);
  };

  const handleQuickReview = async (e: React.MouseEvent, incidentId: string) => {
    e.stopPropagation();
    try {
      await reviewMutation.mutateAsync(incidentId);
      toast.success('Incident moved to Under Review.', 'Status Updated');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to start review on this incident.', 'Action Failed');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Financials & Quality · Safety Desk"
        title="Quality &"
        accentTitle="Incidents"
        description="Review customer complaints, investigate crew quality disputes, and adjudicate disciplinary resolutions."
        actions={
          <Button
            variant="dark-glass"
            size="sm"
            onClick={() => refetch()}
            loading={isFetching && !isLoading}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            {isFetching ? 'Refreshing…' : 'Refresh'}
          </Button>
        }
      />

      {/* Metric Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard
          title="Total Incidents"
          value={
            data?.statusCounts
              ? data.statusCounts.OPEN +
                data.statusCounts.UNDER_REVIEW +
                data.statusCounts.RESOLVED +
                data.statusCounts.DISMISSED
              : total
          }
          isLoading={isLoading}
          subtitle="Across all categories"
        />

        <KpiCard
          title="Unreviewed (Open)"
          value={
            data?.statusCounts
              ? data.statusCounts.OPEN
              : statusFilter === 'OPEN'
                ? total
                : statusFilter === 'ALL'
                  ? incidents.filter((i) => i.status === 'OPEN').length
                  : '—'
          }
          icon={Clock}
          variant="amber"
          isLoading={isLoading}
          subtitle="Awaiting admin review"
        />

        <KpiCard
          title="Under Review"
          value={
            data?.statusCounts
              ? data.statusCounts.UNDER_REVIEW
              : statusFilter === 'UNDER_REVIEW'
                ? total
                : statusFilter === 'ALL'
                  ? incidents.filter((i) => i.status === 'UNDER_REVIEW').length
                  : '—'
          }
          icon={ShieldAlert}
          variant="blue"
          isLoading={isLoading}
          subtitle="Active inquiry cases"
        />

        <KpiCard
          title="Resolved Cases"
          value={
            data?.statusCounts
              ? data.statusCounts.RESOLVED
              : statusFilter === 'RESOLVED'
                ? total
                : statusFilter === 'ALL'
                  ? incidents.filter((i) => i.status === 'RESOLVED').length
                  : '—'
          }
          icon={CheckCircle2}
          variant="emerald"
          isLoading={isLoading}
          subtitle="Dispute settled"
        />
      </div>

      {/* Filter and Control Bar */}
      <Surface variant="glass" padding="sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <Tabs
            tabs={STATUS_TABS}
            value={statusFilter}
            onChange={handleStatusTabChange}
            ariaLabel="Incident status filter"
            idPrefix="incident-status"
          />

          <div className="flex items-center gap-2 w-full lg:w-64">
            <Filter className="h-3.5 w-3.5 text-[#52645D] shrink-0" />
            <div className="flex-1">
              <Select value={typeFilter} onChange={handleCategoryChange}>
                {INCIDENT_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </div>
      </Surface>

      {/* Incident List Content */}
      <Surface variant="data" className="overflow-hidden">
        {isLoading ? (
          <div className="p-5 space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-28 w-full rounded-2xl" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState
            title="Failed to Load Incident Reports"
            message={error?.message || 'Unable to load incident reports. Please try again.'}
            onRetry={() => refetch()}
            retryLabel="Retry Connection"
          />
        ) : incidents.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="h-5 w-5 text-[#1B744C]" />}
            title="No Incidents Found"
            description={
              statusFilter !== 'ALL' || typeFilter !== 'ALL'
                ? 'No incident disputes match the selected filters. Try broadening your criteria.'
                : 'There are currently no active or filed incident reports in the quality loop.'
            }
            action={
              statusFilter !== 'ALL' || typeFilter !== 'ALL' ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setStatusFilter('ALL');
                    setTypeFilter('ALL');
                    setPage(1);
                  }}
                >
                  Clear All Filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="divide-y divide-[#101817]/[0.07]">
            {incidents.map((inc: IncidentListItem) => {
              const severity = getIncidentSeverity(inc.type);

              return (
                <div
                  key={inc.incidentId}
                  className="p-4 sm:p-5 space-y-3.5 hover:bg-[#EAF2EF]/40 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="font-mono text-[#52645D]">
                          ID: {inc.incidentId.slice(0, 8)}…
                        </span>
                        <span className="text-[#A3B197]">·</span>
                        <span className="font-mono font-bold text-[#101817]">
                          Booking: {inc.bookingCode}
                        </span>
                        <span className="text-[#A3B197]">·</span>
                        <span className="text-[#52645D] font-semibold uppercase">
                          {inc.serviceType.replace('_', ' ')}
                        </span>
                      </div>

                      <h3 className="text-sm font-bold text-[#101817] mt-1">
                        {formatIncidentTypeLabel(inc.type)}
                      </h3>

                      <p className="text-xs text-[#52645D] mt-0.5">
                        Reported by:{' '}
                        <strong className="text-[#101817]">{inc.reportedBy}</strong>
                        <span className="text-[#A3B197] mx-1.5">|</span>
                        <span>Filed: {formatDateTime(inc.createdAt)}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <Badge variant={severityBadgeVariant(inc.type)} size="xs">
                        {severity} SEVERITY
                      </Badge>
                      <Badge variant={STATUS_BADGE[inc.status] ?? 'neutral'} size="xs">
                        {inc.status.replace('_', ' ')}
                      </Badge>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between pt-3 border-t border-[#101817]/[0.06] gap-2.5">
                    <span className="text-[11px] text-[#52645D] tabular-nums">
                      Last updated: {formatDateTime(inc.updatedAt)}
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="secondary"
                        size="xs"
                        onClick={() => setSelectedDetailId(inc.incidentId)}
                        leftIcon={<Eye className="h-3.5 w-3.5" />}
                      >
                        View Details
                      </Button>

                      {inc.status === 'OPEN' && (
                        <>
                          <Button
                            variant="charcoal"
                            size="xs"
                            loading={
                              reviewMutation.isPending &&
                              reviewMutation.variables === inc.incidentId
                            }
                            disabled={reviewMutation.isPending}
                            onClick={(e) => handleQuickReview(e, inc.incidentId)}
                          >
                            Review
                          </Button>
                          <Button
                            variant="secondary"
                            size="xs"
                            onClick={() =>
                              setActiveAction({
                                incident: {
                                  id: inc.incidentId,
                                  bookingCode: inc.bookingCode,
                                  type: inc.type,
                                  reportedBy: inc.reportedBy,
                                },
                                mode: 'DISMISS',
                              })
                            }
                          >
                            Dismiss
                          </Button>
                          <Button
                            variant="success"
                            size="xs"
                            onClick={() =>
                              setActiveAction({
                                incident: {
                                  id: inc.incidentId,
                                  bookingCode: inc.bookingCode,
                                  type: inc.type,
                                  reportedBy: inc.reportedBy,
                                },
                                mode: 'RESOLVE',
                              })
                            }
                          >
                            Resolve &amp; Close
                          </Button>
                        </>
                      )}

                      {inc.status === 'UNDER_REVIEW' && (
                        <>
                          <Button
                            variant="secondary"
                            size="xs"
                            onClick={() =>
                              setActiveAction({
                                incident: {
                                  id: inc.incidentId,
                                  bookingCode: inc.bookingCode,
                                  type: inc.type,
                                  reportedBy: inc.reportedBy,
                                },
                                mode: 'DISMISS',
                              })
                            }
                          >
                            Dismiss
                          </Button>
                          <Button
                            variant="success"
                            size="xs"
                            onClick={() =>
                              setActiveAction({
                                incident: {
                                  id: inc.incidentId,
                                  bookingCode: inc.bookingCode,
                                  type: inc.type,
                                  reportedBy: inc.reportedBy,
                                },
                                mode: 'RESOLVE',
                              })
                            }
                          >
                            Resolve &amp; Close
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={total}
            itemLabel="incidents"
            onPageChange={setPage}
          />
        )}
      </Surface>

      <IncidentDetailModal
        isOpen={Boolean(selectedDetailId)}
        incidentId={selectedDetailId}
        onClose={() => setSelectedDetailId(null)}
        onOpenResolve={(target) => {
          setSelectedDetailId(null);
          setActiveAction({ incident: target, mode: 'RESOLVE' });
        }}
        onOpenDismiss={(target) => {
          setSelectedDetailId(null);
          setActiveAction({ incident: target, mode: 'DISMISS' });
        }}
      />

      <DisputeResolutionModal
        isOpen={Boolean(activeAction)}
        incident={activeAction?.incident || null}
        mode={activeAction?.mode || 'RESOLVE'}
        onClose={() => setActiveAction(null)}
        onSuccess={() => {
          refetch();
        }}
      />
    </div>
  );
}
