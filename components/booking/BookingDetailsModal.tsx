'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  Wallet,
} from 'lucide-react';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { BookingDetail, BookingStatus } from '@/types/bookings';
import { useBookingDetailQuery } from '@/hooks/useBookings';
import { BookingStatusBadge } from './BookingStatusBadge';
import { CancelBookingModal } from './CancelBookingModal';
import { Badge, Button, ErrorState, Modal, Skeleton } from '@/components/ui';

interface BookingDetailsModalProps {
  isOpen: boolean;
  bookingId: string | null;
  onClose: () => void;
  onCancelled: () => void;
}

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined;
}

function numberValue(value: unknown): number | null | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : typeof value === 'string' && value.trim() && Number.isFinite(Number(value))
      ? Number(value)
      : undefined;
}

function normalizeDetail(raw: unknown): BookingDetail | null {
  const root = record(raw);
  if (!root) return null;
  const payload = record(root.booking) || record(root.data) || root;
  const customer = record(payload.customer) || record(payload.customerProfile) || null;
  const crew =
    record(payload.assignedCrew) ||
    record(payload.crewProfile) ||
    record(payload.crew) ||
    record(payload.driver) ||
    record(payload.mechanic) ||
    null;
  const crewUser = record(crew?.user);
  const pickup = record(payload.pickup) || record(payload.pickupLocation);
  const destination = record(payload.destination) || record(payload.destinationLocation);
  const vehicle = record(payload.vehicle) || record(payload.vehicleDetails);
  const fare = record(payload.fare) || record(payload.fareBreakdown) || record(payload.pricing);
  const earnings =
    record(payload.earnings) || record(payload.earningLedger) || record(payload.commission);

  const statusValue = String(payload.status || payload.bookingStatus || 'PENDING').toUpperCase();
  const statuses: BookingStatus[] = [
    'PENDING',
    'ACCEPTED',
    'ARRIVED',
    'IN_PROGRESS',
    'COMPLETED',
    'CANCELLED',
  ];
  const status = statuses.includes(statusValue as BookingStatus)
    ? (statusValue as BookingStatus)
    : 'PENDING';
  const id =
    text(payload.id) ||
    text(payload._id) ||
    text(payload.bookingId) ||
    text(payload.bookingCode) ||
    '';

  const timestamps: Record<string, string> = {};
  [
    'createdAt',
    'acceptedAt',
    'arrivedAt',
    'startedAt',
    'inProgressAt',
    'completedAt',
    'cancelledAt',
    'updatedAt',
  ].forEach((key) => {
    const value = text(payload[key]);
    if (value) timestamps[key] = value;
  });

  return {
    id,
    bookingCode: text(payload.bookingCode) || text(payload.bookingId),
    customerName:
      text(customer?.name) ||
      [text(customer?.firstName), text(customer?.lastName)].filter(Boolean).join(' ') ||
      text(payload.customerName),
    customerPhone:
      text(customer?.phoneNumber) || text(customer?.phone) || text(payload.customerPhone),
    customerEmail: text(customer?.email) || text(payload.customerEmail),
    crewName:
      text(crew?.fullName) ||
      text(crew?.name) ||
      [text(crew?.firstName), text(crew?.lastName)].filter(Boolean).join(' ') ||
      text(payload.crewName) ||
      text(payload.assignedCrewName),
    crewPhone:
      text(crew?.phoneNumber) ||
      text(crew?.phone) ||
      text(crewUser?.phoneNumber) ||
      text(payload.crewPhone),
    crewProfile:
      text(crew?.profile) ||
      text(crew?.profileType) ||
      text(crew?.serviceType) ||
      (typeof payload.crewProfile === 'string' ? text(payload.crewProfile) : undefined),
    serviceType: String(payload.serviceType || '').toUpperCase().includes('MECHANIC')
      ? 'MECHANIC'
      : 'DRIVER',
    status,
    fare:
      numberValue(payload.finalFare) ??
      numberValue(payload.fare) ??
      numberValue(payload.totalFare) ??
      numberValue(payload.estimatedFare) ??
      numberValue(fare?.total),
    createdAt: text(payload.createdAt),
    pickupLocation:
      text(payload.pickupLocation) ||
      text(payload.pickupAddress) ||
      text(pickup?.address) ||
      text(pickup?.name),
    destinationLocation:
      text(payload.destinationLocation) ||
      text(payload.destinationAddress) ||
      text(payload.dropoffAddress) ||
      text(destination?.address) ||
      text(destination?.name),
    pickupCoordinates:
      text(payload.pickupCoordinates) ||
      (pickup?.latitude !== undefined && pickup?.longitude !== undefined
        ? `${String(pickup.latitude)}, ${String(pickup.longitude)}`
        : payload.pickupLat !== undefined && payload.pickupLng !== undefined
          ? `${String(payload.pickupLat)}, ${String(payload.pickupLng)}`
          : undefined),
    destinationCoordinates:
      text(payload.destinationCoordinates) ||
      (destination?.latitude !== undefined && destination?.longitude !== undefined
        ? `${String(destination.latitude)}, ${String(destination.longitude)}`
        : payload.dropoffLat !== undefined && payload.dropoffLng !== undefined
          ? `${String(payload.dropoffLat)}, ${String(payload.dropoffLng)}`
          : undefined),
    vehicleClass: text(payload.vehicleClass) || text(vehicle?.class) || text(vehicle?.type),
    vehicleDetails:
      text(payload.vehicleDetails) || text(vehicle?.model) || text(vehicle?.registrationNumber),
    baseFare:
      numberValue(payload.baseFare) ?? numberValue(fare?.baseFare) ?? numberValue(fare?.base),
    surgeMultiplier: numberValue(payload.surgeMultiplier) ?? numberValue(fare?.surgeMultiplier),
    discount: numberValue(payload.discount) ?? numberValue(fare?.discount),
    totalFare:
      numberValue(payload.totalFare) ??
      numberValue(payload.finalFare) ??
      numberValue(payload.estimatedFare) ??
      numberValue(fare?.total),
    platformCommission:
      numberValue(payload.platformCommission) ??
      numberValue(earnings?.platformCommission) ??
      numberValue(earnings?.platform),
    crewEarnings:
      numberValue(payload.crewEarnings) ??
      numberValue(earnings?.crewEarnings) ??
      numberValue(earnings?.crew),
    otpVerified:
      typeof payload.otpVerified === 'boolean'
        ? payload.otpVerified
        : typeof payload.startOtpVerified === 'boolean'
          ? payload.startOtpVerified
          : null,
    timestamps,
    cancellationReason: text(payload.cancellationReason) || text(payload.cancelReason),
  };
}

