import type {
  CrewDetails,
  CrewRosterItem,
  CrewRosterQueryParams,
  PaginatedCrewResponse,
  UpdateCrewStatusPayload,
  UpdateCrewStatusResponse,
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

/** Fetch complete profile details for a single crew member via GET /admin/crew/:id. */
export async function fetchCrewDetails(
  token: string,
  crewId: string,
  signal?: AbortSignal,
): Promise<CrewDetails> {
  const response = await fetch(
    `${BACKEND_URL.replace(/\/$/, '')}/admin/crew/${encodeURIComponent(crewId)}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      signal,
    },
  );

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error('AUTHENTICATION');
    }
    if (response.status === 404) {
      throw new Error('NOT_FOUND');
    }
    let message = 'CREW_DETAILS_FETCH';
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
  if (!isCrewDetails(result)) {
    throw new Error('INVALID_RESPONSE');
  }

  return result;
}

/** Fetch a secured KYC document with Bearer auth and open it in a new browser tab. */
export async function openSecuredCrewDocument(token: string, fileUrl: string): Promise<void> {
  const normalizedUrl = fileUrl.startsWith('http')
    ? fileUrl
    : `${BACKEND_URL.replace(/\/$/, '')}${fileUrl.startsWith('/') ? '' : '/'}${fileUrl}`;

  const response = await fetch(normalizedUrl, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error('AUTHENTICATION');
    }
    throw new Error('DOCUMENT_FETCH');
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  window.open(objectUrl, '_blank', 'noopener,noreferrer');
  setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}

function isCrewDetails(value: unknown): value is CrewDetails {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  const user = item.user as Record<string, unknown> | null | undefined;
  return (
    typeof item.id === 'string' &&
    typeof item.userId === 'string' &&
    (item.fullName === null || typeof item.fullName === 'string') &&
    (item.serviceType === 'DRIVER' || item.serviceType === 'MECHANIC') &&
    typeof item.kycStatus === 'string' &&
    typeof item.isOnline === 'boolean' &&
    typeof item.isBusy === 'boolean' &&
    !!user &&
    typeof user === 'object' &&
    typeof user.id === 'string' &&
    typeof user.isActive === 'boolean' &&
    Array.isArray(item.documents)
  );
}

/** Suspend or reactivate a crew member account via PATCH /admin/crew/:id/status. */
export async function updateCrewAccountStatus(
  token: string,
  crewId: string,
  payload: UpdateCrewStatusPayload,
): Promise<UpdateCrewStatusResponse> {
  const body = payload.isActive
    ? { isActive: true }
    : { isActive: false, suspensionReason: payload.suspensionReason.trim() };

  const response = await fetch(
    `${BACKEND_URL.replace(/\/$/, '')}/admin/crew/${encodeURIComponent(crewId)}/status`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    },
  );

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error('AUTHENTICATION');
    }
    if (response.status === 404) {
      throw new Error('NOT_FOUND');
    }
    let message = 'CREW_STATUS_UPDATE_FAILED';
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
  if (!isUpdateCrewStatusResponse(result)) {
    throw new Error('INVALID_RESPONSE');
  }
  return result;
}

function isUpdateCrewStatusResponse(value: unknown): value is UpdateCrewStatusResponse {
  if (!value || typeof value !== 'object') return false;
  const res = value as Record<string, unknown>;
  return (
    typeof res.id === 'string' &&
    typeof res.userId === 'string' &&
    typeof res.isActive === 'boolean' &&
    typeof res.isOnline === 'boolean' &&
    typeof res.isBusy === 'boolean'
  );
}
