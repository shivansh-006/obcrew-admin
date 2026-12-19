'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  XCircle,
  FileText,
  ExternalLink,
  Loader2,
  Eye,
  Search,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import { apiClient, ApiClientError } from '@/lib/api/client';
import type { CrewServiceFilter, PendingCrew, PendingKycState } from '@/types/crew';

const ROLE_FILTERS: readonly CrewServiceFilter[] = ['ALL', 'DRIVER', 'MECHANIC'];
const PAGE_LIMIT = 50;

const KYC_BADGE: Record<string, { label: string; cls: string }> = {
  UNDER_REVIEW: {
    label: 'UNDER REVIEW',
    cls: 'bg-[#D0DDD4]/70 text-[#2A2720] border-[#A3B197]',
  },
  DOCUMENTS_PENDING: {
    label: 'DOCS SUBMITTED / PENDING',
    cls: 'bg-[#E99A35]/15 text-[#B57018] border-[#E99A35]/35',
  },
  ACTION_REQUIRED: {
    label: 'ACTION REQUIRED',
    cls: 'bg-[#D94B45]/12 text-[#D94B45] border-[#D94B45]/30',
  },
  PENDING: {
    label: 'PENDING',
    cls: 'bg-[#EAF2EF] text-[#78857F] border-[#A3B197]/50',
  },
  DRAFT: {
    label: 'DRAFT',
    cls: 'bg-[#EAF2EF] text-[#78857F] border-[#A3B197]/50',
  },
};

interface PendingKycReviewSectionProps {
  state: PendingKycState;
  onStateChange: (updater: (prev: PendingKycState) => PendingKycState) => void;
}

