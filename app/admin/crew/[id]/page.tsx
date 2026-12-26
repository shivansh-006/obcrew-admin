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
import {
  Badge,
  Button,
  PageHeader,
  Surface,
  SurfaceHeader,
  SurfaceTitle,
  Textarea,
  type BadgeVariant,
} from '@/components/ui';

const DOC_STATUS_VARIANT: Record<DocReviewStatus, BadgeVariant> = {
  PENDING: 'neutral',
  ACCEPTED: 'emerald',
  REJECTED: 'rose',
  ACTION_REQUIRED: 'amber',
};

const KYC_STATUS_VARIANT: Record<KycStatus, BadgeVariant> = {
  PENDING: 'neutral',
  DRAFT: 'neutral',
  DOCUMENTS_PENDING: 'neutral',
  UNDER_REVIEW: 'cyan',
  ACTION_REQUIRED: 'amber',
  APPROVED: 'emerald',
  REJECTED: 'rose',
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
    <div className="p-4 sm:p-5 space-y-3 hover:bg-[#EAF2EF]/35 transition-colors">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <FileText className="h-4 w-4 text-[#52645D]" />
            <span className="text-sm font-bold text-[#101817]">{formatLabel(doc.docType)}</span>
            <Badge variant={DOC_STATUS_VARIANT[doc.status]} size="xs">
              {formatLabel(doc.status)}
            </Badge>
            {doc.isLocked && (
              <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#52645D]">
                <Lock className="h-3 w-3" />
                Locked
              </span>
            )}
          </div>
          <p className="text-xs text-[#52645D]">Uploaded {formatDateTime(doc.createdAt)}</p>
          {doc.rejectionReason && (
            <p className="text-xs text-[#C83731] font-medium">Reason: {doc.rejectionReason}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-center">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onView(doc)}
            leftIcon={<Eye className="h-3.5 w-3.5" />}
          >
            Review
          </Button>

          {canReview && (
            <>
              <Button
                variant="success"
                size="sm"
                loading={mutation.isPending && mutation.variables?.status === 'ACCEPTED'}
                disabled={mutation.isPending}
                onClick={() => {
                  setSuccessMsg('');
                  mutation.reset();
                  setShowReject(false);
                  setConfirmAccept((v) => !v);
                }}
                leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
              >
                Accept
              </Button>
              <Button
                variant="outline-danger"
                size="sm"
                disabled={mutation.isPending}
                onClick={() => {
                  setSuccessMsg('');
                  mutation.reset();
                  setConfirmAccept(false);
                  setShowReject((v) => !v);
                }}
                leftIcon={<XCircle className="h-3.5 w-3.5" />}
              >
                Reject
              </Button>
            </>
          )}
        </div>
      </div>

      {confirmAccept && canReview && (
        <div className="rounded-xl border border-[#1B744C]/30 bg-[#1B744C]/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[#101817]">
            Accept this document? It will be locked and can&apos;t be changed.
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="success"
              size="xs"
              loading={mutation.isPending}
              onClick={handleAccept}
            >
              Confirm accept
            </Button>
            <Button
              variant="secondary"
              size="xs"
              onClick={() => setConfirmAccept(false)}
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {showReject && canReview && (
        <form
          onSubmit={handleReject}
          className="rounded-xl border border-[#C83731]/25 bg-[#FEF2F2] p-3.5 space-y-2.5"
        >
          <label htmlFor={`reason-${doc.id}`} className="text-xs font-bold text-[#101817] block">
            Reason for rejection (sent to the crew app)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {REJECTION_REASON_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => form.setValue('rejectionReason', preset, { shouldValidate: true })}
                className="px-2.5 py-1 rounded-full bg-white border border-[#C83731]/30 hover:bg-[#FEE2E2] text-[10.5px] font-semibold text-[#101817]"
              >
                {preset}
              </button>
            ))}
          </div>
          <Textarea
            id={`reason-${doc.id}`}
            rows={2}
            {...form.register('rejectionReason')}
            placeholder="e.g. Image is blurry, please upload a clear photo."
          />
          {form.formState.errors.rejectionReason && (
            <p className="text-[11px] font-medium text-[#C83731]">
              {form.formState.errors.rejectionReason.message}
            </p>
          )}
          <div className="flex items-center gap-2">
            <Button type="submit" variant="danger" size="xs" loading={mutation.isPending}>
              Confirm reject
            </Button>
            <Button
              variant="secondary"
              size="xs"
              onClick={() => {
                setShowReject(false);
                form.reset();
              }}
              disabled={mutation.isPending}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}

      {mutation.isError && <CrewErrorState error={mutation.error} variant="inline" />}
      {successMsg && <p className="text-xs font-semibold text-[#1B744C]">{successMsg}</p>}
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
    <Surface variant="data" padding="md" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <SurfaceTitle>Verification Readiness</SurfaceTitle>
          <p className="text-xs text-[#52645D] mt-0.5">
            Required documents and payout bank details must all pass before approval.
          </p>
        </div>

        {canDecide && (
          <Button
            variant="charcoal"
            size="sm"
            onClick={onFastApprove}
            disabled={!canFastApprove || isFastApproving}
            loading={isFastApproving}
            leftIcon={<Zap className="h-3.5 w-3.5" />}
          >
            {isFastApproving ? 'Approving…' : 'Accept All & Verify'}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {requiredDocs.map((slot) => {
          const st = getSlotStatus(slot);
          const style =
            st === 'ACCEPTED'
              ? 'border-[#1B744C]/30 bg-[#1B744C]/10 text-[#1B744C]'
              : st === 'PENDING'
                ? 'border-[#E99A35]/35 bg-[#E99A35]/12 text-[#93550B]'
                : 'border-[#C83731]/30 bg-[#C83731]/10 text-[#C83731]';
          return (
            <div
              key={slot}
              className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 ${style}`}
            >
              <span className="text-[11px] font-bold truncate">{formatLabel(slot)}</span>
              <span className="text-[10px] font-bold uppercase shrink-0">{st}</span>
            </div>
          );
        })}

        <div
          className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 ${
            bankComplete
              ? 'border-[#1B744C]/30 bg-[#1B744C]/10 text-[#1B744C]'
              : 'border-[#C83731]/30 bg-[#C83731]/10 text-[#C83731]'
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
        <div className="rounded-xl border border-[#C83731]/30 bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#C83731] flex items-center gap-2 font-medium">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            Bank details are incomplete — approval is blocked until the partner adds account holder name, account number, and IFSC in the app.
          </span>
        </div>
      )}

      {fastApproveError && <p className="text-xs font-medium text-[#C83731]">{fastApproveError}</p>}
      {fastApproveSuccess && (
        <p className="text-xs font-semibold text-[#1B744C]">{fastApproveSuccess}</p>
      )}
    </Surface>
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
    <Surface variant="data" className="overflow-hidden">
      <SurfaceHeader>
        <SurfaceTitle>Final KYC Decision</SurfaceTitle>
      </SurfaceHeader>

      <div className="p-5 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <p className="text-xs text-[#52645D]">
            {canDecide
              ? 'Accept all required documents and verify bank details first, then approve or reject.'
              : `Decision already made: ${formatLabel(crew.kycStatus)}.`}
          </p>
          <div className="flex items-center gap-2 self-start md:self-center">
            <Button
              variant="success"
              size="sm"
              onClick={() => openMode('confirmApprove')}
              disabled={!canDecide || mutation.isPending}
              leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
            >
              Verify &amp; Activate
            </Button>
            <Button
              variant="outline-danger"
              size="sm"
              onClick={() => openMode('reject')}
              disabled={!canDecide || mutation.isPending}
              leftIcon={<XCircle className="h-3.5 w-3.5" />}
            >
              Reject
            </Button>
          </div>
        </div>

        {mode === 'confirmApprove' && canDecide && (
          <div className="rounded-xl border border-[#1B744C]/30 bg-[#1B744C]/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#101817]">
              Approve and activate this crew member?
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="success"
                size="xs"
                loading={mutation.isPending}
                onClick={() => mutation.mutate({ status: 'APPROVED' })}
              >
                Confirm approve
              </Button>
              <Button
                variant="secondary"
                size="xs"
                onClick={() => setMode('idle')}
                disabled={mutation.isPending}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {mode === 'reject' && canDecide && (
          <form
            onSubmit={handleReject}
            className="rounded-xl border border-[#C83731]/25 bg-[#FEF2F2] p-3.5 space-y-2.5"
          >
            <label htmlFor="crew-reject-reason" className="text-xs font-bold text-[#101817] block">
              Reason for rejecting this crew member (sent to the crew app)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {REJECTION_REASON_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => form.setValue('rejectionReason', preset, { shouldValidate: true })}
                  className="px-2.5 py-1 rounded-full bg-white border border-[#C83731]/30 hover:bg-[#FEE2E2] text-[10.5px] font-semibold text-[#101817]"
                >
                  {preset}
                </button>
              ))}
            </div>
            <Textarea
              id="crew-reject-reason"
              rows={2}
              {...form.register('rejectionReason')}
              placeholder="e.g. Documents do not match the applicant's details."
            />
            {form.formState.errors.rejectionReason && (
              <p className="text-[11px] font-medium text-[#C83731]">
                {form.formState.errors.rejectionReason.message}
              </p>
            )}
            <div className="flex items-center gap-2">
              <Button type="submit" variant="danger" size="xs" loading={mutation.isPending}>
                Confirm reject
              </Button>
              <Button
                variant="secondary"
                size="xs"
                onClick={() => {
                  setMode('idle');
                  form.reset();
                }}
                disabled={mutation.isPending}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}

        {mutation.isError && <CrewErrorState error={mutation.error} variant="inline" />}
        {successMsg && <p className="text-xs font-semibold text-[#1B744C]">{successMsg}</p>}
      </div>
    </Surface>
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
  const profilePhotoDoc = crew?.documents.find((d) => d.docType === 'PROFILE_PHOTO') ?? null;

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
      nextPending ??
      crew.documents.find((d) => d.id !== currentDocId && !d.isLocked && d.status !== 'ACCEPTED');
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
      <PageHeader
        breadcrumbs={[
          { label: 'Crew Management', href: '/admin/crew' },
          { label: crew?.fullName || 'Crew Verification' },
        ]}
        title={isPending ? 'Loading Crew…' : crew?.fullName || 'Crew Verification'}
        description={
          crew
            ? `${crew.serviceType === 'MECHANIC' ? 'RSA Mechanic' : 'Chauffeur Driver'} · KYC Status: ${formatLabel(crew.kycStatus)}`
            : 'Inspect government documents, payout bank credentials, and authorize dispatch readiness.'
        }
        actions={
          <Link
            href="/admin/crew"
            className="ob-glass-btn-dark h-8 px-3 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to crew list</span>
          </Link>
        }
      />

      {isPending ? (
        <Surface variant="data" padding="lg" className="flex items-center justify-center gap-2 text-xs text-[#52645D]">
          <Loader2 className="h-4 w-4 animate-spin text-[#101817]" />
          Loading crew details…
        </Surface>
      ) : isError ? (
        <Surface variant="data">
          <CrewErrorState
            error={error}
            onRetry={() => refetch()}
            notFoundText="Crew member not found."
            showBackToList
          />
        </Surface>
      ) : (
        <>
          <Surface variant="data" padding="md" className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={crew.serviceType === 'DRIVER' ? 'lime' : 'amber'} size="sm">
                {crew.serviceType === 'MECHANIC' ? 'Mechanic' : 'Driver'}
              </Badge>
              <Badge variant={KYC_STATUS_VARIANT[crew.kycStatus]} size="sm">
                {formatLabel(crew.kycStatus)}
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="ob-inset-panel rounded-xl p-3">
                <p className="text-[#52645D] font-bold uppercase text-[10px] tracking-wider">Phone</p>
                <p className="text-[#101817] font-mono font-semibold mt-1">
                  {crew.user?.phoneNumber || '—'}
                </p>
              </div>
              <div className="ob-inset-panel rounded-xl p-3">
                <p className="text-[#52645D] font-bold uppercase text-[10px] tracking-wider">Email</p>
                <p className="text-[#101817] font-medium mt-1 truncate">
                  {crew.user?.email || '—'}
                </p>
              </div>
              <div className="ob-inset-panel rounded-xl p-3">
                <p className="text-[#52645D] font-bold uppercase text-[10px] tracking-wider">Account</p>
                <p className="text-[#101817] font-semibold mt-1">
                  {crew.user?.isActive ? 'Active' : 'Inactive'}
                </p>
              </div>
              <div className="ob-inset-panel rounded-xl p-3">
                <p className="text-[#52645D] font-bold uppercase text-[10px] tracking-wider">
                  Submitted
                </p>
                <p className="text-[#101817] font-medium mt-1">
                  {crew.submittedAt ? formatDateTime(crew.submittedAt) : '—'}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#101817]/[0.08] grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <p className="text-[#52645D] font-bold uppercase text-[10px] tracking-wider">
                  Bank Account Holder
                </p>
                <p className="text-[#101817] mt-0.5 font-semibold">
                  {crew.bankAccountName || 'Not provided'}
                </p>
              </div>
              <div>
                <p className="text-[#52645D] font-bold uppercase text-[10px] tracking-wider">
                  Bank Account (Masked)
                </p>
                <p className="text-[#101817] mt-0.5 font-mono font-semibold">
                  {crew.bankAccountMasked || 'Not provided'}
                </p>
              </div>
              <div>
                <p className="text-[#52645D] font-bold uppercase text-[10px] tracking-wider">
                  IFSC Code
                </p>
                <p className="text-[#101817] mt-0.5 font-mono font-semibold">
                  {crew.bankIfscCode || 'Not provided'}
                </p>
              </div>
            </div>
          </Surface>

          <ReadinessChecklist
            crew={crew}
            onFastApprove={handleFastApprove}
            isFastApproving={isFastApproving}
            fastApproveError={fastApproveError}
            fastApproveSuccess={fastApproveSuccess}
          />

          <Surface variant="data" className="overflow-hidden">
            <SurfaceHeader>
              <SurfaceTitle>Documents ({crew.documents.length})</SurfaceTitle>
              {crew.documents.length > 0 && (
                <Button
                  variant="lime"
                  size="xs"
                  onClick={() => {
                    setModalError(null);
                    const firstPending =
                      crew.documents.find((d) => !d.isLocked && d.status !== 'ACCEPTED') ??
                      crew.documents[0];
                    setViewDoc(firstPending);
                  }}
                  leftIcon={<Eye className="h-3.5 w-3.5" />}
                >
                  Start Fast Review
                </Button>
              )}
            </SurfaceHeader>

            {crew.documents.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#52645D]">No documents uploaded.</div>
            ) : (
              <div className="divide-y divide-[#101817]/[0.07]">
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
          </Surface>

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
