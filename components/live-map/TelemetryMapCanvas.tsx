'use client';

import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Radio, ShieldAlert } from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import { formatTelemetryMotionLine } from '@/lib/live-map/telemetry-format';
import {
  LiveLocationAvailability,
  SurveillanceCrewMember,
} from '@/types/live-map';

const DEFAULT_CENTER: [number, number] = [28.6139, 77.209];
const DEFAULT_ZOOM = 12;
const RADIUS_METERS = 5000;

interface TelemetryMapCanvasProps {
  crewList: SurveillanceCrewMember[];
  selectedCrewId: string | null;
  focusRequestNonce: number;
  liveLocationAvailability: LiveLocationAvailability;
  isLoading: boolean;
  onSelectCrew: (crewId: string) => void;
}

const DRIVER_SVG = `<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>`;
const MECHANIC_SVG = `<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`;

function createCrewDivIcon(
  member: SurveillanceCrewMember,
  isSelected: boolean
): L.DivIcon {
  const isOffline = member.liveStatus === 'OFFLINE';
  const isOnTrip = member.liveStatus === 'ON_TRIP';
  const isDriver = member.serviceType === 'DRIVER';

  const bgColor = isOffline
    ? '#64748B'
    : isDriver
      ? '#00E5FF'
      : '#F59E0B';
  const iconColor = isOffline ? '#F8FAFC' : '#0B1528';
  const ringBorder = isOnTrip
    ? 'border: 2.5px solid #3B82F6;'
    : isOffline
      ? 'border: 2px dashed #CBD5E1; opacity: 0.85;'
      : 'border: 2px solid #0B1528;';

  const pulseRing = isOnTrip
    ? '<span class="obcrew-pulse-ring" aria-hidden="true"></span>'
    : '';
  const iconMarkup = isDriver ? DRIVER_SVG : MECHANIC_SVG;
  const selectedClass = isSelected ? 'obcrew-marker-selected' : '';

  return L.divIcon({
    className: 'obcrew-div-icon',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    html: `<div class="obcrew-marker-shell ${selectedClass}">${pulseRing}<span class="obcrew-marker-core" style="background:${bgColor};color:${iconColor};${ringBorder}">${iconMarkup}</span></div>`,
  });
}

function buildTooltipNode(member: SurveillanceCrewMember): HTMLElement {
  const container = document.createElement('div');
  container.className = 'text-xs font-sans leading-snug';

  const title = document.createElement('div');
  title.className = 'font-bold text-slate-900';
  title.textContent = member.fullName?.trim() || 'Unnamed Crew';

  const meta = document.createElement('div');
  meta.className = 'text-[11px] text-slate-600';
  const bookingBadge = member.activeBookingCode
    ? ` · ${member.activeBookingCode}${member.activeBookingStatus ? ` (${member.activeBookingStatus})` : ''}`
    : '';
  meta.textContent = `${member.serviceType} · ${member.liveStatus}${bookingBadge}`;

  const motion = document.createElement('div');
  motion.className = 'text-[11px] font-mono text-slate-700 mt-0.5';
  motion.textContent = formatTelemetryMotionLine(
    member.location?.speed,
    member.location?.heading,
    member.liveStatus === 'OFFLINE' || !member.isOnline
  );

  container.append(title, meta, motion);
  return container;
}

interface MarkerStateSnapshot {
  coordSig: string;
  iconSig: string;
  tooltipSig: string;
}

