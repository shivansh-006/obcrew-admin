import type {
  CrewRosterItem,
  CrewRosterQueryParams,
  PaginatedCrewResponse,
} from '@/types/crew';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';

/**
 * Fetch paginated APPROVED crew members from GET /admin/crew.
 * Omits any filter set to 'ALL' and supports AbortSignal cancellation.
 */
export async function fetchApprovedCrewRoster(
  token: string,
  params: CrewRosterQueryParams,
  signal?: AbortSignal,
): Promise<PaginatedCrewResponse> {
  const query = new URLSearchParams({
    kycStatus: 'APPROVED',
    page: String(params.page),
    limit: String(params.limit),
  });

  if (params.serviceType && params.serviceType !== 'ALL') {
    query.set('serviceType', params.serviceType);
  }

  if (params.dutyStatus && params.dutyStatus !== 'ALL') {
    query.set('dutyStatus', params.dutyStatus);
  }

  if (params.onboardingType && params.onboardingType !== 'ALL') {
    query.set('onboardingType', params.onboardingType);
  }

  const trimmedSearch = params.search?.trim();
  if (trimmedSearch) {
    query.set('search', trimmedSearch);
  }

  const response = await fetch(`${BACKEND_URL.replace(/\/$/, '')}/admin/crew?${query}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal,
  });

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error('AUTHENTICATION');
    }
    let message = 'CREW_ROSTER_FETCH';
    try {
      const errBody = (await response.json()) as { message?: string | string[] };
      if (typeof errBody?.message === 'string' && errBody.message.trim()) {
        message = errBody.message;
      } else if (Array.isArray(errBody?.message) && errBody.message.length > 0) {
        message = errBody.message.join(', ');
      }
    } catch {
      // Ignore JSON parse failure on non-JSON error responses.
    }
    throw new Error(message);
  }

  const result: unknown = await response.json();
  if (!isPaginatedCrewResponse(result)) {
    throw new Error('INVALID_RESPONSE');
  }

  return result;
}

function isPaginatedCrewResponse(value: unknown): value is PaginatedCrewResponse {
  if (!value || typeof value !== 'object') return false;
  const page = value as Record<string, unknown>;
  return (
    Array.isArray(page.data) &&
    page.data.every(isCrewRosterItem) &&
    typeof page.total === 'number' &&
    typeof page.page === 'number' &&
    typeof page.limit === 'number'
  );
}

function isCrewRosterItem(value: unknown): value is CrewRosterItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  const user = item.user as Record<string, unknown> | null | undefined;
  return (
    typeof item.id === 'string' &&
    (item.fullName === null || typeof item.fullName === 'string') &&
    (item.serviceType === 'DRIVER' || item.serviceType === 'MECHANIC') &&
    typeof item.kycStatus === 'string' &&
    !!user &&
    typeof user === 'object' &&
    (user.phoneNumber === null || typeof user.phoneNumber === 'string') &&
    (user.email === null || typeof user.email === 'string') &&
    Array.isArray(item.documents)
  );
}
