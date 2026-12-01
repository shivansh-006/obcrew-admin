import { normalizeCrewLocation } from '@/lib/api/live-map';
import {
  sanitizeTelemetryHeading,
  sanitizeTelemetrySpeed,
} from '@/lib/live-map/telemetry-format';
import {
  BookingStatus,
  BookingStatusUpdateEvent,
  CrewCoordinateLocation,
  CrewLocationOfflineEvent,
  CrewLocationUpdateEvent,
  SurveillanceCrewDetailResponse,
  SurveillanceCrewMember,
  SurveillanceListResponse,
} from '@/types/live-map';

function mergeTelemetryMetrics(
  normalized: CrewCoordinateLocation,
  event: CrewLocationUpdateEvent,
  previous: CrewCoordinateLocation | null | undefined
): CrewCoordinateLocation {
  const hasMalformedSpeed =
    event?.speed !== undefined &&
    event?.speed !== null &&
    normalized.speed === null;
  const hasMalformedHeading =
    event?.heading !== undefined &&
    event?.heading !== null &&
    normalized.heading === null;

  return {
    ...normalized,
    speed: hasMalformedSpeed
      ? sanitizeTelemetrySpeed(previous?.speed)
      : normalized.speed ?? null,
    heading: hasMalformedHeading
      ? sanitizeTelemetryHeading(previous?.heading)
      : normalized.heading ?? null,
  };
}

export interface ReconcileResult<T> {
  next: T | undefined;
  matched: boolean;
  matchedCrewId?: string;
  needsSync: boolean;
}

export function matchesCrewId(
  member: Pick<SurveillanceCrewMember, 'id' | 'telemetryCrewId'>,
  incomingCrewId: string
): boolean {
  if (
    typeof member.telemetryCrewId === 'string' &&
    member.telemetryCrewId.trim().length > 0
  ) {
    return member.telemetryCrewId === incomingCrewId;
  }
  return member.id === incomingCrewId;
}

/**
 * Applies a verified `crew:location:update` WebSocket event to the cached REST
 * surveillance list without touching unrelated entries or recreating markers.
 * Never trusts client/event identity, name, role, or activeBookingCode over REST DB state.
 */
export function reconcileLocationUpdate(
  current: SurveillanceListResponse | undefined,
  event: CrewLocationUpdateEvent
): ReconcileResult<SurveillanceListResponse> {
  const crewId = typeof event?.crewId === 'string' ? event.crewId.trim() : '';
  const location = normalizeCrewLocation({
    latitude: event?.latitude,
    longitude: event?.longitude,
    speed: event?.speed,
    heading: event?.heading,
    updatedAt: event?.updatedAt ?? null,
  });

  if (!crewId || !location) {
    return { next: current, matched: true, needsSync: false };
  }

  if (!current || !Array.isArray(current.data)) {
    return { next: current, matched: false, needsSync: false };
  }

  const idx = current.data.findIndex((member) => matchesCrewId(member, crewId));
  if (idx === -1) {
    return { next: current, matched: false, needsSync: true };
  }

  const existing = current.data[idx];
  const nextBusy = existing.isBusy;
  const nextLiveStatus =
    nextBusy || Boolean(existing.activeBookingCode) ? 'ON_TRIP' : 'IDLE';

  const updatedMember: SurveillanceCrewMember = {
    ...existing,
    isOnline: true,
    liveStatus: nextLiveStatus,
    location: mergeTelemetryMetrics(location, event, existing.location),
  };

  const nextData = [...current.data];
  nextData[idx] = updatedMember;

  // obpark-maps omits DB booking state (activeBookingId: null on pings); only flag
  // drift when telemetry reports a booking ID that the cached DB record lacks.
  const hasBookingDrift =
    Boolean(event.activeBookingId) && !existing.activeBookingCode;

  return {
    next: {
      ...current,
      liveLocation: 'available',
      data: nextData,
    },
    matched: true,
    matchedCrewId: existing.id,
    needsSync: hasBookingDrift,
  };
}