/** Pending KYC Review workflow connected directly to GET /admin/crew/pending. */
export function PendingKycReviewSection({ state, onStateChange }: PendingKycReviewSectionProps) {
  const queryClient = useQueryClient();
  const [isProcessingId, setIsProcessingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<{ id: string; message: string } | null>(null);

  const {
    data: pendingResponse,
    isLoading,
    isError,
    error,
    refetch,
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
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className={`${microgrammaBold.className} text-base font-bold text-[#2A2720] tracking-wide`}>
            Pending KYC Review
          </h2>
          <p className="text-xs text-[#78857F] mt-1">
            Review government IDs, background checks, and certifications before unlocking dispatch.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-[#78857F] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={state.search}
              onChange={(e) => onStateChange((prev) => ({ ...prev, search: e.target.value, page: 1 }))}
              placeholder="Search name, phone, email..."
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-[#A3B197]/60 text-[#263431] placeholder:text-[#78857F] rounded-lg outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/40 w-56"
            />
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 p-1 bg-white border border-[#A3B197]/50 rounded-lg self-start sm:self-auto">
            {ROLE_FILTERS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onStateChange((prev) => ({ ...prev, selectedRole: r, page: 1 }))}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                  state.selectedRole === r
                    ? 'bg-[#101817] text-[#D5E24A] shadow-sm'
                    : 'text-[#78857F] hover:text-[#2A2720] hover:bg-[#EAF2EF]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#A3B197]/50 bg-white text-xs font-semibold text-[#263431] hover:bg-[#EAF2EF]"
            title="Refresh pending list"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#E99A35]/35 bg-[#E99A35]/12 p-3.5 text-xs text-[#B57018]"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-[#B57018] shrink-0 mt-0.5" />
            <span>{actionError.message}</span>
          </div>
          <Link
            href={`/admin/crew/${actionError.id}`}
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#D5E24A] text-[#2A2720] font-semibold hover:bg-[#C6D43B]"
          >
            <Eye className="h-3 w-3" />
            Review Documents
          </Link>
        </div>
      )}

      {/* Verification Table */}
      <div className="bg-white rounded-xl border border-[#A3B197]/45 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-[#A3B197]/30 flex items-center justify-between">
          <span className="text-xs font-bold text-[#2A2720]">
            Pending Review Pipeline ({totalCount})
          </span>
          <span className="text-[11px] text-[#78857F]">Endpoint: GET /admin/crew/pending</span>
        </div>

        {isLoading ? (
          <div className="p-8 flex items-center justify-center gap-2 text-xs text-[#78857F]">
            <Loader2 className="h-4 w-4 animate-spin text-[#2A2720]" />
            <span>Loading pending KYC pipeline...</span>
          </div>
        ) : isError ? (
          <div className="p-8 text-center space-y-2">
            <p className="text-xs font-semibold text-[#D94B45]">
              {error instanceof Error ? error.message : 'Failed to load pending KYC pipeline.'}
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D94B45]/35 text-xs font-semibold text-[#C03D37] hover:bg-[#D94B45]/10"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Retry
            </button>
          </div>
        ) : crewList.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#78857F]">
            No pending crew verifications in this category.
          </div>
        ) : (
          <div className="divide-y divide-[#A3B197]/25">
            {crewList.map((crew) => {
              const badge = KYC_BADGE[crew.kycStatus || 'UNDER_REVIEW'] ?? {
                label: (crew.kycStatus || 'PENDING').replace(/_/g, ' '),
                cls: 'bg-[#EAF2EF] text-[#78857F] border-[#A3B197]/50',
              };
              return (
                <div
                  key={crew.id}
                  className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#EAF2EF]/45 transition-colors"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/admin/crew/${crew.id}`}
                        className="text-sm font-bold text-[#2A2720] hover:text-[#23865A] hover:underline"
                      >
                        {crew.name}
                      </Link>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          crew.role === 'DRIVER'
                            ? 'bg-[#D5E24A]/35 text-[#2A2720] border border-[#D5E24A]'
                            : 'bg-[#E99A35]/15 text-[#B57018] border border-[#E99A35]/35'
                        }`}
                      >
                        {crew.role}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#EAF2EF] text-[#263431]">
                        {crew.onboardingType}
                      </span>
                      <span className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </div>
                    <p className="text-xs text-[#78857F]">
                      Phone: {crew.phoneNumber} · ID: {crew.id}
                    </p>

                    {/* Document badges */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {crew.documents.length === 0 ? (
                        <span className="text-[11px] text-[#B57018] font-medium">
                          No documents uploaded yet
                        </span>
                      ) : (
                        crew.documents.map((doc, idx) => (
                          <Link
                            key={idx}
                            href={`/admin/crew/${crew.id}`}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-medium transition-colors ${
                              doc.status === 'ACCEPTED'
                                ? 'bg-[#23865A]/12 border-[#23865A]/30 text-[#23865A] hover:bg-[#23865A]/20'
                                : doc.status === 'REJECTED'
                                  ? 'bg-[#D94B45]/12 border-[#D94B45]/30 text-[#D94B45] hover:bg-[#D94B45]/20'
                                  : 'bg-[#EAF2EF] hover:bg-[#D0DDD4] border-[#A3B197]/50 text-[#263431]'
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

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 self-start md:self-center">
                    <Link
                      href={`/admin/crew/${crew.id}`}
                      className="px-3 py-2 rounded-lg bg-[#EAF2EF] hover:bg-[#D0DDD4] border border-[#A3B197]/50 text-[#263431] text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#78857F]" />
                      <span>Inspect</span>
                    </Link>
                    <button
                      type="button"
                      disabled={isProcessingId === crew.id}
                      onClick={() => handleVerify(crew.id, 'APPROVE')}
                      className="px-3.5 py-2 rounded-lg bg-[#23865A] hover:bg-[#1C6D49] text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm disabled:opacity-50"
                    >
                      {isProcessingId === crew.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      <span>Verify & Activate</span>
                    </button>
                    <button
                      type="button"
                      disabled={isProcessingId === crew.id}
                      onClick={() => handleVerify(crew.id, 'REJECT')}
                      className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#D94B45]/10 text-[#D94B45] border border-[#D94B45]/35 text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      {isProcessingId === crew.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!isLoading && !isError && totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#A3B197]/30 px-4 py-3">
            <p className="text-xs text-[#78857F]">
              Page {state.page} of {totalPages} · {totalCount} pending crew
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={state.page <= 1}
                onClick={() => onStateChange((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                className="rounded-lg border border-[#A3B197]/50 bg-white p-2 text-[#263431] hover:bg-[#EAF2EF] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={state.page >= totalPages}
                onClick={() => onStateChange((prev) => ({ ...prev, page: prev.page + 1 }))}
                className="rounded-lg border border-[#A3B197]/50 bg-white p-2 text-[#263431] hover:bg-[#EAF2EF] disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
