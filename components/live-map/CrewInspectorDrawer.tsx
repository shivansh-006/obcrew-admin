'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Check,
  Clock,
  Compass,
  Copy,
  Crosshair,
  ExternalLink,
  Gauge,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
  ShieldCheck,
  Star,
  Tag,
  UserCheck,
  X,
} from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import {
  formatHeadingDisplay,
  formatSpeedKmH,
} from '@/lib/live-map/telemetry-format';
import { formatDateTime } from '@/lib/utils';
import {
  SurveillanceCrewDetailResponse,
  SurveillanceCrewMember,
} from '@/types/live-map';

interface CrewInspectorDrawerProps {
  crewId: string | null;
  summary: SurveillanceCrewMember | null;
  detail: SurveillanceCrewDetailResponse | undefined;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onClose: () => void;
  onRefresh: () => void;
  onFocusOnMap: (crewId: string) => void;
}

export function CrewInspectorDrawer({
  crewId,
  summary,
  detail,
  isLoading,
  isError,
  errorMessage,
  onClose,
  onRefresh,
  onFocusOnMap,
}: CrewInspectorDrawerProps) {
  const prefersReducedMotion = useReducedMotion();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);

  useEffect(() => {
    if (!crewId) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [crewId, onClose]);

  useEffect(() => {
    setCopiedLabel(null);
  }, [crewId]);

  const activeData = detail ?? summary;
  const fullName = activeData?.fullName?.trim() || 'Unnamed Crew Member';
  const serviceType = activeData?.serviceType ?? 'DRIVER';
  const phoneNumber = activeData?.user?.phoneNumber ?? null;
  const isOnline = activeData?.isOnline ?? false;
  const isBusy = activeData?.isBusy ?? false;
  const liveStatus = activeData?.liveStatus ?? 'OFFLINE';
  const avgRatingNum = Number(summary?.avgRating ?? 0);
  const location = detail?.location ?? summary?.location ?? null;
  const activeBookingId =
    detail?.activeBookingId ?? summary?.activeBookingId ?? null;
  const activeBookingCode =
    detail?.activeBookingCode ?? summary?.activeBookingCode ?? null;
  const activeBookingStatus =
    detail?.activeBookingStatus ?? summary?.activeBookingStatus ?? null;
  const kycStatus = detail?.kycStatus ?? null;
  const liveAvailability = detail?.liveLocation ?? null;
  const isTelemetryUnavailable = liveStatus === 'OFFLINE' || !isOnline || !location;
  const speedDisplay = formatSpeedKmH(location?.speed, isTelemetryUnavailable);
  const headingDisplay = formatHeadingDisplay(
    location?.heading,
    isTelemetryUnavailable
  );

  const handleCopy = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLabel(label);
      setTimeout(() => setCopiedLabel(null), 2000);
    } catch {
      setCopiedLabel('Copy unavailable');
    }
  };

  const statusBadgeClass =
    liveStatus === 'ON_TRIP'
      ? 'bg-blue-50 text-blue-800 border-blue-200'
      : liveStatus === 'IDLE'
        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
        : 'bg-slate-100 text-slate-700 border-slate-200';

  const roleBadgeClass =
    serviceType === 'DRIVER'
      ? 'bg-cyan-50 text-cyan-900 border-cyan-200'
      : 'bg-amber-50 text-amber-900 border-amber-200';

  return (
    <AnimatePresence>
      {crewId && activeData && (
        <motion.aside
          key={crewId}
          role="complementary"
          aria-labelledby="inspector-crew-name"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 24 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
          className="w-full xl:w-[390px] shrink-0 rounded-2xl bg-white border border-slate-200/90 shadow-lg flex flex-col overflow-hidden h-auto lg:max-h-[600px]"
        >
          {/* Drawer Header */}
          <div className="px-5 py-4 bg-[#0B1528] text-white flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${roleBadgeClass}`}
                >
                  {serviceType}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${statusBadgeClass}`}
                >
                  {liveStatus}
                </span>
              </div>
              <h2
                id="inspector-crew-name"
                className={`${microgrammaBold.className} text-base font-bold truncate`}
              >
                {fullName}
              </h2>
              <p className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                ID: {crewId}
              </p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onRefresh}
                aria-label="Refresh crew telemetry"
                title="Refresh crew telemetry"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00E5FF]"
              >
                <RefreshCw
                  className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              </button>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close crew inspector"
                title="Close crew inspector"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00E5FF]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Drawer Body */}
          <div className="p-4 space-y-3 overflow-y-auto custom-scrollbar flex-1">
            {isError && (
              <div
                role="alert"
                className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
              >
                Live detail lookup returned an error ({errorMessage || 'request failed'}). Showing cached list data.
              </div>
            )}

            {/* Status Grid */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-2.5">
                <span className="text-[10px] font-semibold uppercase text-slate-400 block">
                  Online
                </span>
                <span className="text-xs font-bold text-slate-900 mt-0.5 block">
                  {isOnline ? 'Yes (Active)' : 'No'}
                </span>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-2.5">
                <span className="text-[10px] font-semibold uppercase text-slate-400 block">
                  Busy State
                </span>
                <span className="text-xs font-bold text-slate-900 mt-0.5 block">
                  {isBusy ? 'On Job' : 'Available'}
                </span>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200/70 p-2.5">
                <span className="text-[10px] font-semibold uppercase text-slate-400 block">
                  Rating
                </span>
                <span className="text-xs font-bold text-slate-900 mt-0.5 inline-flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-400" aria-hidden="true" />
                  <span>{avgRatingNum > 0 ? avgRatingNum.toFixed(1) : 'N/A'}</span>
                </span>
              </div>
            </div>

            {/* Contact & Verification */}
            <div className="rounded-xl border border-slate-200/80 divide-y divide-slate-100">
              <div className="px-3 py-2 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <Phone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span>Phone Number</span>
                </span>
                {phoneNumber ? (
                  <a
                    href={`tel:${phoneNumber}`}
                    className="text-xs font-semibold text-[#074139] hover:underline font-mono"
                  >
                    {phoneNumber}
                  </a>
                ) : (
                  <span className="text-xs text-slate-400">Unavailable</span>
                )}
              </div>

              <div className="px-3 py-2 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span>KYC Verification</span>
                </span>
                <span className="text-xs font-semibold text-slate-800">
                  {isLoading && !kycStatus ? (
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                      <span>Checking…</span>
                    </span>
                  ) : (
                    kycStatus ?? 'APPROVED'
                  )}
                </span>
              </div>

              <div className="px-3 py-2 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <Tag className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span>Active Booking</span>
                </span>
                {activeBookingCode ? (
                  <div className="inline-flex items-center gap-1.5">
                    {activeBookingStatus && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-bold uppercase text-slate-700">
                        {activeBookingStatus}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCopy('Booking code copied', activeBookingCode)}
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-blue-50 border border-blue-200 text-xs font-mono font-bold text-blue-800 hover:bg-blue-100 transition-colors"
                      title="Copy booking code"
                    >
                      <span>{activeBookingCode}</span>
                      <Copy className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">No active booking</span>
                )}
              </div>
            </div>

            {/* Coordinates & Timestamp */}
            <div className="rounded-xl bg-slate-900 text-slate-100 p-3.5 space-y-2.5 border border-slate-800">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#00E5FF]">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>GPS Telemetry</span>
                </span>
                {liveAvailability && (
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                      liveAvailability === 'available'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    Feed: {liveAvailability}
                  </span>
                )}
              </div>

              {location ? (
                <>
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                    <div className="rounded bg-black/30 px-2.5 py-1.5 border border-white/10">
                      <span className="text-[10px] text-slate-400 block">LAT</span>
                      <span>{location.latitude.toFixed(6)}</span>
                    </div>
                    <div className="rounded bg-black/30 px-2.5 py-1.5 border border-white/10">
                      <span className="text-[10px] text-slate-400 block">LNG</span>
                      <span>{location.longitude.toFixed(6)}</span>
                    </div>
                    <div
                      data-testid="inspector-speed"
                      className="rounded bg-black/30 px-2.5 py-1.5 border border-white/10"
                    >
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Gauge className="h-3 w-3 text-[#00E5FF]" aria-hidden="true" />
                        <span>SPEED</span>
                      </span>
                      <span
                        className={
                          speedDisplay === 'Unavailable'
                            ? 'text-slate-400'
                            : 'text-slate-100'
                        }
                      >
                        {speedDisplay}
                      </span>
                    </div>
                    <div
                      data-testid="inspector-heading"
                      className="rounded bg-black/30 px-2.5 py-1.5 border border-white/10"
                    >
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Compass className="h-3 w-3 text-[#00E5FF]" aria-hidden="true" />
                        <span>HEADING</span>
                      </span>
                      <span
                        className={
                          headingDisplay === 'Unavailable'
                            ? 'text-slate-400'
                            : 'text-slate-100'
                        }
                      >
                        {headingDisplay}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-300 pt-0.5">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 text-slate-400" aria-hidden="true" />
                      <span>
                        {location.updatedAt
                          ? formatDateTime(location.updatedAt)
                          : 'Timestamp pending'}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          'Coordinates copied',
                          `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`
                        )
                      }
                      className="inline-flex items-center gap-1 text-[#95D0CC] hover:text-white font-semibold"
                    >
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      <span>Copy GPS</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-slate-400">
                    No verified GPS coordinates available for this crew member right now.
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                    <div
                      data-testid="inspector-speed"
                      className="rounded bg-black/30 px-2.5 py-1.5 border border-white/10"
                    >
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Gauge className="h-3 w-3 text-slate-500" aria-hidden="true" />
                        <span>SPEED</span>
                      </span>
                      <span className="text-slate-400">{speedDisplay}</span>
                    </div>
                    <div
                      data-testid="inspector-heading"
                      className="rounded bg-black/30 px-2.5 py-1.5 border border-white/10"
                    >
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Compass className="h-3 w-3 text-slate-500" aria-hidden="true" />
                        <span>HEADING</span>
                      </span>
                      <span className="text-slate-400">{headingDisplay}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <p role="status" className="text-[11px] text-emerald-700 min-h-[16px]">
              {copiedLabel ? (
                <span className="inline-flex items-center gap-1 font-medium">
                  <Check className="h-3 w-3" aria-hidden="true" />
                  <span>{copiedLabel}</span>
                </span>
              ) : null}
            </p>
          </div>

          {/* Drawer Actions — Crew Profile & Active Booking navigation */}
          <div className="p-4 border-t border-slate-100 bg-slate-50/70 space-y-2">
            <button
              type="button"
              aria-disabled={!location}
              onClick={() => {
                if (location) onFocusOnMap(crewId);
              }}
              className={`w-full min-h-[38px] inline-flex items-center justify-center gap-2 rounded-lg text-xs font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#074139] ${
                location
                  ? 'bg-[#074139] hover:bg-[#0a5e52] text-white'
                  : 'bg-slate-200 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{location ? 'Focus Crew on Map' : 'No GPS Position to Focus'}</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <Link
                href={`/admin/crew/${encodeURIComponent(crewId)}`}
                data-testid="inspect-profile-action"
                className="min-h-[36px] px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-[11px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#074139]"
              >
                <UserCheck className="h-3.5 w-3.5 text-[#074139]" aria-hidden="true" />
                <span>Inspect Profile</span>
                <ExternalLink className="h-3 w-3 text-slate-400" aria-hidden="true" />
              </Link>

              {activeBookingId ? (
                <Link
                  href={`/admin/bookings/${encodeURIComponent(activeBookingId)}?crewId=${encodeURIComponent(crewId)}`}
                  data-testid="view-active-booking-action"
                  className="min-h-[36px] px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>View Active Booking</span>
                </Link>
              ) : (
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  data-testid="view-active-booking-action"
                  title="No active booking assigned to this crew member"
                  className="min-h-[36px] px-2.5 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-400 text-[11px] font-semibold cursor-not-allowed"
                >
                  <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>View Active Booking</span>
                </button>
              )}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