/**
 * Applies an explicit `crew:location:offline` WebSocket transition while keeping
 * last-known coordinates so Step 4's gray offline indicator remains inspectable.
 */
export function reconcileOfflineEvent(
  current: SurveillanceListResponse | undefined,
  event: CrewLocationOfflineEvent
): ReconcileResult<SurveillanceListResponse> {
  const crewId = typeof event?.crewId === 'string' ? event.crewId.trim() : '';
  if (!crewId) {
    return { next: current, matched: true, needsSync: false };
  }

  if (!current || !Array.isArray(current.data)) {
    return { next: current, matched: false, needsSync: false };
  }

  const idx = current.data.findIndex((member) => matchesCrewId(member, crewId));
  if (idx === -1) {
    return { next: current, matched: false, needsSync: false };
  }

  const existing = current.data[idx];
  const updatedLocation = existing.location
    ? {
        ...existing.location,
        speed: null,
        heading: null,
        updatedAt:
          typeof event.updatedAt === 'string' && event.updatedAt.trim().length > 0
            ? event.updatedAt
            : existing.location.updatedAt,
      }
    : null;

  const updatedMember: SurveillanceCrewMember = {
    ...existing,
    isOnline: false,
    isBusy: false,
    liveStatus: 'OFFLINE',
    location: updatedLocation,
  };

  const nextData = [...current.data];
  nextData[idx] = updatedMember;

  return {
    next: {
      ...current,
      data: nextData,
    },
    matched: true,
    matchedCrewId: existing.id,
    needsSync: false,
  };
}

/**
 * Synchronizes an open detail cache entry when its crew receives a location update.
 */
export function reconcileDetailLocationUpdate(
  detail: SurveillanceCrewDetailResponse | undefined,
  event: CrewLocationUpdateEvent
): SurveillanceCrewDetailResponse | undefined {
  if (!detail) return detail;
  const location = normalizeCrewLocation({
    latitude: event?.latitude,
    longitude: event?.longitude,
    speed: event?.speed,
    heading: event?.heading,
    updatedAt: event?.updatedAt ?? null,
  });
  if (!location) return detail;

  return {
    ...detail,
    isOnline: true,
    liveStatus:
      detail.isBusy || Boolean(detail.activeBookingCode) ? 'ON_TRIP' : 'IDLE',
    location: mergeTelemetryMetrics(location, event, detail.location),
    liveLocation: 'available',
  };
}

/**
 * Synchronizes an open detail cache entry on explicit offline transition.
 */
export function reconcileDetailOfflineEvent(
  detail: SurveillanceCrewDetailResponse | undefined,
  event: CrewLocationOfflineEvent
): SurveillanceCrewDetailResponse | undefined {
  if (!detail) return detail;
  return {
    ...detail,
    isOnline: false,
    isBusy: false,
    liveStatus: 'OFFLINE',
    location: detail.location
      ? {
          ...detail.location,
          speed: null,
          heading: null,
          updatedAt:
            typeof event.updatedAt === 'string' && event.updatedAt.trim().length > 0
              ? event.updatedAt
              : detail.location.updatedAt,
        }
      : null,
  };
}

const VALID_BOOKING_STATUS_SET = new Set<BookingStatus>([
  'PENDING',
  'ACCEPTED',
  'ARRIVED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'SCHEDULED',
]);

const ACTIVE_BOOKING_STATUS_SET = new Set<BookingStatus>([
  'ACCEPTED',
  'ARRIVED',
  'IN_PROGRESS',
]);

const MAX_TRACKER_SIZE = 2000;

export interface BookingSyncTracker {
  shouldAccept(event: BookingStatusUpdateEvent): boolean;
  reset(): void;
}

