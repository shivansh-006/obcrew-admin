import { apiClient, BACKEND_BASE_URL, getAuthToken } from '@/lib/api/client';
import {
  sanitizeTelemetryHeading,
  sanitizeTelemetrySpeed,
} from '@/lib/live-map/telemetry-format';
import {
  AdminBookingDetailResponse,
  CrewCoordinateLocation,
  CrewProfileDetailsResponse,
  MapsHealthResponse,
  SurveillanceCrewDetailResponse,
  SurveillanceCrewMember,
  SurveillanceListResponse,
} from '@/types/live-map';

/**
 * Validates and normalizes GPS coordinates and motion telemetry received from
 * obpark-backend surveillance endpoints or WebSocket telemetry events.
 * Rejects out-of-range or non-finite values instead of fabricating telemetry.
 */
export function normalizeCrewLocation(
  location: CrewCoordinateLocation | null | undefined
): CrewCoordinateLocation | null {
  if (!location || typeof location !== 'object') return null;
  const lat = Number(location.latitude);
  const lng = Number(location.longitude);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null;
  }

  return {
    latitude: lat,
    longitude: lng,
    speed: sanitizeTelemetrySpeed(location.speed),
    heading: sanitizeTelemetryHeading(location.heading),
    updatedAt:
      typeof location.updatedAt === 'string' && location.updatedAt.trim().length > 0
        ? location.updatedAt
        : null,
  };
}

function sanitizeCrewMember(member: SurveillanceCrewMember): SurveillanceCrewMember {
  return {
    ...member,
    avgRating:
      typeof member.avgRating === 'number'
        ? member.avgRating
        : Number.isFinite(Number(member.avgRating))
          ? Number(member.avgRating)
          : 0,
    location: normalizeCrewLocation(member.location),
  };
}

/**
 * Retrieves live fleet surveillance list from obpark-backend.
 * Endpoint: GET /admin/crew/surveillance
 */
export async function fetchCrewSurveillance(): Promise<SurveillanceListResponse> {
  const response = await apiClient<SurveillanceListResponse>('/admin/crew/surveillance', {
    method: 'GET',
  });

  const data = Array.isArray(response?.data)
    ? response.data.map(sanitizeCrewMember)
    : [];

  return {
    total: typeof response?.total === 'number' ? response.total : data.length,
    liveLocation:
      response?.liveLocation === 'available' ? 'available' : 'unavailable',
    data,
  };
}

/**
 * Retrieves detailed surveillance telemetry for a single crew profile.
 * Endpoint: GET /admin/crew/surveillance/:id
 */
export async function fetchCrewSurveillanceDetail(
  id: string
): Promise<SurveillanceCrewDetailResponse> {
  const response = await apiClient<SurveillanceCrewDetailResponse>(
    `/admin/crew/surveillance/${encodeURIComponent(id)}`,
    { method: 'GET' }
  );

  return {
    ...response,
    location: normalizeCrewLocation(response.location),
  };
}

/**
 * Probes obpark-backend readiness check for obpark-maps.
 * Endpoint: GET /health/maps-service
 */
export async function fetchMapsServiceHealth(): Promise<MapsHealthResponse> {
  try {
    return await apiClient<MapsHealthResponse>('/health/maps-service', {
      method: 'GET',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message.includes('not_ready')) {
      return { status: 'degraded', mapsService: 'not_ready' };
    }
    return { status: 'degraded', mapsService: 'unreachable' };
  }
}

/**
 * Retrieves full Crew Profile & KYC details by CrewProfile.id.
 * Endpoint: GET /admin/crew/:id/details
 */
export async function fetchCrewProfileDetails(
  crewProfileId: string
): Promise<CrewProfileDetailsResponse> {
  return apiClient<CrewProfileDetailsResponse>(
    `/admin/crew/${encodeURIComponent(crewProfileId)}/details`,
    { method: 'GET' }
  );
}

/**
 * Retrieves sanitized Admin Booking Details, optionally verifying assignment to crewProfileId.
 * Endpoint: GET /admin/bookings/:id
 */
export async function fetchAdminBookingDetail(
  bookingId: string,
  crewProfileId?: string | null
): Promise<AdminBookingDetailResponse> {
  return apiClient<AdminBookingDetailResponse>(
    `/admin/bookings/${encodeURIComponent(bookingId)}`,
    {
      method: 'GET',
      params: crewProfileId ? { crewProfileId } : undefined,
    }
  );
}

/**
 * Fetches an admin-protected KYC document stream with Bearer JWT and returns a temporary Blob URL.
 */
export async function fetchCrewDocumentBlobUrl(filePath: string): Promise<string> {
  const baseUrl = BACKEND_BASE_URL;
  const normalizedPath = filePath.startsWith('/') ? filePath : `/${filePath}`;
  const token = getAuthToken();

  const res = await fetch(`${baseUrl}${normalizedPath}`, {
    method: 'GET',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!res.ok) {
    throw new Error(`Unable to open document (HTTP ${res.status})`);
  }

  const blob = await res.blob();
  return URL.createObjectURL(blob);
}
