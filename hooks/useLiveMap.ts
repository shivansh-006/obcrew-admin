'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getAuthToken } from '@/lib/api/client';
import {
  fetchCrewSurveillance,
  fetchCrewSurveillanceDetail,
  fetchMapsServiceHealth,
} from '@/lib/api/live-map';
import {
  createBookingSyncTracker,
  reconcileBookingStatusUpdate,
  reconcileDetailBookingUpdate,
  reconcileDetailLocationUpdate,
  reconcileDetailOfflineEvent,
  reconcileLocationUpdate,
  reconcileOfflineEvent,
} from '@/lib/live-map/telemetry-reconcile';
import {
  AdminRadarSocket,
  createAdminRadarSocket,
  isValidAdminSocketJwt,
} from '@/lib/socket/maps-socket';
import { useAuthStore } from '@/store/auth.store';
import {
  BookingStatusUpdateEvent,
  CrewLocationOfflineEvent,
  CrewLocationUpdateEvent,
  LiveMapFilters,
  LiveMapMetrics,
  MapsHealthResponse,
  SocketConnectionStatus,
  SurveillanceCrewDetailResponse,
  SurveillanceCrewMember,
  SurveillanceListResponse,
} from '@/types/live-map';

export const liveMapKeys = {
  all: ['live-map'] as const,
  surveillance: () => [...liveMapKeys.all, 'surveillance'] as const,
  detail: (id: string) => [...liveMapKeys.all, 'detail', id] as const,
  health: () => [...liveMapKeys.all, 'health'] as const,
};

const DEFAULT_FILTERS: LiveMapFilters = {
  serviceType: 'ALL',
  liveStatus: 'ALL',
  searchQuery: '',
};

const UNMATCHED_SYNC_COOLDOWN_MS = 4_000;
const REST_POLLING_INTERVAL_MS = 10_000;

export function useCrewSurveillanceQuery(isSocketConnected = false) {
  return useQuery<SurveillanceListResponse, Error>({
    queryKey: liveMapKeys.surveillance(),
    queryFn: fetchCrewSurveillance,
    refetchInterval: isSocketConnected ? false : REST_POLLING_INTERVAL_MS,
    staleTime: 5_000,
    retry: 1,
  });
}

export function useCrewDetailQuery(
  crewId: string | null,
  isSocketConnected = false
) {
  return useQuery<SurveillanceCrewDetailResponse, Error>({
    queryKey: liveMapKeys.detail(crewId ?? ''),
    queryFn: () => fetchCrewSurveillanceDetail(crewId!),
    enabled: Boolean(crewId),
    refetchInterval: isSocketConnected ? false : REST_POLLING_INTERVAL_MS,
    staleTime: 5_000,
    retry: 1,
  });
}

export function useMapsServiceHealthQuery() {
  return useQuery<MapsHealthResponse, Error>({
    queryKey: liveMapKeys.health(),
    queryFn: fetchMapsServiceHealth,
    refetchInterval: 30_000,
    staleTime: 10_000,
    retry: false,
  });
}