export default function TelemetryMapCanvas({
  crewList,
  selectedCrewId,
  focusRequestNonce,
  liveLocationAvailability,
  isLoading,
  onSelectCrew,
}: TelemetryMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const radiusCircleRef = useRef<L.Circle | null>(null);
  const markerMapRef = useRef<Map<string, L.Marker>>(new Map());
  const markerStateRef = useRef<Map<string, MarkerStateSnapshot>>(new Map());
  const hasAutoCenteredRef = useRef(false);
  const onSelectCrewRef = useRef(onSelectCrew);
  onSelectCrewRef.current = onSelectCrew;

  const locatedCrew = useMemo(
    () =>
      crewList.filter(
        (member): member is SurveillanceCrewMember & { location: NonNullable<SurveillanceCrewMember['location']> } =>
          member.location !== null
      ),
    [crewList]
  );

  // Initialize Leaflet map once on mount
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: true,
      attributionControl: false,
      preferCanvas: false,
    });

    L.control.attribution({ prefix: 'Leaflet' }).addTo(map);

    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      {
        attribution:
          'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 16,
      }
    ).addTo(map);

    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 16,
        pane: 'overlayPane',
      }
    ).addTo(map);

    const radiusCircle = L.circle(DEFAULT_CENTER, {
      radius: RADIUS_METERS,
      color: '#00E5FF',
      weight: 1.5,
      dashArray: '6 6',
      fillColor: '#00E5FF',
      fillOpacity: 0.06,
      interactive: false,
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);

    mapRef.current = map;
    radiusCircleRef.current = radiusCircle;
    markersLayerRef.current = markersLayer;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ pan: false });
    });
    resizeObserver.observe(el);

    const markerStore = markerMapRef.current;
    const stateStore = markerStateRef.current;

    return () => {
      resizeObserver.disconnect();
      markerStore.forEach((marker) => {
        marker.off();
        marker.remove();
      });
      markerStore.clear();
      stateStore.clear();
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      radiusCircleRef.current = null;
    };
  }, []);

  // Reconcile markers incrementally without recreating the Leaflet map instance
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    const circle = radiusCircleRef.current;
    if (!map || !layer || !circle) return;

    const activeIds = new Set<string>();

    for (const member of locatedCrew) {
      const { id, location } = member;
      activeIds.add(id);
      const isSelected = selectedCrewId === id;
      const coordSig = `${location.latitude.toFixed(6)}|${location.longitude.toFixed(6)}`;
      const iconSig = `${member.serviceType}|${member.liveStatus}|${String(isSelected)}`;
      const tooltipSig = [
        member.fullName ?? '',
        member.serviceType,
        member.liveStatus,
        String(member.isOnline),
        location.speed == null ? '' : String(location.speed),
        location.heading == null ? '' : String(location.heading),
        member.activeBookingCode ?? '',
        member.activeBookingStatus ?? '',
      ].join('|');

      const existingMarker = markerMapRef.current.get(id);
      const prevSnapshot = markerStateRef.current.get(id);

      if (!existingMarker) {
        const marker = L.marker([location.latitude, location.longitude], {
          icon: createCrewDivIcon(member, isSelected),
          title: member.fullName?.trim() || `${member.serviceType} (${id.slice(0, 6)})`,
          keyboard: true,
          zIndexOffset: isSelected ? 1000 : member.liveStatus === 'ON_TRIP' ? 400 : 100,
        });

        marker.bindTooltip(buildTooltipNode(member), {
          direction: 'top',
          offset: [0, -14],
          opacity: 0.95,
        });

        marker.on('click', () => {
          onSelectCrewRef.current(id);
        });

        marker.addTo(layer);
        markerMapRef.current.set(id, marker);
        markerStateRef.current.set(id, { coordSig, iconSig, tooltipSig });
      } else if (
        !prevSnapshot ||
        prevSnapshot.coordSig !== coordSig ||
        prevSnapshot.iconSig !== iconSig ||
        prevSnapshot.tooltipSig !== tooltipSig
      ) {
        if (!prevSnapshot || prevSnapshot.coordSig !== coordSig) {
          existingMarker.setLatLng([location.latitude, location.longitude]);
        }
        if (!prevSnapshot || prevSnapshot.iconSig !== iconSig) {
          existingMarker.setIcon(createCrewDivIcon(member, isSelected));
          existingMarker.setZIndexOffset(
            isSelected ? 1000 : member.liveStatus === 'ON_TRIP' ? 400 : 100
          );
        }
        if (!prevSnapshot || prevSnapshot.tooltipSig !== tooltipSig) {
          existingMarker.setTooltipContent(buildTooltipNode(member));
        }
        markerStateRef.current.set(id, { coordSig, iconSig, tooltipSig });
      }
    }

    // Remove markers no longer in filtered located crew
    for (const [id, marker] of markerMapRef.current.entries()) {
      if (!activeIds.has(id)) {
        marker.off();
        layer.removeLayer(marker);
        markerMapRef.current.delete(id);
        markerStateRef.current.delete(id);
      }
    }

    // Update 5 km ring around average fleet centroid when coordinates exist
    if (locatedCrew.length > 0) {
      const avgLat =
        locatedCrew.reduce((sum, item) => sum + item.location.latitude, 0) /
        locatedCrew.length;
      const avgLng =
        locatedCrew.reduce((sum, item) => sum + item.location.longitude, 0) /
        locatedCrew.length;
      circle.setLatLng([avgLat, avgLng]);

      if (!hasAutoCenteredRef.current) {
        hasAutoCenteredRef.current = true;
        if (locatedCrew.length === 1) {
          map.setView([avgLat, avgLng], 14, { animate: true });
        } else {
          const bounds = L.latLngBounds(
            locatedCrew.map((m) => [m.location.latitude, m.location.longitude] as [number, number])
          );
          map.fitBounds(bounds.pad(0.32), { maxZoom: 14, animate: true });
        }
      }
    } else {
      circle.setLatLng(DEFAULT_CENTER);
    }
  }, [locatedCrew, selectedCrewId]);

  // Smooth pan when operator explicitly clicks/focuses a crew member
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedCrewId || focusRequestNonce === 0) return;

    const target = locatedCrew.find((m) => m.id === selectedCrewId);
    if (!target) return;

    map.flyTo([target.location.latitude, target.location.longitude], Math.max(map.getZoom(), 14), {
      duration: 0.6,
    });
  }, [focusRequestNonce, locatedCrew, selectedCrewId]);

  const handleRecenter = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    if (locatedCrew.length === 0) {
      map.flyTo(DEFAULT_CENTER, DEFAULT_ZOOM, { duration: 0.5 });
      return;
    }

    if (locatedCrew.length === 1) {
      const only = locatedCrew[0];
      map.flyTo([only.location.latitude, only.location.longitude], 14, {
        duration: 0.5,
      });
      return;
    }

    const bounds = L.latLngBounds(
      locatedCrew.map((m) => [m.location.latitude, m.location.longitude] as [number, number])
    );
    map.fitBounds(bounds.pad(0.32), { maxZoom: 14, animate: true });
  }, [locatedCrew]);

  return (
    <div className="relative w-full h-[540px] lg:h-[600px] rounded-2xl overflow-hidden border border-slate-800 bg-[#0B1528] shadow-inner">
      <div
        ref={containerRef}
        className="obcrew-leaflet-map w-full h-full"
        role="application"
        aria-label="OBCREW spatial telemetry interactive radar map"
      />

      {/* Top-Left Sector HUD */}
      <div className="pointer-events-none absolute top-4 left-14 z-[450] max-w-xs sm:max-w-sm">
        <div className="pointer-events-auto rounded-xl bg-[#0B1528]/90 backdrop-blur-md border border-[#95D0CC]/25 px-3.5 py-2.5 text-white shadow-lg">
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-[#00E5FF]">
            <Radio className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>Active Telemetry Sector</span>
          </div>
          <p className={`${microgrammaBold.className} text-sm mt-0.5 text-white`}>
            Delhi NCR · 5.0 km Ring
          </p>
          <p className="text-[11px] text-slate-300 mt-0.5">
            {isLoading
              ? 'Loading spatial telemetry…'
              : locatedCrew.length > 0
                ? `${locatedCrew.length} GPS beacon${locatedCrew.length === 1 ? '' : 's'} active on map`
                : liveLocationAvailability === 'unavailable'
                  ? 'Maps service unavailable — showing operating zone without fabricated pins'
                  : 'No active GPS pings in current filter'}
          </p>
        </div>
      </div>

      {/* Top-Right Recenter Control */}
      <div className="absolute top-4 right-4 z-[450]">
        <button
          type="button"
          onClick={handleRecenter}
          aria-label="Center map on available fleet"
          title="Center map on available fleet"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1528]/90 hover:bg-[#074139] text-slate-100 hover:text-[#95D0CC] border border-[#95D0CC]/30 px-3 py-2 text-xs font-semibold shadow-lg backdrop-blur-md transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5FF]"
        >
          <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Center Fleet</span>
        </button>
      </div>

      {/* Non-blocking Degraded GPS Banner when 0 markers */}
      {!isLoading && locatedCrew.length === 0 && (
        <div className="pointer-events-none absolute inset-x-4 bottom-20 sm:bottom-16 z-[450] flex justify-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#0B1528]/90 border border-slate-700/80 px-4 py-1.5 text-xs text-slate-200 shadow-lg backdrop-blur-md">
            <ShieldAlert className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
            <span>
              {liveLocationAvailability === 'unavailable'
                ? 'Live GPS feed unavailable from obpark-maps — crew roster below shows DB status only.'
                : 'Awaiting live GPS coordinates for matching crew — pan/zoom controls remain active.'}
            </span>
          </div>
        </div>
      )}

      {/* Bottom-Left Tactical Marker Legend */}
      <div
        className="absolute bottom-4 left-4 z-[450] rounded-xl bg-[#0B1528]/90 backdrop-blur-md border border-slate-700/80 px-3.5 py-2.5 text-[11px] text-slate-200 shadow-lg"
        aria-label="Map marker legend"
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full bg-[#00E5FF] border border-slate-900"
              aria-hidden="true"
            />
            <span>Driver</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full bg-[#F59E0B] border border-slate-900"
              aria-hidden="true"
            />
            <span>Mechanic</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full bg-[#3B82F6] ring-2 ring-blue-400/50"
              aria-hidden="true"
            />
            <span>On Trip</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full bg-[#64748B] border border-dashed border-slate-300"
              aria-hidden="true"
            />
            <span>Offline (Last GPS)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full border border-dashed border-[#00E5FF]"
              aria-hidden="true"
            />
            <span>5 km Radius</span>
          </span>
        </div>
      </div>
    </div>
  );
}