export function BookingDetailsModal({
  isOpen,
  bookingId,
  onClose,
  onCancelled,
}: BookingDetailsModalProps) {
  const [cancelOpen, setCancelOpen] = useState(false);
  const { data, isLoading, isError, error, refetch } = useBookingDetailQuery(bookingId || '');
  const booking = normalizeDetail(data);

  const timeline: Array<{ status: BookingStatus; timestamp?: string }> = [
    { status: 'PENDING', timestamp: booking?.timestamps?.createdAt },
    { status: 'ACCEPTED', timestamp: booking?.timestamps?.acceptedAt },
    { status: 'ARRIVED', timestamp: booking?.timestamps?.arrivedAt },
    {
      status: 'IN_PROGRESS',
      timestamp: booking?.timestamps?.startedAt || booking?.timestamps?.inProgressAt,
    },
    { status: 'COMPLETED', timestamp: booking?.timestamps?.completedAt },
  ];

  return (
    <>
      <Modal
        isOpen={Boolean(isOpen && bookingId)}
        onClose={onClose}
        title="Booking Inspection"
        subtitle={booking?.bookingCode || bookingId || ''}
        icon={<ShieldCheck className="h-4 w-4" />}
        maxWidth="3xl"
        footer={
          booking && booking.status !== 'CANCELLED' ? (
            <div className="w-full flex items-center justify-between gap-3">
              <Button variant="secondary" size="sm" onClick={onClose}>
                Close
              </Button>
              <Button
                variant="outline-danger"
                size="sm"
                onClick={() => setCancelOpen(true)}
                leftIcon={<AlertTriangle className="h-3.5 w-3.5" />}
              >
                Cancel booking
              </Button>
            </div>
          ) : (
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
          )
        }
      >
        {isLoading ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Skeleton className="h-16" />
              <Skeleton className="h-16" />
            </div>
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
        ) : isError || !booking ? (
          <ErrorState
            title="Failed to load booking details"
            message={error?.message || 'Unable to retrieve booking information.'}
            onRetry={() => refetch()}
          />
        ) : (
          <div className="space-y-4">
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InfoCard icon={<Calendar className="h-4 w-4" />} label="Booking Status">
                <BookingStatusBadge status={booking.status} />
              </InfoCard>
              <InfoCard icon={<Clock className="h-4 w-4" />} label="Created At">
                <span className="font-semibold text-[#101817] tabular-nums">
                  {formatDateTime(booking.createdAt || '')}
                </span>
              </InfoCard>
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Section title="Customer Information" icon={<User className="h-4 w-4" />}>
                <p className="font-bold text-[#101817]">{booking.customerName || 'Not available'}</p>
                {booking.customerPhone && (
                  <TextRow icon={<Phone className="h-3.5 w-3.5" />} value={booking.customerPhone} />
                )}
                {booking.customerEmail && (
                  <p className="text-[#52645D] mt-0.5">{booking.customerEmail}</p>
                )}
              </Section>
              <Section title="Assigned Crew" icon={<ShieldCheck className="h-4 w-4" />}>
                <p className="font-bold text-[#101817]">{booking.crewName || 'Not assigned'}</p>
                {booking.crewPhone && (
                  <TextRow icon={<Phone className="h-3.5 w-3.5" />} value={booking.crewPhone} />
                )}
                {booking.crewProfile && (
                  <p className="text-[#52645D] mt-0.5">{booking.crewProfile}</p>
                )}
                <Badge
                  variant={booking.serviceType === 'MECHANIC' ? 'amber' : 'lime'}
                  size="xs"
                  className="mt-2"
                >
                  {booking.serviceType === 'MECHANIC' ? 'Mechanic' : 'Driver'}
                </Badge>
              </Section>
            </div>

            <Section
              title={
                booking.serviceType === 'MECHANIC'
                  ? 'Breakdown & Service Location'
                  : 'Location Information'
              }
              icon={<MapPin className="h-4 w-4" />}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="ob-inset-panel rounded-xl p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#52645D]">
                    Pickup / Breakdown
                  </p>
                  <p className="mt-1 font-medium text-[#101817]">
                    {booking.pickupLocation || 'Not available'}
                  </p>
                  {booking.pickupCoordinates && (
                    <p className="text-[#52645D] font-mono text-[11px] mt-1">
                      {booking.pickupCoordinates}
                    </p>
                  )}
                </div>
                <div className="ob-inset-panel rounded-xl p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#52645D]">
                    Destination
                  </p>
                  <p className="mt-1 font-medium text-[#101817]">
                    {booking.destinationLocation || 'Not available'}
                  </p>
                  {booking.destinationCoordinates && (
                    <p className="text-[#52645D] font-mono text-[11px] mt-1">
                      {booking.destinationCoordinates}
                    </p>
                  )}
                </div>
              </div>
            </Section>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Section title="Vehicle Information" icon={<Car className="h-4 w-4" />}>
                <p className="font-semibold text-[#101817]">
                  {booking.vehicleClass || 'Not available'}
                </p>
                {booking.vehicleDetails && (
                  <p className="text-[#52645D] mt-1 font-mono text-[11px]">
                    {booking.vehicleDetails}
                  </p>
                )}
              </Section>

              <Section title="Start OTP Verification" icon={<ShieldCheck className="h-4 w-4" />}>
                <Badge
                  variant={
                    booking.otpVerified ? 'emerald' : booking.otpVerified === false ? 'amber' : 'neutral'
                  }
                  size="xs"
                >
                  {booking.otpVerified === null
                    ? 'Status unavailable'
                    : booking.otpVerified
                      ? 'Verified'
                      : 'Not verified'}
                </Badge>
              </Section>
            </div>

            <Section title="Fare & Commission" icon={<Wallet className="h-4 w-4" />}>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <FareItem
                  label="Base Fare"
                  value={booking.baseFare == null ? '—' : formatCurrency(booking.baseFare)}
                />
                <FareItem
                  label="Surge"
                  value={booking.surgeMultiplier == null ? '—' : `${booking.surgeMultiplier}×`}
                />
                <FareItem
                  label="Discount"
                  value={booking.discount == null ? '—' : formatCurrency(booking.discount)}
                />
                <FareItem
                  label="Platform 15%"
                  value={
                    booking.platformCommission == null
                      ? '—'
                      : formatCurrency(booking.platformCommission)
                  }
                />
                <FareItem
                  label="Crew 85%"
                  value={booking.crewEarnings == null ? '—' : formatCurrency(booking.crewEarnings)}
                />
              </div>
              <div className="mt-3 pt-3 border-t border-[#101817]/[0.08] flex items-center justify-between">
                <span className="text-xs font-bold text-[#394A43]">Total Fare</span>
                <span className="text-sm font-bold text-[#101817] tabular-nums">
                  {booking.totalFare == null ? 'Not available' : formatCurrency(booking.totalFare)}
                </span>
              </div>
            </Section>

            <Section title="Booking Timeline" icon={<Clock className="h-4 w-4" />}>
              <div className="space-y-2">
                {timeline.map((step) => {
                  const done = Boolean(step.timestamp);
                  return (
                    <div
                      key={step.status}
                      className="flex items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 bg-[#F4F8F5]"
                    >
                      <span className="inline-flex items-center gap-2 font-semibold text-xs">
                        <CheckCircle2
                          className={`h-3.5 w-3.5 ${done ? 'text-[#1B744C]' : 'text-[#A3B197]'}`}
                        />
                        <span className={done ? 'text-[#101817]' : 'text-[#52645D]'}>
                          {step.status.replace('_', ' ')}
                        </span>
                      </span>
                      <span className="text-[11px] font-mono text-[#52645D] tabular-nums">
                        {step.timestamp ? formatDateTime(step.timestamp) : 'Pending'}
                      </span>
                    </div>
                  );
                })}
                {booking.status === 'CANCELLED' && (
                  <div className="rounded-xl border border-[#C83731]/25 bg-[#C83731]/10 p-3 space-y-1">
                    <p className="font-bold text-[#C83731]">
                      CANCELLED · {formatDateTime(booking.timestamps?.cancelledAt || '')}
                    </p>
                    {booking.cancellationReason && (
                      <p className="text-[#101817]">Reason: {booking.cancellationReason}</p>
                    )}
                  </div>
                )}
              </div>
            </Section>
          </div>
        )}
      </Modal>

      {bookingId && (
        <CancelBookingModal
          isOpen={cancelOpen}
          bookingId={bookingId}
          bookingCode={booking?.bookingCode}
          onClose={() => setCancelOpen(false)}
          onSuccess={async () => {
            onCancelled();
            await refetch();
          }}
        />
      )}
    </>
  );
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[#101817]/[0.08] bg-white p-4 shadow-2xs">
      <h4 className="mb-3 flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.09em] text-[#52645D]">
        {icon}
        {title}
      </h4>
      <div className="text-xs text-[#394A43]">{children}</div>
    </section>
  );
}

function InfoCard({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-[#101817]/[0.08] bg-white p-4 flex items-center gap-3 shadow-2xs">
      <div className="ob-clay-icon h-9 w-9 rounded-xl bg-[#EAF2EF] text-[#101817] flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="text-xs">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#52645D]">{label}</p>
        <div className="mt-1">{children}</div>
      </div>
    </div>
  );
}

function TextRow({ icon, value }: { icon: React.ReactNode; value: string }) {
  return (
    <p className="mt-1 flex items-center gap-1.5 text-[#52645D] font-mono text-[11px]">
      {icon}
      {value}
    </p>
  );
}

function FareItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="ob-inset-panel rounded-xl p-2.5">
      <p className="text-[10px] font-semibold uppercase text-[#52645D]">{label}</p>
      <p className="mt-1 font-bold text-[#101817] tabular-nums">{value}</p>
    </div>
  );
}
