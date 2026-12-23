'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  FileText,
  Eye,
  Lock,
  Loader2,
  Landmark,
  AlertTriangle,
  Zap,
} from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import { CrewErrorState } from '@/components/crew/CrewErrorState';
import {
  DocumentViewerModal,
  REJECTION_REASON_PRESETS,
} from '@/components/crew/DocumentViewerModal';
import { formatDateTime } from '@/lib/utils';
import {
  getCrewDetails,
  reviewDocument,
  verifyCrew,
  type CrewDetails,
  type CrewDocument,
  type DocReviewStatus,
  type DocumentType,
  type KycStatus,
} from '@/lib/crew-api';

const DOC_STATUS_STYLE: Record<DocReviewStatus, string> = {
  PENDING: 'bg-[#EAF2EF] text-[#4C5E57] border-[#A3B197]/50',
  ACCEPTED: 'bg-[#23865A]/12 text-[#1B744C] border-[#23865A]/30',
  REJECTED: 'bg-[#D94B45]/12 text-[#C83731] border-[#D94B45]/30',
  ACTION_REQUIRED: 'bg-[#E99A35]/15 text-[#9A5B0E] border-[#E99A35]/35',
};

const KYC_STATUS_STYLE: Record<KycStatus, string> = {
  PENDING: 'bg-[#EAF2EF] text-[#4C5E57] border-[#A3B197]/50',
  DRAFT: 'bg-[#EAF2EF] text-[#4C5E57] border-[#A3B197]/50',
  DOCUMENTS_PENDING: 'bg-[#EAF2EF] text-[#4C5E57] border-[#A3B197]/50',
  UNDER_REVIEW: 'bg-[#D0DDD4]/70 text-[#101817] border-[#A3B197]',
  ACTION_REQUIRED: 'bg-[#E99A35]/15 text-[#9A5B0E] border-[#E99A35]/35',
  APPROVED: 'bg-[#23865A]/12 text-[#1B744C] border-[#23865A]/30',
  REJECTED: 'bg-[#D94B45]/12 text-[#C83731] border-[#D94B45]/30',
};

const rejectSchema = z.object({
  rejectionReason: z.string().trim().min(1, 'Please enter a reason for rejecting this document.'),
});

type RejectForm = z.infer<typeof rejectSchema>;

function formatLabel(value: string) {
  return value.replace(/_/g, ' ');
}

function invalidateCrewQueries(queryClient: ReturnType<typeof useQueryClient>, crewId: string) {
  queryClient.invalidateQueries({ queryKey: ['crew', 'details', crewId] });
  queryClient.invalidateQueries({ queryKey: ['admin', 'crew', 'pending'] });
  queryClient.invalidateQueries({ queryKey: ['dashboard', 'pending-crew'] });
}