export function useLiveMap() {
  const queryClient = useQueryClient();
  const storeToken = useAuthStore((state) => state.token);

  const [filters, setFilters] = useState<LiveMapFilters>(DEFAULT_FILTERS);
  const [selectedCrewId, setSelectedCrewId] = useState<string | null>(null);
  const [focusRequestNonce, setFocusRequestNonce] = useState<number>(0);

  const [socketStatus, setSocketStatus] =
    useState<SocketConnectionStatus>('disconnected');
  const [socketReason, setSocketReason] = useState<string | null>(null);
  const [lastWsEventAt, setLastWsEventAt] = useState<string | null>(null);

  const socketRef = useRef<AdminRadarSocket | null>(null);
  const bookingTrackerRef = useRef(createBookingSyncTracker());
  const lastSyncTriggerRef = useRef<number>(0);
  const pendingSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const surveillanceQuery = useCrewSurveillanceQuery(socketStatus === 'connected');
  const detailQuery = useCrewDetailQuery(
    selectedCrewId,
    socketStatus === 'connected'
  );
  const healthQuery = useMapsServiceHealthQuery();

  const scheduleThrottledSync = useCallback(() => {
    const now = Date.now();
    const elapsed = now - lastSyncTriggerRef.current;

    if (elapsed >= UNMATCHED_SYNC_COOLDOWN_MS) {
      lastSyncTriggerRef.current = now;
      void queryClient.invalidateQueries({ queryKey: liveMapKeys.surveillance() });
      return;
    }

    if (pendingSyncTimerRef.current) return;
    pendingSyncTimerRef.current = setTimeout(() => {
      pendingSyncTimerRef.current = null;
      lastSyncTriggerRef.current = Date.now();
      void queryClient.invalidateQueries({ queryKey: liveMapKeys.surveillance() });
    }, UNMATCHED_SYNC_COOLDOWN_MS - elapsed);
  }, [queryClient]);

  // Manage real-time /admin-radar WebSocket lifecycle cleanly
  useEffect(() => {
    const effectiveToken = storeToken ?? getAuthToken();

    if (socketRef.current) {
      socketRef.current.removeAllListeners();
      socketRef.current.disconnect();
      socketRef.current = null;
    }

    if (!isValidAdminSocketJwt(effectiveToken)) {
      setSocketStatus('disconnected');
      setSocketReason(
        effectiveToken
          ? 'Valid admin JWT required for WebSocket stream — using 10s REST polling.'
          : 'Unauthenticated session — using 10s REST polling fallback.'
      );
      return;
    }

    const socket = createAdminRadarSocket(effectiveToken);
    if (!socket) {
      setSocketStatus('disconnected');
      setSocketReason('WebSocket client unavailable.');
      return;
    }

    socketRef.current = socket;
    let isDisposed = false;
    let needsReconnectResync = false;

    const handleConnect = () => {
      if (isDisposed) return;
      setSocketStatus('connected');
      setSocketReason(null);
      const cachedSurveillance =
        queryClient.getQueryData<SurveillanceListResponse>(
          liveMapKeys.surveillance()
        );
      if (
        needsReconnectResync ||
        cachedSurveillance?.liveLocation === 'unavailable'
      ) {
        // Resync list, open inspector detail, and health after downtime or outage recovery
        void queryClient.invalidateQueries({ queryKey: liveMapKeys.all });
      }
      needsReconnectResync = false;
    };

    const handleDisconnect = (reason: string) => {
      if (isDisposed) return;
      needsReconnectResync = true;
      if (reason === 'io client disconnect' || reason === 'io server disconnect') {
        setSocketStatus('disconnected');
        setSocketReason('WebSocket disconnected — REST polling fallback active.');
      } else {
        setSocketStatus('reconnecting');
        setSocketReason('Connection interrupted — reconnecting with REST polling active.');
      }
    };

    const handleConnectError = (err: Error) => {
      if (isDisposed) return;
      needsReconnectResync = true;
      const message = err?.message || 'Connection failed';
      const isAuthFailure = /unauthorized|forbidden|jwt|expired|token/i.test(
        message
      );

      if (isAuthFailure) {
        // Do not retry rejected/expired admin JWTs in a tight loop
        socket.io.opts.reconnection = false;
        socket.disconnect();
        setSocketStatus('disconnected');
        setSocketReason(
          'Admin WebSocket authorization rejected — REST polling fallback active.'
        );
        return;
      }

      setSocketStatus((prev) => (prev === 'reconnecting' ? 'reconnecting' : 'disconnected'));
      setSocketReason('Maps WebSocket unreachable — REST polling fallback active.');
    };

    const handleReconnectAttempt = () => {
      if (isDisposed) return;
      needsReconnectResync = true;
      const latest = getAuthToken();
      if (!isValidAdminSocketJwt(latest)) {
        socket.io.opts.reconnection = false;
        socket.disconnect();
        setSocketStatus('disconnected');
        setSocketReason('Session token missing or invalid.');
        return;
      }
      setSocketStatus('reconnecting');
      setSocketReason('Reconnecting to /admin-radar…');
    };

    const handleReconnectFailed = () => {
      if (isDisposed) return;
      setSocketStatus('disconnected');
      setSocketReason('Reconnection failed — REST polling fallback active.');
    };

    const handleLocationUpdate = (payload: CrewLocationUpdateEvent) => {
      if (isDisposed || !payload || typeof payload !== 'object') return;

      let matchedCrewId: string | undefined;
      let needsSync = false;

      queryClient.setQueryData<SurveillanceListResponse>(
        liveMapKeys.surveillance(),
        (prev) => {
          const result = reconcileLocationUpdate(prev, payload);
          matchedCrewId = result.matchedCrewId;
          needsSync = result.needsSync;
          return result.next;
        }
      );

      if (matchedCrewId) {
        queryClient.setQueryData<SurveillanceCrewDetailResponse>(
          liveMapKeys.detail(matchedCrewId),
          (prevDetail) => reconcileDetailLocationUpdate(prevDetail, payload)
        );
      }

      if (needsSync) {
        scheduleThrottledSync();
      }

      setLastWsEventAt(
        typeof payload.updatedAt === 'string'
          ? payload.updatedAt
          : new Date().toISOString()
      );
    };

    const handleLocationOffline = (payload: CrewLocationOfflineEvent) => {
      if (isDisposed || !payload || typeof payload !== 'object') return;

      let matchedCrewId: string | undefined;
      let needsSync = false;

      queryClient.setQueryData<SurveillanceListResponse>(
        liveMapKeys.surveillance(),
        (prev) => {
          const result = reconcileOfflineEvent(prev, payload);
          matchedCrewId = result.matchedCrewId;
          needsSync = result.needsSync;
          return result.next;
        }
      );

      if (matchedCrewId) {
        queryClient.setQueryData<SurveillanceCrewDetailResponse>(
          liveMapKeys.detail(matchedCrewId),
          (prevDetail) => reconcileDetailOfflineEvent(prevDetail, payload)
        );
      }

      if (needsSync) {
        scheduleThrottledSync();
      }

      setLastWsEventAt(
        typeof payload.updatedAt === 'string'
          ? payload.updatedAt
          : new Date().toISOString()
      );
    };

    const handleBookingStatusUpdate = (payload: BookingStatusUpdateEvent) => {
      if (isDisposed || !payload || typeof payload !== 'object') return;
      if (!bookingTrackerRef.current.shouldAccept(payload)) {
        return;
      }

      let matchedCrewId: string | undefined;
      let releasedCrewIds: string[] = [];
      let needsSync = false;

      queryClient.setQueryData<SurveillanceListResponse>(
        liveMapKeys.surveillance(),
        (prev) => {
          const result = reconcileBookingStatusUpdate(prev, payload);
          matchedCrewId = result.matchedCrewId;
          releasedCrewIds = result.releasedCrewIds;
          needsSync = result.needsSync;
          return result.next;
        }
      );

      const affectedIds = new Set<string>([
        ...(matchedCrewId ? [matchedCrewId] : []),
        ...releasedCrewIds,
        ...(payload.crewProfileId ? [payload.crewProfileId] : []),
        ...(payload.previousCrewProfileId ? [payload.previousCrewProfileId] : []),
      ]);

      for (const profileId of affectedIds) {
        queryClient.setQueryData<SurveillanceCrewDetailResponse>(
          liveMapKeys.detail(profileId),
          (prevDetail) => reconcileDetailBookingUpdate(prevDetail, payload)
        );
      }

      if (payload.bookingId) {
        void queryClient.invalidateQueries({
          queryKey: ['admin-booking-detail', payload.bookingId],
        });
      }

      if (needsSync) {
        scheduleThrottledSync();
      }

      setLastWsEventAt(
        typeof payload.updatedAt === 'string'
          ? payload.updatedAt
          : new Date().toISOString()
      );
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.on('crew:location:update', handleLocationUpdate);
    socket.on('crew:location:offline', handleLocationOffline);
    socket.on('booking:status:update', handleBookingStatusUpdate);
    socket.io.on('reconnect_attempt', handleReconnectAttempt);
    socket.io.on('reconnect_failed', handleReconnectFailed);

    setSocketStatus('reconnecting');
    setSocketReason('Connecting to /admin-radar…');
    socket.connect();

    return () => {
      isDisposed = true;
      if (pendingSyncTimerRef.current) {
        clearTimeout(pendingSyncTimerRef.current);
        pendingSyncTimerRef.current = null;
      }
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.off('crew:location:update', handleLocationUpdate);
      socket.off('crew:location:offline', handleLocationOffline);
      socket.off('booking:status:update', handleBookingStatusUpdate);
      socket.io.off('reconnect_attempt', handleReconnectAttempt);
      socket.io.off('reconnect_failed', handleReconnectFailed);
      socket.disconnect();
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
  }, [queryClient, scheduleThrottledSync, storeToken]);

  const crewList = useMemo<SurveillanceCrewMember[]>(
    () => surveillanceQuery.data?.data ?? [],
    [surveillanceQuery.data]
  );

  const filteredCrew = useMemo<SurveillanceCrewMember[]>(() => {
    const query = filters.searchQuery.trim().toLowerCase();
    return crewList.filter((member) => {
      if (
        filters.serviceType !== 'ALL' &&
        member.serviceType !== filters.serviceType
      ) {
        return false;
      }
      if (
        filters.liveStatus !== 'ALL' &&
        member.liveStatus !== filters.liveStatus
      ) {
        return false;
      }
      if (query.length > 0) {
        const haystack = [
          member.fullName ?? '',
          member.user?.phoneNumber ?? '',
          member.activeBookingCode ?? '',
          member.serviceType,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });
  }, [crewList, filters]);

  const metrics = useMemo<LiveMapMetrics>(() => {
    let driverCount = 0;
    let mechanicCount = 0;
    let onlineCount = 0;
    let onTripCount = 0;
    let idleCount = 0;
    let offlineCount = 0;
    let gpsActiveCount = 0;

    for (const member of crewList) {
      if (member.serviceType === 'DRIVER') driverCount += 1;
      if (member.serviceType === 'MECHANIC') mechanicCount += 1;
      if (member.isOnline || member.liveStatus !== 'OFFLINE') onlineCount += 1;
      if (member.liveStatus === 'ON_TRIP') onTripCount += 1;
      else if (member.liveStatus === 'IDLE') idleCount += 1;
      else offlineCount += 1;
      if (member.location !== null) gpsActiveCount += 1;
    }

    return {
      totalCrew: crewList.length,
      driverCount,
      mechanicCount,
      onlineCount,
      onTripCount,
      idleCount,
      offlineCount,
      gpsActiveCount,
    };
  }, [crewList]);

  const selectedCrewSummary = useMemo(
    () => crewList.find((member) => member.id === selectedCrewId) ?? null,
    [crewList, selectedCrewId]
  );

  const selectCrew = useCallback((crewId: string | null) => {
    setSelectedCrewId(crewId);
  }, []);

  const focusCrewOnMap = useCallback((crewId: string) => {
    setSelectedCrewId(crewId);
    setFocusRequestNonce((prev) => prev + 1);
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([
      surveillanceQuery.refetch(),
      healthQuery.refetch(),
      selectedCrewId ? detailQuery.refetch() : Promise.resolve(),
    ]);
  }, [detailQuery, healthQuery, selectedCrewId, surveillanceQuery]);

  return {
    crewList,
    filteredCrew,
    metrics,
    filters,
    setFilters,
    resetFilters,
    selectedCrewId,
    selectedCrewSummary,
    selectCrew,
    focusCrewOnMap,
    focusRequestNonce,
    surveillanceQuery,
    detailQuery,
    healthQuery,
    socketStatus,
    socketReason,
    lastWsEventAt,
    refreshAll,
  };
}