export function createBookingSyncTracker(): BookingSyncTracker {
  const seenEventIds = new Set<string>();
  const sequenceByBookingId = new Map<string, number>();

  return {
    shouldAccept(event: BookingStatusUpdateEvent): boolean {
      if (!event || typeof event !== 'object') return false;
      const bookingId =
        typeof event.bookingId === 'string' ? event.bookingId.trim() : '';
      const bookingCode =
        typeof event.bookingCode === 'string' ? event.bookingCode.trim() : '';
      const eventId =
        typeof event.eventId === 'string' ? event.eventId.trim() : '';

      if (
        !bookingId ||
        !bookingCode ||
        !VALID_BOOKING_STATUS_SET.has(event.status) ||
        typeof event.sequence !== 'number' ||
        !Number.isFinite(event.sequence)
      ) {
        return false;
      }

      if (eventId && seenEventIds.has(eventId)) {
        return false;
      }

      const prevSeq = sequenceByBookingId.get(bookingId);
      if (prevSeq !== undefined && event.sequence < prevSeq) {
        return false;
      }

      if (eventId) {
        if (seenEventIds.size >= MAX_TRACKER_SIZE) {
          const oldest = seenEventIds.values().next().value;
          if (oldest) seenEventIds.delete(oldest);
        }
        seenEventIds.add(eventId);
      }

      if (sequenceByBookingId.size >= MAX_TRACKER_SIZE) {
        const oldestKey = sequenceByBookingId.keys().next().value;
        if (oldestKey) sequenceByBookingId.delete(oldestKey);
      }
      sequenceByBookingId.set(bookingId, event.sequence);
      return true;
    },
    reset(): void {
      seenEventIds.clear();
      sequenceByBookingId.clear();
    },
  };
}

export interface BookingReconcileResult extends ReconcileResult<SurveillanceListResponse> {
  releasedCrewIds: string[];
  ignored?: boolean;
}

function isTargetCrewMatch(
  member: Pick<SurveillanceCrewMember, 'id' | 'telemetryCrewId'>,
  crewProfileId: string | null,
  crewId: string | null
): boolean {
  if (crewProfileId && member.id === crewProfileId) return true;
  if (crewId && matchesCrewId(member, crewId)) return true;
  return false;
}

/**
 * Applies a verified `booking:status:update` event to the surveillance list cache,
 * handling ACTIVE <-> IDLE transitions, crew reassignment, and deduplication/ordering.
 */
