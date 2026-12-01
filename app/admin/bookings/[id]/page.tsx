'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  Car,
  CreditCard,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
  Tag,
  User,
  UserCheck,
} from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { fetchAdminBookingDetail } from '@/lib/api/live-map';

function BookingDetailContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();

  const bookingId = typeof params?.id === 'string' ? params.id : '';
  const crewIdFilter = searchParams.get('crewId');

  const bookingQuery = useQuery({
    queryKey: ['admin-booking-detail', bookingId, crewIdFilter],
    queryFn: () => fetchAdminBookingDetail(bookingId, crewIdFilter),
    enabled: Boolean(bookingId),
    retry: false,
  });

  const booking = bookingQuery.data;
  const customerName = [booking?.customer?.firstName, booking?.customer?.lastName]
    .filter(Boolean)
    .join(' ')
    .trim();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="min-h-[36px] px-3 inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </button>
          <Link
            href="/admin/live-map"
            className="min-h-[36px] px-3 inline-flex items-center gap-1.5 rounded-lg bg-[#074139] hover:bg-[#0a5e52] text-xs font-semibold text-white"
          >
            <MapPin className="h-3.5 w-3.5 text-[#95D0CC]" aria-hidden="true" />
            <span>Live Radar</span>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => void bookingQuery.refetch()}
          disabled={bookingQuery.isFetching}
          className="min-h-[36px] px-3 inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${bookingQuery.isFetching ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Refresh Booking</span>
        </button>
      </div>

      {bookingQuery.isLoading && (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 flex flex-col items-center justify-center gap-3 text-slate-600">
          <Loader2 className="h-6 w-6 animate-spin text-[#074139]" aria-hidden="true" />
          <p className="text-xs font-medium">Loading authoritative booking details…</p>
        </div>
      )}

      {bookingQuery.isError && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6 space-y-3"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <h1 className={`${microgrammaBold.className} text-base font-bold text-red-900`}>
                Unable to load booking details
              </h1>
              <p className="text-xs text-red-800">
                {bookingQuery.error instanceof Error
                  ? bookingQuery.error.message
                  : 'Booking lookup failed.'}
              </p>
              <p className="text-[11px] font-mono text-red-700">
                Booking ID: {bookingId || 'missing'}
                {crewIdFilter ? ` · Expected CrewProfile ID: ${crewIdFilter}` : ''}
              </p>
            </div>
          </div>
          <Link
            href="/admin/live-map"
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 hover:bg-red-800 px-3 py-1.5 text-xs font-semibold text-white"
          >
            <span>Return to Spatial Telemetry</span>
          </Link>
        </div>
      )}

      {booking && (
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="rounded-2xl bg-[#0B1528] text-white p-6 border border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded text-[11px] font-bold uppercase bg-blue-500/20 text-blue-200 border border-blue-400/30">
                    Status: {booking.status}
                  </span>
                  <span className="px-2.5 py-0.5 rounded text-[11px] font-bold uppercase bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                    Crew State: {booking.operationalStatus}
                  </span>
                  <span className="px-2.5 py-0.5 rounded text-[11px] font-bold uppercase bg-white/10 text-slate-200">
                    {booking.serviceType}
                  </span>
                </div>
                <h1
                  data-testid="booking-code-heading"
                  className={`${microgrammaBold.className} text-2xl font-bold tracking-wide flex items-center gap-2`}
                >
                  <Tag className="h-5 w-5 text-[#00E5FF]" aria-hidden="true" />
                  <span>{booking.bookingCode}</span>
                </h1>
                <p className="text-xs font-mono text-slate-400">
                  Booking UUID: {booking.id}
                </p>
              </div>

              {booking.crewProfile && (
                <Link
                  href={`/admin/crew/${encodeURIComponent(booking.crewProfile.id)}`}
                  data-testid="booking-inspect-crew-link"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#074139] hover:bg-[#0a5e52] px-4 py-2.5 text-xs font-bold text-white border border-[#95D0CC]/30"
                >
                  <UserCheck className="h-4 w-4 text-[#95D0CC]" aria-hidden="true" />
                  <span>Inspect Crew Profile</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>

          {/* Core Parties & Vehicle */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Customer */}
            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 shadow-sm">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                <User className="h-3.5 w-3.5 text-[#074139]" aria-hidden="true" />
                <span>Customer Information</span>
              </h2>
              <dl className="space-y-2.5 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Name</dt>
                  <dd className="font-semibold text-slate-900">
                    {customerName || 'Customer Account'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500 flex items-center gap-1">
                    <Phone className="h-3 w-3 text-slate-400" aria-hidden="true" />
                    <span>Phone</span>
                  </dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {booking.customer?.phoneNumber || 'Unavailable'}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Assigned Crew */}
            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 shadow-sm">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                <UserCheck className="h-3.5 w-3.5 text-[#074139]" aria-hidden="true" />
                <span>Assigned {booking.serviceType === 'MECHANIC' ? 'Mechanic' : 'Driver'}</span>
              </h2>
              {booking.crewProfile ? (
                <dl className="space-y-2.5 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Name</dt>
                    <dd className="font-semibold text-slate-900">
                      {booking.crewProfile.fullName || 'Unnamed Crew'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Phone</dt>
                    <dd className="font-mono font-semibold text-slate-900">
                      {booking.crewProfile.phoneNumber || 'Unavailable'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">CrewProfile ID</dt>
                    <dd className="font-mono text-[11px] text-slate-700 truncate max-w-[180px]">
                      {booking.crewProfile.id}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Telemetry ID</dt>
                    <dd className="font-mono text-[11px] text-slate-700 truncate max-w-[180px]">
                      {booking.crewProfile.telemetryCrewId}
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="text-xs text-slate-500">
                  No crew member is currently assigned to this booking.
                </p>
              )}
            </div>

            {/* Vehicle Information */}
            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 shadow-sm">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                <Car className="h-3.5 w-3.5 text-[#074139]" aria-hidden="true" />
                <span>Vehicle Information</span>
              </h2>
              {booking.vehicle ? (
                <dl className="space-y-2.5 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Registration</dt>
                    <dd className="font-mono font-bold text-slate-900">
                      {booking.vehicle.registrationNumber}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Make / Model</dt>
                    <dd className="font-semibold text-slate-900">
                      {[booking.vehicle.maker, booking.vehicle.model].filter(Boolean).join(' ') ||
                        'Not specified'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-500">Fuel Type</dt>
                    <dd className="text-slate-800">
                      {booking.vehicle.fuelType || 'Not specified'}
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="text-xs text-slate-500">
                  No saved vehicle linked to this customer account.
                </p>
              )}
            </div>
          </div>

          {/* Route, Fare & Lifecycle Timestamps */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-sm">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                <Navigation className="h-3.5 w-3.5 text-[#074139]" aria-hidden="true" />
                <span>Pickup & Destination</span>
              </h2>
              <div className="space-y-3 text-xs">
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    PICKUP LOCATION
                  </span>
                  <p className="font-semibold text-slate-900">{booking.pickup.address}</p>
                  <p className="font-mono text-[11px] text-slate-500">
                    {booking.pickup.latitude.toFixed(6)}, {booking.pickup.longitude.toFixed(6)}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    DESTINATION / DROPOFF
                  </span>
                  {booking.dropoff ? (
                    <>
                      <p className="font-semibold text-slate-900">
                        {booking.dropoff.address || 'Coordinates provided'}
                      </p>
                      {booking.dropoff.latitude !== null &&
                        booking.dropoff.longitude !== null && (
                          <p className="font-mono text-[11px] text-slate-500">
                            {booking.dropoff.latitude.toFixed(6)},{' '}
                            {booking.dropoff.longitude.toFixed(6)}
                          </p>
                        )}
                    </>
                  ) : (
                    <p className="text-slate-500">
                      Not applicable / not specified for this booking.
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-600">
                  <span>
                    Distance:{' '}
                    <strong className="text-slate-900">
                      {booking.distanceKm !== null ? `${booking.distanceKm} km` : 'N/A'}
                    </strong>
                  </span>
                  <span>
                    Est. ETA:{' '}
                    <strong className="text-slate-900">
                      {booking.estimatedArrivalMinutes !== null
                        ? `${booking.estimatedArrivalMinutes} min`
                        : 'N/A'}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-sm">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                <CalendarClock className="h-3.5 w-3.5 text-[#074139]" aria-hidden="true" />
                <span>Timeline & Billing</span>
              </h2>
              <dl className="space-y-2.5 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500 flex items-center gap-1">
                    <CreditCard className="h-3 w-3 text-slate-400" aria-hidden="true" />
                    <span>Estimated / Final Fare</span>
                  </dt>
                  <dd className="font-mono font-bold text-slate-900">
                    {formatCurrency(booking.estimatedFare)} /{' '}
                    {booking.finalFare !== null
                      ? formatCurrency(booking.finalFare)
                      : 'Pending'}
                    <span className="ml-2 text-[10px] font-sans uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                      {booking.paymentStatus}
                    </span>
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Created At</dt>
                  <dd className="text-slate-800">{formatDateTime(booking.createdAt)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Scheduled Time</dt>
                  <dd className="text-slate-800">
                    {booking.scheduledAt ? formatDateTime(booking.scheduledAt) : 'Instant dispatch'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Accepted Time</dt>
                  <dd className="text-slate-800">
                    {booking.acceptedAt ? formatDateTime(booking.acceptedAt) : 'Not recorded'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Arrived Time</dt>
                  <dd className="text-slate-800">
                    {booking.arrivedAt ? formatDateTime(booking.arrivedAt) : 'Not recorded'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Trip Start Time</dt>
                  <dd className="text-slate-800">
                    {booking.startedAt ? formatDateTime(booking.startedAt) : 'Not started'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Completed Time</dt>
                  <dd className="text-slate-800">
                    {booking.completedAt ? formatDateTime(booking.completedAt) : 'Not completed'}
                  </dd>
                </div>
                {(booking.status === 'CANCELLED' || booking.cancelReason) && (
                  <div className="rounded-lg bg-red-50 border border-red-200 p-3 space-y-1">
                    <div className="flex justify-between gap-2">
                      <dt className="font-semibold text-red-900">Cancelled At</dt>
                      <dd className="text-red-800">
                        {booking.cancelledAt ? formatDateTime(booking.cancelledAt) : 'N/A'}
                      </dd>
                    </div>
                    <p className="text-red-800">
                      Reason: {booking.cancelReason || 'No reason recorded'}
                    </p>
                  </div>
                )}
              </dl>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminBookingDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl bg-white border border-slate-200 p-10 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#074139]" aria-hidden="true" />
        </div>
      }
    >
      <BookingDetailContent />
    </Suspense>
  );
}
