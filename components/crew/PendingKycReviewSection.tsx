'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  XCircle,
  FileText,
  ExternalLink,
  Eye,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { apiClient, ApiClientError } from '@/lib/api/client';
import type { CrewServiceFilter, PendingCrew, PendingKycState } from '@/types/crew';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Pagination,
  SearchInput,
  Surface,
  SurfaceHeader,
  SurfaceTitle,
  TableSkeleton,
  useToast,
  type BadgeVariant,
} from '@/components/ui';

const ROLE_FILTERS: readonly CrewServiceFilter[] = ['ALL', 'DRIVER', 'MECHANIC'];
const PAGE_LIMIT = 50;

const KYC_BADGE: Record<string, { label: string; variant: BadgeVariant }> = {
  UNDER_REVIEW: { label: 'UNDER REVIEW', variant: 'cyan' },
  DOCUMENTS_PENDING: { label: 'DOCS SUBMITTED', variant: 'amber' },
  ACTION_REQUIRED: { label: 'ACTION REQUIRED', variant: 'rose' },
  PENDING: { label: 'PENDING', variant: 'neutral' },
  DRAFT: { label: 'DRAFT', variant: 'neutral' },
};

interface PendingKycReviewSectionProps {
  state: PendingKycState;
  onStateChange: (updater: (prev: PendingKycState) => PendingKycState) => void;
}

