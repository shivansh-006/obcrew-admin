'use client';

import { useEffect, useRef } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useAuthStore } from '@/store/auth.store';
import { tryRestoreSession } from '@/lib/api';
import { isCrewLocationUpdate, useSpatialTelemetryStore } from '@/store/useSpatialTelemetryStore';
import { getSurveillanceNamespaceUrl } from '@/services/spatial-telemetry.service';

const AUTH_ERROR_RE = /unauthorized|forbidden|token|auth|expired|jwt/i;
const REFRESH_COOLDOWN_MS = 5_000;

export function useAdminSurveillance() {
  const token = useAuthStore((state) => state.token);
  const authenticated = useAuthStore((state) => state.isAuthenticated);
  const socketRef = useRef<Socket | null>(null);
  const setStatus = useSpatialTelemetryStore((state) => state.setConnectionStatus);
  const upsert = useSpatialTelemetryStore((state) => state.upsertCrewLocation);
  const clear = useSpatialTelemetryStore((state) => state.clearCrewLocations);

  useEffect(() => {
    if (!authenticated || !token) {
      setStatus('disconnected');
      clear();
      return;
    }
    let joined = false;
    let disposed = false;
    let authRefreshInFlight = false;
    let lastAuthRefreshAttempt = 0;

    setStatus('connecting');
    const socket = io(getSurveillanceNamespaceUrl(), { auth: { token }, autoConnect: false, reconnection: true });
    socketRef.current = socket;
    const onLocation = (payload: unknown) => { if (isCrewLocationUpdate(payload)) upsert(payload); };
    const onConnect = () => {
      setStatus('connecting');
      socket.emit('join:admin-surveillance', {}, (ack: { status?: string } | undefined) => {
        if (socket.connected && ack?.status === 'subscribed') {
          joined = true;
          lastAuthRefreshAttempt = 0;
          setStatus('connected');
        } else {
          joined = false;
          setStatus('error');
        }
      });
    };
    const onDisconnect = () => { joined = false; setStatus('reconnecting'); };
    const onConnectError = (error: Error) => {
      joined = false;
      if (!AUTH_ERROR_RE.test(error.message)) {
        setStatus('reconnecting');
        return;
      }

      const now = Date.now();
      if (authRefreshInFlight || now - lastAuthRefreshAttempt < REFRESH_COOLDOWN_MS) {
        setStatus('error');
        return;
      }

      authRefreshInFlight = true;
      lastAuthRefreshAttempt = now;
      socket.disconnect();
      setStatus('reconnecting');

      void tryRestoreSession(true)
        .then((restored) => {
          if (disposed) return;
          const freshToken = useAuthStore.getState().token;
          if (restored && freshToken) {
            socket.auth = { token: freshToken };
            socket.connect();
          } else {
            setStatus('error');
          }
        })
        .finally(() => {
          authRefreshInFlight = false;
        });
    };
    socket.on('crew:location:update', onLocation);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.connect();
    return () => {
      disposed = true;
      socket.off('crew:location:update', onLocation);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.disconnect();
      socketRef.current = null;
      if (joined) setStatus('disconnected');
    };
  }, [authenticated, token, setStatus, upsert, clear]);
}
