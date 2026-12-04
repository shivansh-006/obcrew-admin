'use client';

import React, { useRef } from 'react';
import { RotateCcw, Search, X } from 'lucide-react';
import {
  CrewLiveStatus,
  CrewServiceType,
  LiveMapFilters,
} from '@/types/live-map';

interface TelemetryFilterBarProps {
  filters: LiveMapFilters;
  onChangeFilters: React.Dispatch<React.SetStateAction<LiveMapFilters>>;
  onResetFilters: () => void;
  totalCount: number;
  filteredCount: number;
}

const SERVICE_OPTIONS: { value: 'ALL' | CrewServiceType; label: string }[] = [
  { value: 'ALL', label: 'All Fleet' },
  { value: 'DRIVER', label: 'Drivers' },
  { value: 'MECHANIC', label: 'Mechanics' },
];

const STATUS_OPTIONS: { value: 'ALL' | CrewLiveStatus; label: string }[] = [
  { value: 'ALL', label: 'All Statuses' },
  { value: 'ON_TRIP', label: 'On Trip' },
  { value: 'IDLE', label: 'Idle' },
  { value: 'OFFLINE', label: 'Offline' },
];

export function TelemetryFilterBar({
  filters,
  onChangeFilters,
  onResetFilters,
  totalCount,
  filteredCount,
}: TelemetryFilterBarProps) {
  const toolbarRef = useRef<HTMLDivElement | null>(null);

  const hasActiveFilter =
    filters.serviceType !== 'ALL' ||
    filters.liveStatus !== 'ALL' ||
    filters.searchQuery.trim().length > 0;

  // Roving arrow-key navigation fallback for toolbar control buttons
  const handleToolbarKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (
      event.key !== 'ArrowRight' &&
      event.key !== 'ArrowLeft' &&
      event.key !== 'Home' &&
      event.key !== 'End'
    ) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (!target || target.tagName !== 'BUTTON') return;

    const buttons = Array.from(
      toolbarRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? []
    );
    const currentIndex = buttons.indexOf(target as HTMLButtonElement);
    if (currentIndex === -1 || buttons.length === 0) return;

    event.preventDefault();
    let nextIndex = currentIndex;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % buttons.length;
    else if (event.key === 'ArrowLeft')
      nextIndex = (currentIndex - 1 + buttons.length) % buttons.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = buttons.length - 1;

    buttons[nextIndex]?.focus();
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-3.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
      {/* Composite Filter Toolbar */}
      <div
        ref={toolbarRef}
        role="toolbar"
        aria-label="Fleet telemetry filters"
        onKeyDown={handleToolbarKeyDown}
        className="flex flex-wrap items-center gap-2.5"
      >
        <div
          role="group"
          aria-label="Crew role filter"
          className="inline-flex items-center p-1 rounded-lg bg-slate-100 border border-slate-200/70"
        >
          {SERVICE_OPTIONS.map((opt) => {
            const active = filters.serviceType === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onChangeFilters((prev) => ({ ...prev, serviceType: opt.value }))
                }
                className={`min-h-[32px] px-3 py-1 rounded-md text-xs font-semibold transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#074139] ${
                  active
                    ? 'bg-[#074139] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <span
          role="separator"
          aria-orientation="vertical"
          className="hidden sm:inline-block h-6 w-px bg-slate-200"
        />

        <div
          role="group"
          aria-label="Crew live status filter"
          className="inline-flex flex-wrap items-center p-1 rounded-lg bg-slate-100 border border-slate-200/70"
        >
          {STATUS_OPTIONS.map((opt) => {
            const active = filters.liveStatus === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onChangeFilters((prev) => ({ ...prev, liveStatus: opt.value }))
                }
                className={`min-h-[32px] px-3 py-1 rounded-md text-xs font-semibold transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#074139] ${
                  active
                    ? 'bg-[#0B1528] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {hasActiveFilter && (
          <button
            type="button"
            onClick={onResetFilters}
            className="min-h-[32px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#074139]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Search & Match Count */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full xl:w-auto">
        <div className="relative flex-1 sm:w-72">
          <label htmlFor="radar-crew-search" className="sr-only">
            Search crew by name, phone number, or booking code
          </label>
          <Search
            className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="radar-crew-search"
            type="search"
            value={filters.searchQuery}
            onChange={(e) =>
              onChangeFilters((prev) => ({ ...prev, searchQuery: e.target.value }))
            }
            placeholder="Search crew name, phone, booking…"
            className="w-full min-h-[36px] pl-9 pr-8 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#074139] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#074139] transition-all"
          />
          {filters.searchQuery.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onChangeFilters((prev) => ({ ...prev, searchQuery: '' }))
              }
              aria-label="Clear search query"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap">
          Showing <strong className="text-slate-900">{filteredCount}</strong> of{' '}
          <strong className="text-slate-900">{totalCount}</strong> crew
        </span>
      </div>
    </div>
  );
}
