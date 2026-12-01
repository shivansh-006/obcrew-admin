'use client';

import { io, Socket } from 'socket.io-client';
import { getAuthToken } from '@/lib/api/client';
import {
  BookingStatusUpdateEvent,
  CrewLocationOfflineEvent,
  CrewLocationUpdateEvent,
} from '@/types/live-map';

export const ADMIN_RADAR_NAMESPACE = '/admin-radar';

export interface AdminRadarServerToClientEvents {
  'crew:location:update': (payload: CrewLocationUpdateEvent) => void;
  'crew:location:offline': (payload: CrewLocationOfflineEvent) => void;
  'booking:status:update': (payload: BookingStatusUpdateEvent) => void;
}

export type AdminRadarSocket = Socket<AdminRadarServerToClientEvents>;

const JWT_THREE_SEGMENT_PATTERN =
  /^[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+$/;

export function getMapsSocketBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_MAPS_URL?.trim();
  return (configured || 'http://localhost:3002').replace(/\/+$/, '');
}

/**
 * Validates that an auth token has a real 3-part JWT structure and is not a
 * local development placeholder (prevents sending mock tokens to /admin-radar).
 */
export function isValidAdminSocketJwt(token: string | null | undefined): token is string {
  if (typeof token !== 'string') return false;
  const trimmed = token.trim();
  if (!trimmed || trimmed === 'mock-dev-admin-token') return false;
  return JWT_THREE_SEGMENT_PATTERN.test(trimmed);
}

/**
 * Creates a non-auto-connecting Socket.IO client targeting obpark-maps `/admin-radar`.
 * Reads fresh JWT on every handshake/reconnect via Socket.IO's auth callback.
 */
export function createAdminRadarSocket(tokenOverride?: string | null): AdminRadarSocket | null {
  if (typeof window === 'undefined') return null;

  const initialToken = tokenOverride ?? getAuthToken();
  if (!isValidAdminSocketJwt(initialToken)) return null;

  return io(`${getMapsSocketBaseUrl()}${ADMIN_RADAR_NAMESPACE}`, {
    autoConnect: false,
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1500,
    reconnectionDelayMax: 5000,
    auth: (cb) => {
      const latest = getAuthToken();
      cb({ token: isValidAdminSocketJwt(latest) ? latest : initialToken });
    },
  });
}
