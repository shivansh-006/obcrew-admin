'use client';

import { X, MapPin, Navigation, Clock3, BriefcaseBusiness } from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import { Badge } from '@/components/ui/Badge';
import type { ActiveDispatch, ConnectionStatus, CrewLocationUpdate } from '@/types/spatial-telemetry';

const statusName = {
  AVAILABLE: 'Available',
  EN_ROUTE: 'En route',
  ON_JOB: 'On job',
};

export function CrewDetailsDrawer({
  crew,
  dispatch,
  connection,
  onClose,
}: {
  crew: CrewLocationUpdate | undefined;
  dispatch: ActiveDispatch | undefined;
  connection: ConnectionStatus;
  onClose: () => void;
}) {
  if (!crew) return null;

  return (
    <aside className="absolute inset-y-2 right-2 z-[500] w-[calc(100%-1rem)] max-w-sm overflow-y-auto custom-scrollbar rounded-2xl border border-white/75 bg-[#F5F9F6]/95 backdrop-blur-2xl shadow-2xl sm:relative sm:inset-auto sm:z-10 sm:my-3 sm:mr-3 sm:w-80 sm:shrink-0">
      <div className="flex items-start justify-between border-b border-[#101817]/10 bg-white/80 p-4 sm:p-5">
        <div className="min-w-0 pr-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#1B744C]">
            Crew Surveillance
          </p>
          <h2 className={`${microgrammaBold.className} mt-1 text-base font-bold text-[#101817] truncate`}>
            {crew.name}
          </h2>
          <p className="mt-0.5 text-[11px] font-mono text-[#52645D] truncate">
            {crew.role === 'DRIVER' ? 'Driver' : 'Roadside mechanic'} · {crew.crewId}
          </p>
        </div>
        <button
          type="button"
          aria-label="Close crew details"
          onClick={onClose}
          className="rounded-xl p-2 text-[#52645D] hover:text-[#101817] hover:bg-[#EAF2EF] transition-colors"
        >
          <X size={16} />
        </button>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        <section className="space-y-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#52645D]">
            Live Telemetry
          </p>
          <div className="ob-inset-panel rounded-xl p-3 space-y-2.5 text-xs">
            <Info
              icon={<MapPin size={14} />}
              label="Coordinates"
              value={`${crew.lat.toFixed(5)}, ${crew.lng.toFixed(5)}`}
              mono
            />
            <Info
              icon={<Navigation size={14} />}
              label="Heading"
              value={crew.heading === undefined ? 'Not supplied' : `${Math.round(crew.heading)}°`}
              mono
            />
            <Info
              icon={<Clock3 size={14} />}
              label="GPS Timestamp"
              value={crew.timestamp ? new Date(crew.timestamp).toLocaleString() : 'Not supplied'}
            />
          </div>

          <div className="flex items-center justify-between text-xs pt-1">
            <span className="text-[#52645D] font-medium">Backend status</span>
            <Badge
              variant={
                crew.status === 'ON_JOB'
                  ? 'charcoal'
                  : crew.status === 'EN_ROUTE'
                    ? 'amber'
                    : 'emerald'
              }
              size="xs"
            >
              {statusName[crew.status]}
            </Badge>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#52645D] font-medium">Connection</span>
            <span className="text-xs font-bold text-[#101817] capitalize">
              {connection.replace('_', ' ')}
            </span>
          </div>
        </section>

        <section className="border-t border-[#101817]/10 pt-4 space-y-3">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#52645D]">
            <BriefcaseBusiness size={13} />
            Active Booking
          </p>
          {dispatch ? (
            <div className="ob-inset-panel rounded-xl p-3.5 space-y-2.5 text-xs">
              <div className="font-mono font-bold text-[#101817]">{dispatch.bookingId}</div>
              <Info
                label="Service / Status"
                value={`${dispatch.serviceType} · ${dispatch.status.replace('_', ' ')}`}
              />
              <Info label="Customer" value={dispatch.customer.name || 'Not provided'} />
              <Info label="Pickup" value={dispatch.pickup.address || 'Address not provided'} />
              <Info
                label="Pickup Coordinates"
                value={`${dispatch.pickup.lat}, ${dispatch.pickup.lng}`}
                mono
              />
              <Info label="Destination" value={dispatch.destination?.address || 'Not provided'} />
              {dispatch.destination && (
                <Info
                  label="Destination Coordinates"
                  value={
                    dispatch.destination.lat === null || dispatch.destination.lng === null
                      ? 'Not provided'
                      : `${dispatch.destination.lat}, ${dispatch.destination.lng}`
                  }
                  mono
                />
              )}
            </div>
          ) : (
            <p className="ob-inset-panel rounded-xl p-3 text-xs leading-relaxed text-[#52645D]">
              No active dispatch associated with this crew in the current results.
            </p>
          )}
        </section>
      </div>
    </aside>
  );
}

function Info({
  icon,
  label,
  value,
  mono = false,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex gap-2">
      {icon && <span className="mt-0.5 text-[#52645D] shrink-0">{icon}</span>}
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase text-[#52645D]">{label}</p>
        <p className={`break-words text-xs font-semibold text-[#101817] ${mono ? 'font-mono' : ''}`}>
          {value}
        </p>
      </div>
    </div>
  );
}
