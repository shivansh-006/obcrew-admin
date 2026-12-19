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

interface CrewProfileDrawerProps {
  crewId: string | null;
  onClose: () => void;
}

/** Slide-over profile drawer for inspecting an active crew member via GET /admin/crew/:id. */
export function CrewProfileDrawer({
  crewId,
  onClose,
}: CrewProfileDrawerProps) {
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

  useEffect(() => {
    if (!crewId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !modalCrew) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [crewId, modalCrew, onClose]);

  const detailsQuery = useQuery({
    queryKey: ['admin-crew', 'details', crewId],
    queryFn: ({ signal }) =>
      fetchCrewDetails(token as string, crewId as string, signal),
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
      queryClient.setQueryData<CrewDetails>(
        ['admin-crew', 'details', crewId],
        (prev) =>
          prev
            ? {
                ...prev,
                isOnline: updated.isOnline,
                isBusy: updated.isBusy,
                suspensionReason: updated.suspensionReason,
                suspendedAt: updated.suspendedAt,
                user: { ...prev.user, isActive: updated.isActive },
              }
            : prev,
      );
      void queryClient.invalidateQueries({ queryKey: ['admin-crew', 'details', crewId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-crew', 'roster'] });
      setStatusError(null);
      setModalCrew(null);
      setStatusSuccess(
        updated.isActive
          ? 'Crew account reactivated successfully.'
          : 'Crew account suspended successfully.',
      );
    },
    onError: (err: Error) => {
      setStatusError(
        err.message === 'AUTHENTICATION'
          ? 'Your session is not authorized to change crew account status.'
          : err.message === 'NOT_FOUND'
            ? 'Crew member not found.'
            : err.message || 'Unable to update crew account status.',
      );
    },
  });

  if (!crewId) return null;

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
          : 'Unable to open document preview.',
      );
    } finally {
      setOpeningDocId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#101817]/45 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Crew profile details"
        className="relative z-10 w-full max-w-md h-full bg-white border-l border-[#A3B197]/50 shadow-2xl flex flex-col"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#A3B197]/30 p-5 shrink-0 bg-[#EAF2EF]/70">
          <div className="min-w-0 pr-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#23865A]">
              Crew Profile
            </p>
            <h2 className={`${microgrammaBold.className} mt-1 text-base font-bold text-[#2A2720] truncate`}>
              {detailsQuery.isLoading
                ? 'Loading profile…'
                : crew?.fullName || 'Crew Member'}
            </h2>
            <p className="mt-0.5 text-[11px] font-mono text-[#78857F] truncate" title={crewId}>
              ID: {crewId}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close crew profile drawer"
            onClick={onClose}
            className="rounded-lg p-2 text-[#78857F] hover:text-[#2A2720] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5E24A] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-6">
          {authUnavailable ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#E99A35]/35 bg-[#E99A35]/12 p-3.5 text-xs text-[#B57018]"
            >
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              <span>Admin authentication is required to load crew profile details.</span>
            </div>
          ) : detailsQuery.isLoading ? (
            <DrawerSkeleton />
          ) : detailsQuery.isError ? (
            <div
              role="alert"
              className="rounded-xl border border-[#D94B45]/30 bg-[#D94B45]/10 p-4 text-xs text-[#C03D37] space-y-3"
            >
              <p className="font-semibold">
                {detailsQuery.error.message === 'AUTHENTICATION'
                  ? 'Your session is not authorized to view this crew profile.'
                  : detailsQuery.error.message === 'NOT_FOUND'
                    ? 'Crew member not found.'
                    : `Failed to load profile (${detailsQuery.error.message}).`}
              </p>
              <button
                type="button"
                onClick={() => void detailsQuery.refetch()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#D94B45]/35 font-semibold text-[#C03D37] hover:bg-[#D94B45]/10"
              >
                <RefreshCw size={13} />
                Retry
              </button>
            </div>
          ) : crew ? (
            <>
              {statusSuccess && (
                <div
                  role="status"
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#23865A]/30 bg-[#23865A]/10 p-3 text-xs text-[#23865A]"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-[#23865A] shrink-0" />
                    <span>{statusSuccess}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStatusSuccess(null)}
                    aria-label="Dismiss notification"
                    className="p-0.5 text-[#23865A] hover:text-[#1C6D49]"
                  >
                    <X size={13} />
                  </button>
                </div>
              )}

              {/* Status Badges */}
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase border ${
                    crew.serviceType === 'DRIVER'
                      ? 'bg-[#D5E24A]/35 text-[#2A2720] border-[#D5E24A]'
                      : 'bg-[#E99A35]/15 text-[#B57018] border-[#E99A35]/35'
                  }`}
                >
                  {crew.serviceType}
                </span>
                <DutyBadge isOnline={crew.isOnline} isBusy={crew.isBusy} />
                <span
                  className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase border ${
                    crew.user.isActive
                      ? 'bg-[#23865A]/12 text-[#23865A] border-[#23865A]/30'
                      : 'bg-[#D94B45]/12 text-[#D94B45] border-[#D94B45]/30'
                  }`}
                >
                  {crew.user.isActive ? 'ACTIVE' : 'SUSPENDED'}
                </span>
                <span className="px-2.5 py-1 rounded text-[10px] font-semibold bg-[#EAF2EF] text-[#263431]">
                  KYC: {crew.kycStatus}
                </span>
              </div>

              {/* Suspension Notice */}
              {!crew.user.isActive && (
                <div className="rounded-xl border border-[#D94B45]/30 bg-[#D94B45]/10 p-3.5 text-xs text-[#263431] space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-[#C03D37]">
                    <ShieldAlert size={14} className="text-[#D94B45]" />
                    <span>Account Suspended</span>
                  </div>
                  <p className="text-[#C03D37]">
                    Reason: {crew.suspensionReason || 'No suspension reason recorded.'}
                  </p>
                  {crew.suspendedAt && (
                    <p className="text-[11px] text-[#78857F]">
                      Suspended on {formatDateTime(crew.suspendedAt)}
                    </p>
                  )}
                </div>
              )}

              {/* Lifetime Metrics */}
              <section className="space-y-2.5">
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#78857F]">
                  Lifetime Metrics
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-[#EAF2EF]/70 border border-[#A3B197]/40">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#78857F] font-medium">
                      <BriefcaseBusiness size={13} className="text-[#2A2720]" />
                      <span>Completed Trips</span>
                    </div>
                    <p className={`${microgrammaBold.className} text-lg font-bold text-[#2A2720] mt-1`}>
                      {typeof crew.totalJobsCompleted === 'number'
                        ? crew.totalJobsCompleted
                        : '—'}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#EAF2EF]/70 border border-[#A3B197]/40">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#78857F] font-medium">
                      <Star size={13} className="text-[#E99A35]" />
                      <span>Avg Rating</span>
                    </div>
                    <p className={`${microgrammaBold.className} text-lg font-bold text-[#2A2720] mt-1`}>
                      {formatRating(crew.avgRating)}
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#EAF2EF]/70 border border-[#A3B197]/40 flex items-center gap-3">
                  <Building2 size={16} className="text-[#2A2720] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#78857F]">
                      Linked Agency
                    </p>
                    <p className="text-xs font-semibold text-[#263431] truncate">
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
              <section className="space-y-3 border-t border-[#A3B197]/30 pt-4">
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#78857F]">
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
              <section className="space-y-2.5 border-t border-[#A3B197]/30 pt-4">
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#78857F]">
                  Vehicle Information
                </h3>
                {crew.vehicle &&
                (crew.vehicle.registrationNumber || crew.vehicle.make || crew.vehicle.model) ? (
                  <div className="p-3 rounded-xl bg-[#EAF2EF]/70 border border-[#A3B197]/40 text-xs space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-[#2A2720]">
                      <Car size={14} className="text-[#2A2720]" />
                      <span>
                        {[crew.vehicle.make, crew.vehicle.model].filter(Boolean).join(' ') ||
                          'Vehicle'}
                      </span>
                    </div>
                    {crew.vehicle.registrationNumber && (
                      <p className="text-[#78857F] font-mono text-[11px]">
                        Reg: {crew.vehicle.registrationNumber}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[#78857F] bg-[#EAF2EF]/60 p-3 rounded-xl border border-[#A3B197]/30">
                    No crew vehicle assigned (not supplied by backend).
                  </p>
                )}
              </section>

              {/* KYC Documents */}
              <section className="space-y-2.5 border-t border-[#A3B197]/30 pt-4">
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#78857F]">
                  KYC Documents ({crew.documents.length})
                </h3>
                {docError && (
                  <p role="alert" className="text-xs text-[#C03D37] bg-[#D94B45]/10 border border-[#D94B45]/30 rounded-lg p-2.5">
                    {docError}
                  </p>
                )}
                {crew.documents.length === 0 ? (
                  <p className="text-xs text-[#78857F] bg-[#EAF2EF]/60 p-3 rounded-xl border border-[#A3B197]/30">
                    No KYC documents on file.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {crew.documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-[#A3B197]/40 bg-[#EAF2EF]/50 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText size={14} className="text-[#78857F] shrink-0" />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#2A2720] truncate">{doc.docType}</p>
                            <p className="text-[10px] text-[#78857F]">Status: {doc.status}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={openingDocId === doc.id}
                          onClick={() => void handleOpenDocument(doc.id, doc.fileUrl)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#A3B197]/50 text-[11px] font-semibold text-[#263431] hover:bg-[#EAF2EF] disabled:opacity-50 shrink-0"
                        >
                          <span>{openingDocId === doc.id ? 'Opening…' : 'View'}</span>
                          <ExternalLink size={11} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          ) : null}
        </div>

        {/* Account Governance Footer */}
        {crew && !authUnavailable && (
          <div className="border-t border-[#A3B197]/30 p-4 bg-[#EAF2EF]/60 shrink-0">
            <button
              type="button"
              onClick={() => {
                setStatusError(null);
                setModalCrew(crew);
              }}
              className={`w-full py-2.5 px-4 rounded-lg text-xs font-bold transition-colors ${
                crew.user.isActive
                  ? 'bg-white border border-[#D94B45]/40 text-[#D94B45] hover:bg-[#D94B45]/10'
                  : 'bg-[#23865A] text-white hover:bg-[#1C6D49]'
              }`}
            >
              {crew.user.isActive ? 'Suspend Account' : 'Reactivate Account'}
            </button>
          </div>
        )}
      </aside>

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
    </div>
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

function DutyBadge({ isOnline, isBusy }: { isOnline: boolean; isBusy: boolean }) {
  if (isBusy) {
    return (
      <span className="px-2.5 py-1 rounded text-[10px] font-bold uppercase border bg-[#101817] text-[#D5E24A] border-[#101817]">
        ON JOB
      </span>
    );
  }
  if (isOnline) {
    return (
      <span className="px-2.5 py-1 rounded text-[10px] font-bold uppercase border bg-[#23865A]/12 text-[#23865A] border-[#23865A]/30">
        ONLINE
      </span>
    );
  }
  return (
    <span className="px-2.5 py-1 rounded text-[10px] font-bold uppercase border bg-[#EAF2EF] text-[#78857F] border-[#A3B197]/50">
      OFFLINE
    </span>
  );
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
      <span className="mt-0.5 text-[#78857F] shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-[10px] text-[#78857F] uppercase font-semibold">{label}</p>
        <p className="text-xs font-medium text-[#263431] break-words">{value}</p>
      </div>
    </div>
  );
}

function DrawerSkeleton() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="flex gap-2">
        <div className="h-6 w-16 bg-[#EAF2EF] rounded" />
        <div className="h-6 w-16 bg-[#EAF2EF] rounded" />
        <div className="h-6 w-16 bg-[#EAF2EF] rounded" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="h-20 bg-[#EAF2EF] rounded-xl" />
        <div className="h-20 bg-[#EAF2EF] rounded-xl" />
      </div>
      <div className="h-14 bg-[#EAF2EF] rounded-xl" />
      <div className="space-y-3 pt-2">
        <div className="h-10 bg-[#EAF2EF] rounded-lg" />
        <div className="h-10 bg-[#EAF2EF] rounded-lg" />
        <div className="h-10 bg-[#EAF2EF] rounded-lg" />
      </div>
    </div>
  );
}
