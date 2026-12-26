'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Calendar,
  Eye,
  MapPin,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { useAdminBookingsQuery } from '@/hooks/useBookings';
import {
  BookingListItem,
  BookingStatus,
  BookingServiceType,
  PaginatedBookingsResponse,
} from '@/types/bookings';
import { BookingStatusBadge } from '@/components/booking/BookingStatusBadge';
import { BookingDetailsModal } from '@/components/booking/BookingDetailsModal';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  FormField,
  Input,
  KpiCard,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  Surface,
  SurfaceHeader,
  SurfaceTitle,
  TableSkeleton,
  useToast,
} from '@/components/ui';

const STATUSES: BookingStatus[] = [
  'PENDING',
  'ACCEPTED',
  'ARRIVED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
];

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asText(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined;
}

function asNumber(value: unknown): number | null | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return undefined;
}

function normalizeBooking(raw: unknown, index: number): BookingListItem | null {
  const item = asRecord(raw);
  if (!item) return null;
  const customer =
    asRecord(item.customer) ||
    asRecord(item.customerProfile) ||
    null;
  const crew =
    asRecord(item.assignedCrew) ||
    asRecord(item.crewProfile) ||
    asRecord(item.crew) ||
    asRecord(item.driver) ||
    asRecord(item.mechanic) ||
    null;
  const statusValue = String(item.status || item.bookingStatus || 'PENDING').toUpperCase();
  const status = STATUSES.includes(statusValue as BookingStatus)
    ? (statusValue as BookingStatus)
    : 'PENDING';
  const id =
    asText(item.id) ||
    asText(item._id) ||
    asText(item.bookingId) ||
    asText(item.bookingCode) ||
    `booking-${index}`;

  const serviceType: BookingServiceType =
    String(item.serviceType || '').toUpperCase().includes('MECHANIC')
      ? 'MECHANIC'
      : 'DRIVER';

  return {
    id,
    bookingCode: asText(item.bookingCode) || asText(item.bookingId),
    customerName:
      asText(customer?.name) ||
      [asText(customer?.firstName), asText(customer?.lastName)].filter(Boolean).join(' ') ||
      asText(item.customerName),
    customerPhone:
      asText(customer?.phoneNumber) ||
      asText(customer?.phone) ||
      asText(item.customerPhone),
    serviceType,
    crewName:
      asText(crew?.fullName) ||
      asText(crew?.name) ||
      [asText(crew?.firstName), asText(crew?.lastName)].filter(Boolean).join(' ') ||
      asText(item.crewName) ||
      asText(item.assignedCrewName),
    status,
    fare:
      asNumber(item.totalFare) ??
      asNumber(item.finalFare) ??
      asNumber(item.fare) ??
      asNumber(item.estimatedFare) ??
      null,
    createdAt: asText(item.createdAt) || asText(item.bookingCreatedAt),
    raw: item,
  };
}

function normalizeResponse(raw: unknown, page: number, limit: number): PaginatedBookingsResponse {
  const root = asRecord(raw);
  let bookingsRaw: unknown[] = [];

  if (Array.isArray(raw)) bookingsRaw = raw;
  else if (root) {
    for (const key of ['bookings', 'data', 'items', 'results']) {
      if (Array.isArray(root[key])) {
        bookingsRaw = root[key] as unknown[];
        break;
      }
    }
  }

  const bookings = bookingsRaw
    .map(normalizeBooking)
    .filter((item): item is BookingListItem => Boolean(item));

  const rootStats = root
    ? asRecord(root.stats) || asRecord(root.statistics) || asRecord(root.summary)
    : null;

  const total =
    (root && (asNumber(root.total) ?? asNumber(root.count) ?? asNumber(root.totalCount))) ??
    bookings.length;
  const responsePage = (root && asNumber(root.page)) ?? page;
  const responseLimit = (root && (asNumber(root.limit) ?? asNumber(root.pageSize))) ?? limit;
  const totalPages =
    (root && (asNumber(root.totalPages) ?? asNumber(root.pages))) ??
    Math.max(1, Math.ceil(total / responseLimit));

  return {
    bookings,
    total,
    page: responsePage,
    limit: responseLimit,
    totalPages,
    stats: rootStats
      ? {
          total: asNumber(rootStats.total) ?? undefined,
          pending: asNumber(rootStats.pending) ?? undefined,
          active: asNumber(rootStats.active) ?? undefined,
          completed: asNumber(rootStats.completed) ?? undefined,
          cancelled: asNumber(rootStats.cancelled) ?? undefined,
        }
      : undefined,
  };
}

