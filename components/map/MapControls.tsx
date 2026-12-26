'use client';

import { Crosshair, RefreshCw, Users } from 'lucide-react';
import type { CrewFilter } from '@/types/spatial-telemetry';

const filters: { label: string; value: CrewFilter }[] = [
  { label: 'All crew', value: 'ALL' },
  { label: 'Drivers', value: 'DRIVER' },
  { label: 'Mechanics', value: 'MECHANIC' },
  { label: 'Available', value: 'AVAILABLE' },
  { label: 'En route', value: 'EN_ROUTE' },
  { label: 'On job', value: 'ON_JOB' },
];

export function MapControls({
  filter,
  onFilter,
  radius,
  onRadius,
  onRefresh,
}: {
  filter: CrewFilter;
  onFilter: (value: CrewFilter) => void;
  radius: boolean;
  onRadius: () => void;
  onRefresh: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-white/10 bg-[#0B1211]/70 px-4 py-3.5 backdrop-blur-md lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap gap-1.5">
        {filters.map((item) => {
          const active = filter === item.value;
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => onFilter(item.value)}
              className={`rounded-xl px-3 py-1.5 text-xs leading-[1.4] font-semibold transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] ${
                active
                  ? 'ob-clay-btn-lime font-bold'
                  : 'border border-white/12 bg-white/[0.05] text-[#CFE0D7] hover:bg-white/12 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onRadius}
          className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs leading-[1.4] font-semibold transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] ${
            radius
              ? 'ob-clay-btn-lime font-bold'
              : 'ob-glass-btn-dark text-[#F3F7F4]'
          }`}
        >
          <Crosshair size={14} />
          <span>5 km radius</span>
        </button>
        <button
          type="button"
          onClick={onRefresh}
          className="ob-glass-btn-dark flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-[#F3F7F4]"
        >
          <RefreshCw size={14} />
          <span>Refresh dispatches</span>
        </button>
      </div>
    </div>
  );
}

export function MapEmpty({ connecting }: { connecting: boolean }) {
  return (
    <div className="flex h-full min-h-[440px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0B1211]/85 px-6 text-center">
      <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-white/[0.08] border border-white/15 text-[#D5E24A]">
        <Users className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-bold text-white">
        {connecting ? 'Waiting for crew telemetry' : 'No eligible crew locations'}
      </h3>
      <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#A5B7AE]">
        {connecting
          ? 'The live surveillance channel is connecting. Crew will appear as the backend sends valid locations.'
          : 'No crew with valid coordinates are currently present in the surveillance snapshot.'}
      </p>
    </div>
  );
}