function DocumentRow({
  crewId,
  doc,
  onView,
}: {
  crewId: string;
  doc: CrewDocument;
  onView: (doc: CrewDocument) => void;
}) {
  const queryClient = useQueryClient();
  const [showReject, setShowReject] = useState(false);
  const [confirmAccept, setConfirmAccept] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const form = useForm<RejectForm>({
    resolver: zodResolver(rejectSchema),
    defaultValues: { rejectionReason: '' },
  });

  const mutation = useMutation({
    mutationFn: (body: { status: 'ACCEPTED' | 'REJECTED'; rejectionReason?: string }) =>
      reviewDocument(crewId, doc.id, body),
    onSuccess: (_data, body) => {
      setSuccessMsg(body.status === 'ACCEPTED' ? 'Document accepted.' : 'Document rejected.');
      setConfirmAccept(false);
      setShowReject(false);
      form.reset();
      invalidateCrewQueries(queryClient, crewId);
    },
  });

  const canReview = !doc.isLocked && doc.status !== 'ACCEPTED';

  const handleAccept = () => {
    setSuccessMsg('');
    mutation.mutate({ status: 'ACCEPTED' });
  };

  const handleReject = form.handleSubmit((values) => {
    setSuccessMsg('');
    mutation.mutate({ status: 'REJECTED', rejectionReason: values.rejectionReason.trim() });
  });

  return (
    <div className="p-5 space-y-3">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <FileText className="h-4 w-4 text-[#4C5E57]" />
            <span className="text-sm font-bold text-[#101817]">{formatLabel(doc.docType)}</span>
            <span
              className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${DOC_STATUS_STYLE[doc.status]}`}
            >
              {formatLabel(doc.status)}
            </span>
            {doc.isLocked && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#4C5E57]">
                <Lock className="h-3 w-3" />
                Locked
              </span>
            )}
          </div>
          <p className="text-xs text-[#4C5E57]">Uploaded {formatDateTime(doc.createdAt)}</p>
          {doc.rejectionReason && (
            <p className="text-xs text-[#C83731]">Reason: {doc.rejectionReason}</p>
          )}
        </div>

        <div className="flex items-center gap-2 self-start md:self-center">
          <button
            type="button"
            onClick={() => onView(doc)}
            className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#EAF2EF] text-[#101817] border border-[#A3B197]/50 text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Review</span>
          </button>

          {canReview && (
            <>
              <button
                type="button"
                onClick={() => {
                  setSuccessMsg('');
                  mutation.reset();
                  setShowReject(false);
                  setConfirmAccept((v) => !v);
                }}
                disabled={mutation.isPending}
                className="px-3.5 py-2 rounded-lg bg-[#23865A] hover:bg-[#1C6D49] text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm disabled:opacity-50"
              >
                {mutation.isPending && mutation.variables?.status === 'ACCEPTED' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                <span>Accept</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSuccessMsg('');
                  mutation.reset();
                  setConfirmAccept(false);
                  setShowReject((v) => !v);
                }}
                disabled={mutation.isPending}
                className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#D94B45]/10 text-[#C83731] border border-[#D94B45]/35 text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <XCircle className="h-3.5 w-3.5" />
                <span>Reject</span>
              </button>
            </>
          )}
        </div>
      </div>

      {confirmAccept && canReview && (
        <div className="rounded-lg border border-[#23865A]/30 bg-[#23865A]/10 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[#101817]">
            Accept this document? It will be locked and can&apos;t be changed.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAccept}
              disabled={mutation.isPending}
              className="px-3 py-1.5 rounded-lg bg-[#23865A] hover:bg-[#1C6D49] text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
            >
              {mutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Confirm accept
            </button>
            <button
              type="button"
              onClick={() => setConfirmAccept(false)}
              disabled={mutation.isPending}
              className="px-3 py-1.5 rounded-lg border border-[#A3B197]/50 bg-white text-xs font-semibold text-[#101817]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {showReject && canReview && (
        <form onSubmit={handleReject} className="rounded-lg border border-[#D94B45]/30 bg-[#D94B45]/10 p-3 space-y-2.5">
          <label htmlFor={`reason-${doc.id}`} className="text-xs font-semibold text-[#101817] block">
            Reason for rejection (sent to the crew app)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {REJECTION_REASON_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => form.setValue('rejectionReason', preset, { shouldValidate: true })}
                className="px-2.5 py-1 rounded-full bg-white border border-[#D94B45]/35 hover:bg-[#FEE2E2] text-[10.5px] font-semibold text-[#263431]"
              >
                {preset}
              </button>
            ))}
          </div>
          <textarea
            id={`reason-${doc.id}`}
            rows={2}
            {...form.register('rejectionReason')}
            placeholder="e.g. Image is blurry, please upload a clear photo."
            className="w-full px-3 py-2 rounded-lg border border-[#A3B197]/60 bg-white text-xs text-[#101817] outline-none focus:border-[#D94B45]"
          />
          {form.formState.errors.rejectionReason && (
            <p className="text-[11px] text-[#C83731]">{form.formState.errors.rejectionReason.message}</p>
          )}
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={mutation.isPending}
              className="px-3 py-1.5 rounded-lg bg-[#D94B45] hover:bg-[#C03D37] text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
            >
              {mutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Confirm reject
            </button>
            <button
              type="button"
              onClick={() => {
                setShowReject(false);
                form.reset();
              }}
              disabled={mutation.isPending}
              className="px-3 py-1.5 rounded-lg border border-[#A3B197]/50 bg-white text-xs font-semibold text-[#101817]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {mutation.isError && <CrewErrorState error={mutation.error} variant="inline" />}
      {successMsg && <p className="text-xs font-medium text-[#1B744C]">{successMsg}</p>}
    </div>
  );
}

function ReadinessChecklist({
  crew,
  onFastApprove,
  isFastApproving,
  fastApproveError,
  fastApproveSuccess,
}: {
  crew: CrewDetails;
  onFastApprove: () => void;
  isFastApproving: boolean;
  fastApproveError: string | null;
  fastApproveSuccess: string | null;
}) {
  const summary = crew.verificationSummary;
  const requiredDocs: DocumentType[] =
    summary?.requiredDocuments ??
    (crew.serviceType === 'DRIVER'
      ? ['AADHAAR', 'PROFILE_PHOTO', 'DRIVING_LICENSE']
      : ['AADHAAR', 'PROFILE_PHOTO', 'SKILL_CERTIFICATE']);

  const bankComplete =
    summary?.bankDetailsComplete ??
    Boolean(crew.bankAccountMasked && crew.bankAccountName && crew.bankIfscCode);

  const canDecide =
    ['UNDER_REVIEW', 'PENDING', 'DOCUMENTS_PENDING', 'ACTION_REQUIRED'].includes(
      crew.kycStatus
    ) ||
    (crew.kycStatus === 'DRAFT' && crew.documents.length > 0);

  const getSlotStatus = (slot: DocumentType): 'ACCEPTED' | 'PENDING' | 'REJECTED' | 'MISSING' => {
    const match = crew.documents.find((d) =>
      slot === 'SKILL_CERTIFICATE'
        ? d.docType === 'SKILL_CERTIFICATE' || d.docType === 'TRADE_SKILL_CERTIFICATE'
        : d.docType === slot
    );
    if (!match) return 'MISSING';
    if (match.status === 'ACCEPTED') return 'ACCEPTED';
    if (match.status === 'REJECTED' || match.status === 'ACTION_REQUIRED') return 'REJECTED';
    return 'PENDING';
  };

  const canFastApprove = Boolean(
    canDecide &&
      (summary?.readyForApproval ??
        (bankComplete &&
          requiredDocs.every((slot) => {
            const s = getSlotStatus(slot);
            return s === 'ACCEPTED' || s === 'PENDING';
          })))
  );

  return (
    <div className="ob-glass-surface rounded-2xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xs font-bold text-[#101817] uppercase tracking-wider">
            Verification Readiness
          </h2>
          <p className="text-[11px] text-[#4C5E57] mt-0.5">
            Required documents and payout bank details must all pass before approval.
          </p>
        </div>

        {canDecide && (
          <button
            type="button"
            onClick={onFastApprove}
            disabled={!canFastApprove || isFastApproving}
            className="px-4 py-2 rounded-xl bg-[#101817] hover:bg-[#1E2B29] text-[#D5E24A] text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
          >
            {isFastApproving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Zap className="h-3.5 w-3.5" />
            )}
            <span>{isFastApproving ? 'Approving…' : 'Accept All & Verify'}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {requiredDocs.map((slot) => {
          const st = getSlotStatus(slot);
          const style =
            st === 'ACCEPTED'
              ? 'border-[#23865A]/30 bg-[#23865A]/10 text-[#1B744C]'
              : st === 'PENDING'
                ? 'border-[#E99A35]/35 bg-[#E99A35]/10 text-[#9A5B0E]'
                : 'border-[#D94B45]/30 bg-[#D94B45]/10 text-[#C83731]';
          return (
            <div key={slot} className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 ${style}`}>
              <span className="text-[11px] font-bold truncate">{formatLabel(slot)}</span>
              <span className="text-[10px] font-bold uppercase shrink-0">{st}</span>
            </div>
          );
        })}

        <div
          className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 ${
            bankComplete
              ? 'border-[#23865A]/30 bg-[#23865A]/10 text-[#1B744C]'
              : 'border-[#D94B45]/30 bg-[#D94B45]/10 text-[#C83731]'
          }`}
        >
          <span className="text-[11px] font-bold inline-flex items-center gap-1.5">
            <Landmark className="h-3.5 w-3.5" />
            Bank Details
          </span>
          <span className="text-[10px] font-bold uppercase shrink-0">
            {bankComplete ? 'READY' : 'MISSING'}
          </span>
        </div>
      </div>

      {!bankComplete && (
        <div className="rounded-xl border border-[#D94B45]/30 bg-[#FEF2F2] px-3.5 py-2.5 text-[11px] text-[#C83731] flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            Bank details are incomplete — approval is blocked until the partner adds account holder name, account number, and IFSC in the app.
          </span>
        </div>
      )}

      {fastApproveError && (
        <p className="text-xs font-medium text-[#C83731]">{fastApproveError}</p>
      )}
      {fastApproveSuccess && (
        <p className="text-xs font-medium text-[#1B744C]">{fastApproveSuccess}</p>
      )}
    </div>
  );
}

function FinalDecisionCard({ crew }: { crew: CrewDetails }) {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<'idle' | 'confirmApprove' | 'reject'>('idle');
  const [successMsg, setSuccessMsg] = useState('');

  const form = useForm<RejectForm>({
    resolver: zodResolver(rejectSchema),
    defaultValues: { rejectionReason: '' },
  });

  const mutation = useMutation({
    mutationFn: (body: { status: 'APPROVED' | 'REJECTED'; rejectionReason?: string }) =>
      verifyCrew(crew.id, body),
    onSuccess: (_data, body) => {
      setSuccessMsg(body.status === 'APPROVED' ? 'Crew approved and activated.' : 'Crew KYC rejected.');
      setMode('idle');
      form.reset();
      invalidateCrewQueries(queryClient, crew.id);
    },
  });

  const canDecide =
    ['UNDER_REVIEW', 'PENDING', 'DOCUMENTS_PENDING', 'ACTION_REQUIRED'].includes(
      crew.kycStatus
    ) ||
    (crew.kycStatus === 'DRAFT' && crew.documents.length > 0);

  const openMode = (next: 'confirmApprove' | 'reject') => {
    setSuccessMsg('');
    mutation.reset();
    setMode((current) => (current === next ? 'idle' : next));
  };

  const handleReject = form.handleSubmit((values) => {
    mutation.mutate({ status: 'REJECTED', rejectionReason: values.rejectionReason.trim() });
  });

  return (
    <div className="ob-glass-surface rounded-2xl overflow-hidden">
      <div className="p-4 border-b border-[#A3B197]/30 flex items-center justify-between">
        <span className="text-xs font-bold text-[#101817]">Final KYC decision</span>
      </div>

      <div className="p-5 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <p className="text-xs text-[#4C5E57]">
            {canDecide
              ? 'Accept all required documents and verify bank details first, then approve or reject.'
              : `Decision already made: ${formatLabel(crew.kycStatus)}.`}
          </p>
          <div className="flex items-center gap-2 self-start md:self-center">
            <button
              type="button"
              onClick={() => openMode('confirmApprove')}
              disabled={!canDecide || mutation.isPending}
              className="px-3.5 py-2 rounded-lg bg-[#23865A] hover:bg-[#1C6D49] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Verify & Activate</span>
            </button>
            <button
              type="button"
              onClick={() => openMode('reject')}
              disabled={!canDecide || mutation.isPending}
              className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#D94B45]/10 text-[#C83731] border border-[#D94B45]/35 text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
            >
              <XCircle className="h-3.5 w-3.5" />
              <span>Reject</span>
            </button>
          </div>
        </div>

        {mode === 'confirmApprove' && canDecide && (
          <div className="rounded-lg border border-[#23865A]/30 bg-[#23865A]/10 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#101817]">Approve and activate this crew member?</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => mutation.mutate({ status: 'APPROVED' })}
                disabled={mutation.isPending}
                className="px-3 py-1.5 rounded-lg bg-[#23865A] hover:bg-[#1C6D49] text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                {mutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Confirm approve
              </button>
              <button
                type="button"
                onClick={() => setMode('idle')}
                disabled={mutation.isPending}
                className="px-3 py-1.5 rounded-lg border border-[#A3B197]/50 bg-white text-xs font-semibold text-[#101817]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {mode === 'reject' && canDecide && (
          <form onSubmit={handleReject} className="rounded-lg border border-[#D94B45]/30 bg-[#D94B45]/10 p-3 space-y-2.5">
            <label htmlFor="crew-reject-reason" className="text-xs font-semibold text-[#101817] block">
              Reason for rejecting this crew member (sent to the crew app)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {REJECTION_REASON_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => form.setValue('rejectionReason', preset, { shouldValidate: true })}
                  className="px-2.5 py-1 rounded-full bg-white border border-[#D94B45]/35 hover:bg-[#FEE2E2] text-[10.5px] font-semibold text-[#263431]"
                >
                  {preset}
                </button>
              ))}
            </div>
            <textarea
              id="crew-reject-reason"
              rows={2}
              {...form.register('rejectionReason')}
              placeholder="e.g. Documents do not match the applicant's details."
              className="w-full px-3 py-2 rounded-lg border border-[#A3B197]/60 bg-white text-xs text-[#101817] outline-none focus:border-[#D94B45]"
            />
            {form.formState.errors.rejectionReason && (
              <p className="text-[11px] text-[#C83731]">{form.formState.errors.rejectionReason.message}</p>
            )}
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={mutation.isPending}
                className="px-3 py-1.5 rounded-lg bg-[#D94B45] hover:bg-[#C03D37] text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                {mutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Confirm reject
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('idle');
                  form.reset();
                }}
                disabled={mutation.isPending}
                className="px-3 py-1.5 rounded-lg border border-[#A3B197]/50 bg-white text-xs font-semibold text-[#101817]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {mutation.isError && <CrewErrorState error={mutation.error} variant="inline" />}
        {successMsg && <p className="text-xs font-medium text-[#1B744C]">{successMsg}</p>}
      </div>
    </div>
  );
}

export default function CrewDetailPage() {
  const params = useParams<{ id: string }>();
  const crewId = params.id;
  const queryClient = useQueryClient();
  const [viewDoc, setViewDoc] = useState<CrewDocument | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [isModalReviewing, setIsModalReviewing] = useState(false);
  const [isFastApproving, setIsFastApproving] = useState(false);
  const [fastApproveError, setFastApproveError] = useState<string | null>(null);
  const [fastApproveSuccess, setFastApproveSuccess] = useState<string | null>(null);

  const { data: crew, isPending, isError, error, refetch } = useQuery({
    queryKey: ['crew', 'details', crewId],
    queryFn: () => getCrewDetails(crewId),
    enabled: !!crewId,
  });

  const activeDoc =
    viewDoc && crew ? crew.documents.find((d) => d.id === viewDoc.id) ?? viewDoc : null;
  const profilePhotoDoc =
    crew?.documents.find((d) => d.docType === 'PROFILE_PHOTO') ?? null;

  const advanceOrClose = (currentDocId: string) => {
    if (!crew) {
      setViewDoc(null);
      return;
    }
    const idx = crew.documents.findIndex((d) => d.id === currentDocId);
    const nextPending = crew.documents
      .slice(idx + 1)
      .find((d) => !d.isLocked && d.status !== 'ACCEPTED');
    const anyPending =
      nextPending ?? crew.documents.find((d) => d.id !== currentDocId && !d.isLocked && d.status !== 'ACCEPTED');
    setViewDoc(anyPending ?? null);
  };

  const handleModalAccept = async (doc: CrewDocument) => {
    setModalError(null);
    setIsModalReviewing(true);
    try {
      await reviewDocument(crewId, doc.id, { status: 'ACCEPTED' });
      invalidateCrewQueries(queryClient, crewId);
      advanceOrClose(doc.id);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Failed to accept document.');
    } finally {
      setIsModalReviewing(false);
    }
  };

  const handleModalReject = async (doc: CrewDocument, reason: string) => {
    setModalError(null);
    setIsModalReviewing(true);
    try {
      await reviewDocument(crewId, doc.id, { status: 'REJECTED', rejectionReason: reason });
      invalidateCrewQueries(queryClient, crewId);
      advanceOrClose(doc.id);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Failed to reject document.');
    } finally {
      setIsModalReviewing(false);
    }
  };

  const handleFastApprove = async () => {
    if (!crew) return;
    setFastApproveError(null);
    setFastApproveSuccess(null);
    setIsFastApproving(true);
    try {
      const pendingDocs = crew.documents.filter((d) => !d.isLocked && d.status !== 'ACCEPTED');
      for (const doc of pendingDocs) {
        await reviewDocument(crew.id, doc.id, { status: 'ACCEPTED' });
      }
      await verifyCrew(crew.id, { status: 'APPROVED' });
      invalidateCrewQueries(queryClient, crew.id);
      setFastApproveSuccess('All documents accepted and crew approved.');
    } catch (err) {
      invalidateCrewQueries(queryClient, crew.id);
      setFastApproveError(
        err instanceof Error ? err.message : 'Could not complete fast approval.'
      );
    } finally {
      setIsFastApproving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        href="/admin/crew"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4C5E57] hover:text-[#101817]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to crew list
      </Link>

      {isPending ? (
        <div className="ob-glass-surface rounded-2xl p-10 flex items-center justify-center gap-2 text-xs text-[#4C5E57]">
          <Loader2 className="h-4 w-4 animate-spin text-[#101817]" />
          Loading crew details…
        </div>
      ) : isError ? (
        <div className="ob-glass-surface rounded-2xl">
          <CrewErrorState
            error={error}
            onRetry={() => refetch()}
            notFoundText="Crew member not found."
            showBackToList
          />
        </div>
      ) : (
        <>
          {/* Profile + Bank Details */}
          <div className="ob-glass-surface rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className={`${microgrammaBold.className} text-xl font-bold text-[#101817] tracking-wide`}>
                {crew.fullName || 'Unnamed crew'}
              </h1>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                  crew.serviceType === 'DRIVER'
                    ? 'bg-[#D5E24A]/35 text-[#101817] border border-[#D5E24A]'
                    : 'bg-[#E99A35]/15 text-[#9A5B0E] border border-[#E99A35]/35'
                }`}
              >
                {crew.serviceType === 'MECHANIC' ? 'Mechanic' : 'Driver'}
              </span>
              <span
                className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${KYC_STATUS_STYLE[crew.kycStatus]}`}
              >
                {formatLabel(crew.kycStatus)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div>
                <p className="text-[#4C5E57] font-semibold uppercase text-[10px] tracking-wider">Phone</p>
                <p className="text-[#101817] mt-0.5">{crew.user?.phoneNumber || '—'}</p>
              </div>
              <div>
                <p className="text-[#4C5E57] font-semibold uppercase text-[10px] tracking-wider">Email</p>
                <p className="text-[#101817] mt-0.5">{crew.user?.email || '—'}</p>
              </div>
              <div>
                <p className="text-[#4C5E57] font-semibold uppercase text-[10px] tracking-wider">Account</p>
                <p className="text-[#101817] mt-0.5">{crew.user?.isActive ? 'Active' : 'Inactive'}</p>
              </div>
              <div>
                <p className="text-[#4C5E57] font-semibold uppercase text-[10px] tracking-wider">Submitted</p>
                <p className="text-[#101817] mt-0.5">
                  {crew.submittedAt ? formatDateTime(crew.submittedAt) : '—'}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#A3B197]/30 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <p className="text-[#4C5E57] font-semibold uppercase text-[10px] tracking-wider">
                  Bank Account Holder
                </p>
                <p className="text-[#101817] mt-0.5 font-medium">
                  {crew.bankAccountName || 'Not provided'}
                </p>
              </div>
              <div>
                <p className="text-[#4C5E57] font-semibold uppercase text-[10px] tracking-wider">
                  Bank Account (Masked)
                </p>
                <p className="text-[#101817] mt-0.5 font-mono">
                  {crew.bankAccountMasked || 'Not provided'}
                </p>
              </div>
              <div>
                <p className="text-[#4C5E57] font-semibold uppercase text-[10px] tracking-wider">
                  IFSC Code
                </p>
                <p className="text-[#101817] mt-0.5 font-mono">
                  {crew.bankIfscCode || 'Not provided'}
                </p>
              </div>
            </div>
          </div>

          {/* Readiness Checklist + One-click Fast Approve */}
          <ReadinessChecklist
            crew={crew}
            onFastApprove={handleFastApprove}
            isFastApproving={isFastApproving}
            fastApproveError={fastApproveError}
            fastApproveSuccess={fastApproveSuccess}
          />

          {/* Documents */}
          <div className="ob-glass-surface rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-[#A3B197]/30 flex items-center justify-between">
              <span className="text-xs font-bold text-[#101817]">
                Documents ({crew.documents.length})
              </span>
              {crew.documents.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setModalError(null);
                    const firstPending =
                      crew.documents.find((d) => !d.isLocked && d.status !== 'ACCEPTED') ??
                      crew.documents[0];
                    setViewDoc(firstPending);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#EAF2EF] hover:bg-[#D0DDD4] text-[#101817] text-[11px] font-bold inline-flex items-center gap-1.5"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Start Fast Review
                </button>
              )}
            </div>

            {crew.documents.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#4C5E57]">No documents uploaded.</div>
            ) : (
              <div className="divide-y divide-[#A3B197]/25">
                {crew.documents.map((doc) => (
                  <DocumentRow
                    key={doc.id}
                    crewId={crew.id}
                    doc={doc}
                    onView={(d) => {
                      setModalError(null);
                      setViewDoc(d);
                    }}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Final KYC decision */}
          <FinalDecisionCard crew={crew} />

          {activeDoc && (
            <DocumentViewerModal
              crewId={crew.id}
              doc={activeDoc}
              docs={crew.documents}
              profilePhotoDoc={profilePhotoDoc}
              onSelectDoc={(d) => {
                setModalError(null);
                setViewDoc(d);
              }}
              onAccept={handleModalAccept}
              onReject={handleModalReject}
              isReviewing={isModalReviewing}
              reviewError={modalError}
              onClose={() => setViewDoc(null)}
            />
          )}
        </>
      )}
    </div>
  );
}