export function reconcileBookingStatusUpdate(
  current: SurveillanceListResponse | undefined,
  event: BookingStatusUpdateEvent,
  tracker?: BookingSyncTracker
): BookingReconcileResult {
  if (
    !event ||
    typeof event !== 'object' ||
    typeof event.bookingId !== 'string' ||
    !event.bookingId.trim() ||
    typeof event.bookingCode !== 'string' ||
    !event.bookingCode.trim() ||
    !VALID_BOOKING_STATUS_SET.has(event.status)
  ) {
    return { next: current, matched: false, needsSync: false, releasedCrewIds: [], ignored: true };
  }

  if (tracker && !tracker.shouldAccept(event)) {
    return { next: current, matched: false, needsSync: false, releasedCrewIds: [], ignored: true };
  }

  if (!current || !Array.isArray(current.data)) {
    return { next: current, matched: false, needsSync: false, releasedCrewIds: [] };
  }

  const bookingId = event.bookingId.trim();
  const bookingCode = event.bookingCode.trim();
  const targetCrewId = typeof event.crewId === 'string' && event.crewId.trim() ? event.crewId.trim() : null;
  const targetProfileId =
    typeof event.crewProfileId === 'string' && event.crewProfileId.trim()
      ? event.crewProfileId.trim()
      : null;
  const prevCrewId =
    typeof event.previousCrewId === 'string' && event.previousCrewId.trim()
      ? event.previousCrewId.trim()
      : null;
  const prevProfileId =
    typeof event.previousCrewProfileId === 'string' && event.previousCrewProfileId.trim()
      ? event.previousCrewProfileId.trim()
      : null;

  const isActive = ACTIVE_BOOKING_STATUS_SET.has(event.status);
  let matchedCrewId: string | undefined;
  const releasedCrewIds: string[] = [];
  let changed = false;

  const nextData = current.data.map((member) => {
    const isTarget = isTargetCrewMatch(member, targetProfileId, targetCrewId);
    const isExplicitPrevious =
      !isTarget && isTargetCrewMatch(member, prevProfileId, prevCrewId);
    const holdsSameBooking =
      !isTarget &&
      ((member.activeBookingId && member.activeBookingId === bookingId) ||
        (member.activeBookingCode && member.activeBookingCode === bookingCode));

    if (isExplicitPrevious || holdsSameBooking) {
      changed = true;
      releasedCrewIds.push(member.id);
      return {
        ...member,
        isBusy: false,
        liveStatus: (member.isOnline ? 'IDLE' : 'OFFLINE') as SurveillanceCrewMember['liveStatus'],
        activeBookingId: null,
        activeBookingCode: null,
        activeBookingStatus: null,
      };
    }

    if (isTarget) {
      matchedCrewId = member.id;
      const nextIsBusy = isActive;
      const nextLiveStatus: SurveillanceCrewMember['liveStatus'] = isActive
        ? 'ON_TRIP'
        : member.isOnline
          ? 'IDLE'
          : 'OFFLINE';
      const nextActiveBookingId = isActive ? bookingId : null;
      const nextActiveBookingCode = isActive ? bookingCode : null;
      const nextActiveBookingStatus = isActive ? event.status : null;

      if (
        member.isBusy === nextIsBusy &&
        member.liveStatus === nextLiveStatus &&
        (member.activeBookingId ?? null) === nextActiveBookingId &&
        member.activeBookingCode === nextActiveBookingCode &&
        (member.activeBookingStatus ?? null) === nextActiveBookingStatus
      ) {
        return member;
      }

      changed = true;
      return {
        ...member,
        isBusy: nextIsBusy,
        liveStatus: nextLiveStatus,
        activeBookingId: nextActiveBookingId,
        activeBookingCode: nextActiveBookingCode,
        activeBookingStatus: nextActiveBookingStatus,
      };
    }

    return member;
  });

  const needsSync = isActive && !matchedCrewId && Boolean(targetCrewId || targetProfileId);

  return {
    next: changed ? { ...current, data: nextData } : current,
    matched: Boolean(matchedCrewId) || releasedCrewIds.length > 0,
    matchedCrewId,
    releasedCrewIds,
    needsSync,
  };
}

/**
 * Synchronizes an open detail inspector cache entry on `booking:status:update`.
 */
export function reconcileDetailBookingUpdate(
  detail: SurveillanceCrewDetailResponse | undefined,
  event: BookingStatusUpdateEvent
): SurveillanceCrewDetailResponse | undefined {
  if (!detail || !event || !VALID_BOOKING_STATUS_SET.has(event.status)) {
    return detail;
  }

  const bookingId = event.bookingId?.trim();
  const bookingCode = event.bookingCode?.trim();
  const targetCrewId = event.crewId?.trim() || null;
  const targetProfileId = event.crewProfileId?.trim() || null;
  const prevCrewId = event.previousCrewId?.trim() || null;
  const prevProfileId = event.previousCrewProfileId?.trim() || null;

  const isTarget = isTargetCrewMatch(detail, targetProfileId, targetCrewId);
  const isPrevious =
    !isTarget && isTargetCrewMatch(detail, prevProfileId, prevCrewId);
  const holdsSameBooking =
    !isTarget &&
    ((detail.activeBookingId && detail.activeBookingId === bookingId) ||
      (detail.activeBookingCode && detail.activeBookingCode === bookingCode));

  if (isPrevious || holdsSameBooking) {
    return {
      ...detail,
      isBusy: false,
      liveStatus: detail.isOnline ? 'IDLE' : 'OFFLINE',
      activeBookingId: null,
      activeBookingCode: null,
      activeBookingStatus: null,
    };
  }

  if (!isTarget) return detail;

  const isActive = ACTIVE_BOOKING_STATUS_SET.has(event.status);
  return {
    ...detail,
    isBusy: isActive,
    liveStatus: isActive ? 'ON_TRIP' : detail.isOnline ? 'IDLE' : 'OFFLINE',
    activeBookingId: isActive ? bookingId : null,
    activeBookingCode: isActive ? bookingCode : null,
    activeBookingStatus: isActive ? event.status : null,
  };
}
