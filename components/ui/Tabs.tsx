'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export interface TabOption<T extends string = string> {
  id: T;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  count?: number | string;
  badge?: React.ReactNode;
}

interface TabsProps<T extends string> {
  tabs: readonly TabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  idPrefix?: string;
  className?: string;
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  ariaLabel = 'View options',
  idPrefix = 'tab',
  className,
}: TabsProps<T>) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next =
        e.key === 'ArrowRight'
          ? (index + 1) % tabs.length
          : (index - 1 + tabs.length) % tabs.length;
      onChange(tabs[next].id);
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl border border-white/85 bg-white/70 p-1 backdrop-blur-md shadow-[0_6px_16px_-10px_rgba(16,24,23,0.18),inset_0_1px_0_rgba(255,255,255,0.95)]',
        className
      )}
    >
      {tabs.map((tab, idx) => {
        const Icon = tab.icon;
        const selected = tab.id === value;
        return (
          <button
            key={tab.id}
            id={`${idPrefix}-${tab.id}`}
            role="tab"
            type="button"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs leading-[1.4] font-semibold whitespace-nowrap transition-[background-color,color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#101817] focus-visible:ring-offset-1',
              selected
                ? 'bg-[#101817] text-[#D5E24A] shadow-[0_2px_4px_rgba(11,18,17,0.2),0_6px_12px_-6px_rgba(11,18,17,0.35)]'
                : 'text-[#394A43] hover:text-[#101817] hover:bg-white/75'
            )}
          >
            {Icon && (
              <Icon className={cn('h-3.5 w-3.5 shrink-0', selected ? 'text-[#D5E24A]' : 'text-[#52645D]')} />
            )}
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums',
                  selected ? 'bg-white/15 text-[#D5E24A]' : 'bg-[#101817]/[0.07] text-[#394A43]'
                )}
              >
                {tab.count}
              </span>
            )}
            {tab.badge}
          </button>
        );
      })}
    </div>
  );
}