/** Pending KYC Review workflow connected directly to GET /admin/crew/pending. */
export function PendingKycReviewSection({ state, onStateChange }: PendingKycReviewSectionProps) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [isProcessingId, setIsProcessingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<{ id: string; message: string } | null>(null);

  const {
    data: pendingResponse,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['admin', 'crew', 'pending', state.selectedRole, state.search, state.page],
    queryFn: async () => {
      const res = await apiClient<{ data?: any[]; total?: number; page?: number; limit?: number }>(
        '/admin/crew/pending',
        {
          method: 'GET',
          params: {
            page: state.page,
            limit: PAGE_LIMIT,
            sortOrder: 'desc',
            serviceType: state.selectedRole !== 'ALL' ? state.selectedRole : undefined,
            search: state.search.trim() || undefined,
          },
        }
      );

      const items: PendingCrew[] = Array.isArray(res?.data)
        ? res.data.map((item) => ({
            id: item.id,
            name:
              item.fullName ||
              [item.user?.firstName, item.user?.lastName].filter(Boolean).join(' ') ||
              item.user?.phoneNumber ||
              item.id,
            role: item.serviceType as 'DRIVER' | 'MECHANIC',
            onboardingType:
              item.onboardingType || (item.vendorProfileId ? 'VENDOR_FLEET' : 'FREELANCE'),
            kycStatus: item.kycStatus || 'UNDER_REVIEW',
            phoneNumber: item.user?.phoneNumber || '—',
            createdAt: item.createdAt || new Date().toISOString(),
            documents: Array.isArray(item.documents)
              ? item.documents.map((d: any) => ({
                  type: (d.docType || d.type || 'DOCUMENT').replace(/_/g, ' '),
                  url: `/admin/crew/${item.id}`,
                  verified: d.status === 'ACCEPTED' || d.verificationStatus === 'APPROVED',
                  status: d.status || 'PENDING',
                }))
              : [],
          }))
        : [];

      return {
        items,
        total: typeof res?.total === 'number' ? res.total : items.length,
        page: typeof res?.page === 'number' ? res.page : state.page,
        limit: typeof res?.limit === 'number' ? res.limit : PAGE_LIMIT,
      };
    },
    staleTime: 20_000,
  });

  const crewList = pendingResponse?.items ?? [];
  const totalCount = pendingResponse?.total ?? crewList.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_LIMIT));

  const handleVerify = async (id: string, action: 'APPROVE' | 'REJECT') => {
    setActionError(null);
    setIsProcessingId(id);
    try {
      await apiClient(`/admin/crew/${encodeURIComponent(id)}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED',
          ...(action === 'REJECT' ? { rejectionReason: 'Documents rejected by operations desk.' } : {}),
        }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'crew', 'pending'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard', 'pending-crew'] }),
      ]);
      toast.success(
        action === 'APPROVE' ? 'Crew member approved and activated.' : 'Crew KYC application rejected.'
      );
    } catch (err: unknown) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Unable to update crew KYC status.';
      setActionError({ id, message: msg });
    } finally {
      setIsProcessingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <Surface variant="glass" padding="sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#101817]">Pending KYC Pipeline</h2>
            <p className="text-xs text-[#52645D] mt-0.5">
              Review government IDs, background checks, and certifications before unlocking dispatch.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <SearchInput
              value={state.search}
              onChange={(val) => onStateChange((prev) => ({ ...prev, search: val, page: 1 }))}
              placeholder="Search name, phone, email..."
              containerClassName="w-full sm:w-56"
            />

            <div className="flex items-center gap-1 p-1 bg-white/80 border border-[#101817]/10 rounded-xl">
              {ROLE_FILTERS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => onStateChange((prev) => ({ ...prev, selectedRole: r, page: 1 }))}
                  className={`px-3 py-1.5 rounded-lg text-xs leading-[1.4] font-semibold transition-[background-color,color,box-shadow] duration-150 ${
                    state.selectedRole === r
                      ? 'bg-[#101817] text-[#D5E24A] shadow-xs'
                      : 'text-[#52645D] hover:text-[#101817] hover:bg-[#EAF2EF]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <Button
              variant="secondary"
              size="sm"
              loading={isFetching && !isLoading}
              onClick={() => refetch()}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Refresh
            </Button>
          </div>
        </div>
      </Surface>

      {actionError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#E99A35]/40 bg-[#E99A35]/14 p-4 text-xs text-[#93550B]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 text-[#93550B] shrink-0 mt-0.5" />
            <span className="font-medium">{actionError.message}</span>
          </div>
          <Link
            href={`/admin/crew/${actionError.id}`}
            className="shrink-0 ob-clay-btn-lime inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold"
          >
            <Eye className="h-3.5 w-3.5" />
            Review Documents
          </Link>
        </div>
      )}

      <Surface variant="data" className="overflow-hidden">
        <SurfaceHeader>
          <div className="flex items-center gap-2">
            <SurfaceTitle>Verification Queue</SurfaceTitle>
            <Badge variant="amber" size="xs" className="tabular-nums">
              {totalCount} pending
            </Badge>
          </div>
        </SurfaceHeader>

        {isLoading ? (
          <TableSkeleton rows={4} cols={5} />
        ) : isError ? (
          <ErrorState
            title="Failed to load pending KYC pipeline"
            message={error instanceof Error ? error.message : 'Unable to retrieve pending crew.'}
            onRetry={() => refetch()}
          />
        ) : crewList.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck className="h-5 w-5 text-[#1B744C]" />}
            title="No pending crew verifications"
            description="No onboarding applications currently match this category or search query."
          />
        ) : (
          <div className="divide-y divide-[#101817]/[0.07]">
            {crewList.map((crew) => {
              const badge = KYC_BADGE[crew.kycStatus || 'UNDER_REVIEW'] ?? {
                label: (crew.kycStatus || 'PENDING').replace(/_/g, ' '),
                variant: 'neutral' as BadgeVariant,
              };
              const isBusy = isProcessingId === crew.id;

              return (
                <div
                  key={crew.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#EAF2EF]/45 transition-colors"
                >
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/admin/crew/${crew.id}`}
                        className="text-sm font-bold text-[#101817] hover:text-[#1B744C] hover:underline"
                      >
                        {crew.name}
                      </Link>
                      <Badge variant={crew.role === 'DRIVER' ? 'lime' : 'amber'} size="xs">
                        {crew.role}
                      </Badge>
                      <Badge variant="neutral" size="xs">
                        {crew.onboardingType}
                      </Badge>
                      <Badge variant={badge.variant} size="xs">
                        {badge.label}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#52645D] font-mono">
                      Phone: {crew.phoneNumber} · ID: {crew.id}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {crew.documents.length === 0 ? (
                        <span className="text-[11px] text-[#93550B] font-semibold">
                          No documents uploaded yet
                        </span>
                      ) : (
                        crew.documents.map((doc, idx) => (
                          <Link
                            key={idx}
                            href={`/admin/crew/${crew.id}`}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                              doc.status === 'ACCEPTED'
                                ? 'bg-[#1B744C]/12 border-[#1B744C]/28 text-[#1B744C] hover:bg-[#1B744C]/20'
                                : doc.status === 'REJECTED'
                                  ? 'bg-[#C83731]/12 border-[#C83731]/28 text-[#C83731] hover:bg-[#C83731]/20'
                                  : 'bg-[#EAF2EF] hover:bg-[#DCE8E1] border-[#101817]/12 text-[#101817]'
                            }`}
                            title="Click to inspect this document"
                          >
                            <FileText className="h-3 w-3 shrink-0" />
                            <span>{doc.type}</span>
                            <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                          </Link>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      href={`/admin/crew/${crew.id}`}
                      className="h-8 px-3 rounded-xl bg-white border border-[#101817]/14 text-xs font-semibold text-[#101817] hover:bg-[#EAF2EF] inline-flex items-center gap-1.5 shadow-2xs transition-colors"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#52645D]" />
                      <span>Inspect</span>
                    </Link>
                    <Button
                      variant="success"
                      size="sm"
                      loading={isBusy}
                      disabled={isBusy}
                      onClick={() => handleVerify(crew.id, 'APPROVE')}
                      leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                    >
                      Verify &amp; Activate
                    </Button>
                    <Button
                      variant="outline-danger"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => handleVerify(crew.id, 'REJECT')}
                      leftIcon={<XCircle className="h-3.5 w-3.5" />}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!isLoading && !isError && totalPages > 1 && (
          <Pagination
            page={state.page}
            totalPages={totalPages}
            totalItems={totalCount}
            itemLabel="pending crew"
            onPageChange={(nextPage) => onStateChange((prev) => ({ ...prev, page: nextPage }))}
          />
        )}
      </Surface>
    </div>
  );
}
