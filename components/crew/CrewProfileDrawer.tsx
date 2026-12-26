'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  BriefcaseBusiness,
  Building2,
  Car,
  CheckCircle2,
  ExternalLink,
  FileText,
  Mail,
  Phone,
  RefreshCw,
  ShieldAlert,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import { formatDateTime } from '@/lib/utils';
import { CrewStatusActionModal } from '@/components/crew/CrewStatusActionModal';
import {
  fetchCrewDetails,
  openSecuredCrewDocument,
  updateCrewAccountStatus,
} from '@/services/crew.service';
import { useAuthStore } from '@/store/auth.store';
import type { CrewDetails, UpdateCrewStatusPayload } from '@/types/crew';
import { Badge, Button, Drawer, ErrorState, Skeleton } from '@/components/ui';

interface CrewProfileDrawerProps {
  crewId: string | null;
  onClose: () => void;
}

/** Slide-over profile drawer for inspecting an active crew member via GET /admin/crew/:id. */
export function CrewProfileDrawer({ crewId, onClose }: CrewProfileDrawerProps) {
  const token = useAuthStore((s) => s.token);
  const authenticated = useAuthStore((s) => s.isAuthenticated);
  const authUnavailable = !authenticated || !token;
  const queryClient = useQueryClient();

  const [openingDocId, setOpeningDocId] = useState<string | null>(null);
  const [docError, setDocError] = useState<string | null>(null);
  const [modalCrew, setModalCrew] = useState<CrewDetails | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [statusSuccess, setStatusSuccess] = useState<string | null>(null);

  useEffect(() => {
    setDocError(null);
    setOpeningDocId(null);
    setModalCrew(null);
    setStatusError(null);
    setStatusSuccess(null);
  }, [crewId]);

  const detailsQuery = useQuery({
    queryKey: ['admin-crew', 'details', crewId],
    queryFn: ({ signal }) => fetchCrewDetails(token as string, crewId as string, signal),
    enabled: !!crewId && !authUnavailable,
  });

  const statusMutation = useMutation({
    mutationFn: (payload: UpdateCrewStatusPayload) => {
      if (!token || authUnavailable || !crewId) {
        return Promise.reject(new Error('AUTHENTICATION'));
      }
      return updateCrewAccountStatus(token, crewId, payload);
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<CrewDetails>(['admin-crew', 'details', crewId], (prev) =>
        prev
          ? {
              ...prev,
              isOnline: updated.isOnline,
              isBusy: updated.isBusy,
              suspensionReason: updated.suspensionReason,
              suspendedAt: updated.suspendedAt,
              user: { ...prev.user, isActive: updated.isActive },
            }
          : prev
      );
      void queryClient.invalidateQueries({ queryKey: ['admin-crew', 'details', crewId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-crew', 'roster'] });
      setStatusError(null);
      setModalCrew(null);
      setStatusSuccess(
        updated.isActive
          ? 'Crew account reactivated successfully.'
          : 'Crew account suspended successfully.'
      );
    },
    onError: (err: Error) => {
      setStatusError(
        err.message === 'AUTHENTICATION'
          ? 'Your session is not authorized to change crew account status.'
          : err.message === 'NOT_FOUND'
            ? 'Crew member not found.'
            : err.message || 'Unable to update crew account status.'
      );
    },
  });

  const crew = detailsQuery.data;

  const handleOpenDocument = async (docId: string, fileUrl: string) => {
    if (!token || authUnavailable) return;
    setDocError(null);
    setOpeningDocId(docId);
    try {
      await openSecuredCrewDocument(token, fileUrl);
    } catch (err) {
      setDocError(
        err instanceof Error && err.message === 'AUTHENTICATION'
          ? 'Session unauthorized to open private KYC documents.'
          : 'Unable to open document preview.'
      );
    } finally {
      setOpeningDocId(null);
    }
  };

  return (
    <>
      <Drawer
        isOpen={Boolean(crewId)}
        onClose={() => {
          if (!modalCrew) onClose();
        }}
        kicker="Crew Profile"
        title={detailsQuery.isLoading ? 'Loading profile…' : crew?.fullName || 'Crew Member'}
        subtitle={crewId ? `ID: ${crewId}` : undefined}
        widthClass="max-w-md"
        ariaLabel="Crew profile details"
        footer={
          crew && !authUnavailable ? (
            <Button
              variant={crew.user.isActive ? 'outline-danger' : 'success'}
              size="md"
              className="w-full"
              onClick={() => {
                setStatusError(null);
                setModalCrew(crew);
              }}
            >
              {crew.user.isActive ? 'Suspend Account' : 'Reactivate Account'}
            </Button>
          ) : undefined
        }
      >
        {authUnavailable ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[#E99A35]/40 bg-[#E99A35]/14 p-3.5 text-xs text-[#93550B]"
          >
            <AlertTriangle size={16} className="mt-0.5 shrink-0" />
            <span>Admin authentication is required to load crew profile details.</span>
          </div>
        ) : detailsQuery.isLoading ? (
          <DrawerSkeleton />
        ) : detailsQuery.isError ? (
          <ErrorState
            title="Unable to load profile"
            message={
              detailsQuery.error.message === 'AUTHENTICATION'
                ? 'Your session is not authorized to view this crew profile.'
                : detailsQuery.error.message === 'NOT_FOUND'
                  ? 'Crew member not found.'
                  : `Failed to load profile (${detailsQuery.error.message}).`
            }
            onRetry={() => void detailsQuery.refetch()}
          />
        ) : crew ? (
          <>
            {statusSuccess && (
              <div
                role="status"
                className="flex items-center justify-between gap-2 rounded-xl border border-[#1B744C]/30 bg-[#1B744C]/12 p-3 text-xs font-medium text-[#1B744C]"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={14} className="shrink-0" />
                  <span>{statusSuccess}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setStatusSuccess(null)}
                  aria-label="Dismiss notification"
                  className="p-0.5 hover:opacity-75"
                >
                  <X size={13} />
                </button>
              </div>
            )}

            {/* Status Badges */}
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant={crew.serviceType === 'DRIVER' ? 'lime' : 'amber'} size="xs">
                {crew.serviceType}
              </Badge>
              <Badge
                variant={crew.isBusy ? 'charcoal' : crew.isOnline ? 'emerald' : 'neutral'}
                size="xs"
                dot={crew.isBusy || crew.isOnline}
                pulse={crew.isBusy}
              >
                {crew.isBusy ? 'ON JOB' : crew.isOnline ? 'ONLINE' : 'OFFLINE'}
              </Badge>
              <Badge variant={crew.user.isActive ? 'emerald' : 'rose'} size="xs">
                {crew.user.isActive ? 'ACTIVE' : 'SUSPENDED'}
              </Badge>
              <Badge variant="neutral" size="xs">
                KYC: {crew.kycStatus}
              </Badge>
            </div>

            {!crew.user.isActive && (
              <div className="rounded-2xl border border-[#C83731]/30 bg-[#C83731]/10 p-3.5 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-[#C83731]">
                  <ShieldAlert size={14} />
                  <span>Account Suspended</span>
                </div>
                <p className="text-[#101817]">
                  Reason: {crew.suspensionReason || 'No suspension reason recorded.'}
                </p>
                {crew.suspendedAt && (
                  <p className="text-[11px] text-[#52645D]">
                    Suspended on {formatDateTime(crew.suspendedAt)}
                  </p>
                )}
              </div>
            )}

            {/* Lifetime Metrics */}
            <section className="space-y-2.5">
              <h3 className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-[#52645D]">
                Lifetime Metrics
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="ob-clay-card p-3.5 rounded-2xl">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#52645D] font-semibold">
                    <BriefcaseBusiness size={13} className="text-[#101817]" />
                    <span>Completed Trips</span>
                  </div>
                  <p
                    className={`${microgrammaBold.className} text-lg font-bold text-[#101817] mt-1 tabular-nums`}
                  >
                    {typeof crew.totalJobsCompleted === 'number' ? crew.totalJobsCompleted : '—'}
                  </p>
                </div>

                <div className="ob-clay-card p-3.5 rounded-2xl">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#52645D] font-semibold">
                    <Star size={13} className="text-[#E99A35]" />
                    <span>Avg Rating</span>
                  </div>
                  <p
                    className={`${microgrammaBold.className} text-lg font-bold text-[#101817] mt-1 tabular-nums`}
                  >
                    {formatRating(crew.avgRating)}
                  </p>
                </div>
              </div>

              <div className="ob-inset-panel p-3.5 rounded-xl flex items-center gap-3">
                <Building2 size={16} className="text-[#101817] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#52645D]">
                    Linked Agency
                  </p>
                  <p className="text-xs font-semibold text-[#101817] truncate">
                    {crew.vendorProfile?.companyName
                      ? crew.vendorProfile.companyName
                      : crew.onboardingType === 'FREELANCE'
                        ? 'Independent (Freelance)'
                        : crew.vendorProfileId
                          ? `Agency ID: ${crew.vendorProfileId}`
                          : 'Not linked'}
                  </p>
                </div>
              </div>
            </section>

            {/* Profile & Contact Info */}
            <section className="space-y-3 border-t border-[#101817]/10 pt-4">
              <h3 className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-[#52645D]">
                Profile Information
              </h3>
              <div className="space-y-2.5 text-xs">
                <InfoRow
                  icon={<Phone size={14} />}
                  label="Phone Number"
                  value={crew.user.phoneNumber || 'Not supplied'}
                />
                <InfoRow
                  icon={<Mail size={14} />}
                  label="Email"
                  value={crew.user.email || 'Not supplied'}
                />
                <InfoRow
                  icon={<UserCheck size={14} />}
                  label="Onboarding Type"
                  value={
                    crew.onboardingType === 'VENDOR_FLEET'
                      ? 'AGENCY_AFFILIATED'
                      : crew.onboardingType || 'Not supplied'
                  }
                />
                <InfoRow
                  icon={<CheckCircle2 size={14} />}
                  label="Verified At"
                  value={crew.verifiedAt ? formatDateTime(crew.verifiedAt) : 'Not recorded'}
                />
              </div>
            </section>

            {/* Vehicle Info */}
            <section className="space-y-2.5 border-t border-[#101817]/10 pt-4">
              <h3 className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-[#52645D]">
                Vehicle Information
              </h3>
              {crew.vehicle &&
              (crew.vehicle.registrationNumber || crew.vehicle.make || crew.vehicle.model) ? (
                <div className="ob-inset-panel p-3.5 rounded-xl text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-[#101817]">
                    <Car size={14} />
                    <span>
                      {[crew.vehicle.make, crew.vehicle.model].filter(Boolean).join(' ') || 'Vehicle'}
                    </span>
                  </div>
                  {crew.vehicle.registrationNumber && (
                    <p className="text-[#52645D] font-mono text-[11px]">
                      Reg: {crew.vehicle.registrationNumber}
                    </p>
                  )}
                </div>
              ) : (
                <p className="ob-inset-panel text-xs text-[#52645D] p-3 rounded-xl">
                  No crew vehicle assigned (not supplied by backend).
                </p>
              )}
            </section>

            {/* KYC Documents */}
            <section className="space-y-2.5 border-t border-[#101817]/10 pt-4">
              <h3 className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-[#52645D]">
                KYC Documents ({crew.documents.length})
              </h3>
              {docError && (
                <p
                  role="alert"
                  className="text-xs text-[#C83731] bg-[#C83731]/10 border border-[#C83731]/25 rounded-xl p-2.5 font-medium"
                >
                  {docError}
                </p>
              )}
              {crew.documents.length === 0 ? (
                <p className="ob-inset-panel text-xs text-[#52645D] p-3 rounded-xl">
                  No KYC documents on file.
                </p>
              ) : (
                <div className="space-y-2">
                  {crew.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl border border-[#101817]/10 bg-white text-xs shadow-2xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText size={14} className="text-[#52645D] shrink-0" />
                        <div className="min-w-0">
                          <p className="font-bold text-[#101817] truncate">{doc.docType}</p>
                          <p className="text-[10.5px] text-[#52645D]">Status: {doc.status}</p>
                        </div>
                      </div>
                      <Button
                        variant="secondary"
                        size="xs"
                        loading={openingDocId === doc.id}
                        onClick={() => void handleOpenDocument(doc.id, doc.fileUrl)}
                        rightIcon={<ExternalLink size={11} />}
                      >
                        {openingDocId === doc.id ? 'Opening…' : 'View'}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        ) : null}
      </Drawer>

      <CrewStatusActionModal
        crew={modalCrew}
        isSubmitting={statusMutation.isPending}
        errorMessage={statusError}
        onClose={() => {
          if (!statusMutation.isPending) {
            setModalCrew(null);
            setStatusError(null);
          }
        }}
        onConfirm={(payload) => statusMutation.mutate(payload)}
      />
    </>
  );
}

function formatRating(avgRating: string | number | null | undefined): string {
  if (avgRating === null || avgRating === undefined || avgRating === '') {
    return 'No ratings yet';
  }
  const num = Number(avgRating);
  if (!Number.isFinite(num) || num <= 0) {
    return 'No ratings yet';
  }
  return `${num.toFixed(2)} / 5`;
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 text-[#52645D] shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-[10px] text-[#52645D] uppercase font-bold tracking-wider">{label}</p>
        <p className="text-xs font-medium text-[#101817] break-words">{value}</p>
      </div>
    </div>
  );
}

function DrawerSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Skeleton className="h-6 w-16" />
        <Skeleton className="h-6 w-16" />
        <Skeleton className="h-6 w-16" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
      </div>
      <Skeleton className="h-14" />
      <Skeleton className="h-10" />
      <Skeleton className="h-10" />
    </div>
  );
}