export default function BookingsPage() {
  return (
    <Suspense
      fallback={
        <Surface variant="data">
          <TableSkeleton rows={5} cols={6} />
        </Surface>
      }
    >
      <BookingsContent />
    </Suspense>
  );
}

function BookingsContent() {
  const searchParams = useSearchParams();
  const toast = useToast();
  const initialSearch = searchParams.get('search') ?? '';
  const [statusFilter, setStatusFilter] = useState<BookingStatus | 'ALL'>('ALL');
  const [serviceFilter, setServiceFilter] = useState<BookingServiceType | 'ALL'>('ALL');
  const [dateMode, setDateMode] = useState<'ALL' | 'TODAY' | 'CUSTOM'>('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [page, setPage] = useState(1);
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const limit = 10;

  useEffect(() => {
    const paramSearch = searchParams.get('search');
    if (paramSearch !== null) {
      setSearchTerm(paramSearch);
      setPage(1);
    }
  }, [searchParams]);

  const dateRange = useMemo(() => {
    if (dateMode === 'TODAY') {
      return new Date().toISOString().slice(0, 10);
    }
    if (dateMode === 'CUSTOM' && startDate && endDate) {
      return `${startDate}_${endDate}`;
    }
    return undefined;
  }, [dateMode, startDate, endDate]);

  const filters = useMemo(
    () => ({
      status: statusFilter === 'ALL' ? undefined : statusFilter,
      serviceType: serviceFilter === 'ALL' ? undefined : serviceFilter,
      dateRange,
      search: searchTerm.trim() || undefined,
      page,
      limit,
    }),
    [statusFilter, serviceFilter, dateRange, searchTerm, page]
  );

  const query = useAdminBookingsQuery(filters);
  const response = normalizeResponse(query.data, page, limit);
  const bookings = response.bookings;

  const stats = useMemo(() => {
    if (response.stats) {
      return {
        total: response.stats.total ?? response.total,
        pending: response.stats.pending ?? bookings.filter((b) => b.status === 'PENDING').length,
        active:
          response.stats.active ??
          bookings.filter((b) => ['ACCEPTED', 'ARRIVED', 'IN_PROGRESS'].includes(b.status)).length,
        completed:
          response.stats.completed ?? bookings.filter((b) => b.status === 'COMPLETED').length,
        cancelled:
          response.stats.cancelled ?? bookings.filter((b) => b.status === 'CANCELLED').length,
      };
    }
    return {
      total: response.total,
      pending: bookings.filter((b) => b.status === 'PENDING').length,
      active: bookings.filter((b) => ['ACCEPTED', 'ARRIVED', 'IN_PROGRESS'].includes(b.status)).length,
      completed: bookings.filter((b) => b.status === 'COMPLETED').length,
      cancelled: bookings.filter((b) => b.status === 'CANCELLED').length,
    };
  }, [response, bookings]);

  const hasFilters =
    statusFilter !== 'ALL' ||
    serviceFilter !== 'ALL' ||
    dateMode !== 'ALL' ||
    searchTerm.trim().length > 0;

  const resetFilters = () => {
    setStatusFilter('ALL');
    setServiceFilter('ALL');
    setDateMode('ALL');
    setStartDate('');
    setEndDate('');
    setSearchTerm('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Command Central · Live Dispatch"
        title="Dispatch"
        accentTitle="Operations"
        description="Monitor customer rides and RSA mechanic breakdown jobs across live booking operations."
        actions={
          <>
            <Link
              href="/admin/live-map"
              className="ob-glass-btn-dark h-8 px-3 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5"
            >
              <MapPin className="h-3.5 w-3.5 text-[#D5E24A]" />
              <span>Spatial Map</span>
            </Link>
            <Button
              variant="dark-glass"
              size="sm"
              onClick={() => query.refetch()}
              loading={query.isFetching}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              {query.isFetching ? 'Syncing…' : 'Refresh'}
            </Button>
          </>
        }
      />

      {/* Status KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <KpiCard title="Total Bookings" value={stats.total} isLoading={query.isLoading} />
        <KpiCard title="Pending" value={stats.pending} variant="amber" isLoading={query.isLoading} />
        <KpiCard title="Active Dispatch" value={stats.active} variant="blue" isLoading={query.isLoading} />
        <KpiCard title="Completed" value={stats.completed} variant="emerald" isLoading={query.isLoading} />
        <KpiCard
          title="Cancelled"
          value={stats.cancelled}
          variant="rose"
          isLoading={query.isLoading}
          className="col-span-2 lg:col-span-1"
        />
      </div>

      {/* Filter Bar */}
      <Surface variant="glass" padding="sm" className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          <FormField label="Booking Code / Phone">
            <SearchInput
              value={searchTerm}
              onChange={(val) => {
                setSearchTerm(val);
                setPage(1);
              }}
              placeholder="e.g. OB-123456 or +91..."
            />
          </FormField>

          <FormField label="Booking Status">
            <Select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as BookingStatus | 'ALL');
                setPage(1);
              }}
            >
              <option value="ALL">All Statuses</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status.replace('_', ' ')}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Service Type">
            <Select
              value={serviceFilter}
              onChange={(event) => {
                setServiceFilter(event.target.value as BookingServiceType | 'ALL');
                setPage(1);
              }}
            >
              <option value="ALL">All Services</option>
              <option value="DRIVER">Driver</option>
              <option value="MECHANIC">Mechanic</option>
            </Select>
          </FormField>

          <FormField label="Date Window">
            <Select
              value={dateMode}
              onChange={(event) => {
                setDateMode(event.target.value as 'ALL' | 'TODAY' | 'CUSTOM');
                setPage(1);
              }}
            >
              <option value="ALL">All dates</option>
              <option value="TODAY">Today</option>
              <option value="CUSTOM">Custom range</option>
            </Select>
          </FormField>
        </div>

        {(dateMode === 'CUSTOM' || hasFilters) && (
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-2 border-t border-[#101817]/[0.07]">
            {dateMode === 'CUSTOM' ? (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
                <FormField label="Start Date">
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(event) => {
                      setStartDate(event.target.value);
                      setPage(1);
                    }}
                  />
                </FormField>
                <FormField label="End Date">
                  <Input
                    type="date"
                    value={endDate}
                    min={startDate}
                    onChange={(event) => {
                      setEndDate(event.target.value);
                      setPage(1);
                    }}
                  />
                </FormField>
              </div>
            ) : (
              <span className="text-[11px] font-medium text-[#52645D]">
                Showing filtered dispatch records
              </span>
            )}

            {hasFilters && (
              <Button
                variant="secondary"
                size="sm"
                onClick={resetFilters}
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                className="self-end"
              >
                Reset filters
              </Button>
            )}
          </div>
        )}
      </Surface>

      {/* High-Legibility Data Surface */}
      <Surface variant="data" className="overflow-hidden">
        <SurfaceHeader>
          <div className="flex items-center gap-2">
            <SurfaceTitle>Booking Queue</SurfaceTitle>
            <Badge variant="neutral" size="xs" className="tabular-nums">
              {response.total} total
            </Badge>
          </div>
          <span className="text-[11px] font-medium text-[#52645D] tabular-nums">
            Page {response.page} of {response.totalPages}
          </span>
        </SurfaceHeader>

        {query.isLoading ? (
          <TableSkeleton rows={6} cols={7} />
        ) : query.isError ? (
          <ErrorState
            title="Failed to load bookings"
            message={query.error?.message || 'Unable to retrieve booking operations.'}
            onRetry={() => query.refetch()}
          />
        ) : bookings.length === 0 ? (
          <EmptyState
            icon={<Calendar className="h-5 w-5" />}
            title="No bookings match these filters"
            description="Adjust or reset the search term, status, service type, or date window."
            action={
              hasFilters ? (
                <Button variant="secondary" size="sm" onClick={resetFilters}>
                  Reset filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[860px] text-left border-collapse">
                <thead className="border-b border-[#101817]/[0.08] bg-[#F2F6F3]">
                  <tr>
                    {[
                      'Booking ID',
                      'Customer',
                      'Service Type',
                      'Assigned Crew',
                      'Status',
                      'Fare',
                      'Created At',
                      'Actions',
                    ].map((heading, idx) => (
                      <th
                        key={heading}
                        className={`px-4 py-3 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#394A43] ${
                          idx === 5 ? 'text-right' : idx === 7 ? 'text-right' : ''
                        }`}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#101817]/[0.06] text-xs">
                  {bookings.map((booking) => (
                    <tr key={booking.id} className="hover:bg-[#EAF2EF]/55 transition-colors">
                      <td className="px-4 py-3.5 font-mono font-bold text-[#101817] whitespace-nowrap">
                        {booking.bookingCode || booking.id}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#101817]">
                          {booking.customerName || 'Not available'}
                        </p>
                        {booking.customerPhone && (
                          <p className="mt-0.5 text-[11px] text-[#52645D] font-mono">
                            {booking.customerPhone}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant={booking.serviceType === 'MECHANIC' ? 'amber' : 'lime'}
                          size="xs"
                        >
                          {booking.serviceType === 'MECHANIC' ? 'Mechanic' : 'Driver'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#101817]">
                        {booking.crewName || (
                          <span className="text-[#52645D] italic font-normal">Not assigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <BookingStatusBadge status={booking.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-[#101817] tabular-nums whitespace-nowrap">
                        {booking.fare == null ? '—' : formatCurrency(booking.fare)}
                      </td>
                      <td className="px-4 py-3.5 text-[11px] text-[#52645D] whitespace-nowrap tabular-nums">
                        {formatDateTime(booking.createdAt || '')}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() => setSelectedBookingId(booking.id)}
                          leftIcon={<Eye className="h-3.5 w-3.5" />}
                        >
                          Inspect
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List (< md) */}
            <div className="md:hidden divide-y divide-[#101817]/[0.07]">
              {bookings.map((booking) => (
                <div key={booking.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs font-bold text-[#101817]">
                        {booking.bookingCode || booking.id}
                      </p>
                      <p className="text-xs font-semibold text-[#394A43] mt-0.5">
                        {booking.customerName || 'Not available'}
                      </p>
                    </div>
                    <BookingStatusBadge status={booking.status} />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#52645D]">
                    <span>
                      {booking.serviceType === 'MECHANIC' ? 'Mechanic' : 'Driver'} ·{' '}
                      {booking.crewName || 'Unassigned'}
                    </span>
                    <span className="font-bold text-[#101817] tabular-nums">
                      {booking.fare == null ? '—' : formatCurrency(booking.fare)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[10.5px] text-[#52645D]">
                      {formatDateTime(booking.createdAt || '')}
                    </span>
                    <Button
                      variant="secondary"
                      size="xs"
                      onClick={() => setSelectedBookingId(booking.id)}
                      leftIcon={<Eye className="h-3.5 w-3.5" />}
                    >
                      Inspect
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {!query.isLoading && !query.isError && response.totalPages > 1 && (
          <Pagination
            page={response.page}
            totalPages={response.totalPages}
            totalItems={response.total}
            itemLabel="bookings"
            onPageChange={setPage}
          />
        )}
      </Surface>

      <BookingDetailsModal
        isOpen={Boolean(selectedBookingId)}
        bookingId={selectedBookingId}
        onClose={() => setSelectedBookingId(null)}
        onCancelled={() => {
          toast.success('Booking cancelled successfully.', 'Dispatch Updated');
          query.refetch();
        }}
      />
    </div>
  );
}
