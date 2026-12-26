'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export type BadgeVariant =
  | 'neutral'
  | 'lime'
  | 'charcoal'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'cyan';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
  pulse?: boolean;
  size?: 'xs' | 'sm';
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-[#EAF2EF] text-[#394A43] border-[#101817]/12',
  lime: 'bg-[#D5E24A]/32 text-[#101817] border-[#B6C528]/55',
  charcoal: 'bg-[#101817] text-[#D5E24A] border-[#101817]',
  emerald: 'bg-[#1B744C]/12 text-[#165E3D] border-[#1B744C]/28',
  amber: 'bg-[#E99A35]/16 text-[#854D09] border-[#E99A35]/38',
  rose: 'bg-[#C83731]/12 text-[#A92B26] border-[#C83731]/28',
  cyan: 'bg-[#1E6F78]/12 text-[#134B52] border-[#1E6F78]/28',
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-[#52645D]',
  lime: 'bg-[#101817]',
  charcoal: 'bg-[#D5E24A]',
  emerald: 'bg-[#1B744C]',
  amber: 'bg-[#E99A35]',
  rose: 'bg-[#C83731]',
  cyan: 'bg-[#1E6F78]',
};

export function Badge({
  variant = 'neutral',
  dot = false,
  pulse = false,
  size = 'sm',
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-bold uppercase tracking-[0.05em] whitespace-nowrap',
        size === 'xs' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[10.5px]',
        BADGE_CLASSES[variant],
        className
      )}
      {...props}
    >
      {dot && (
        <span className="relative flex h-1.5 w-1.5 shrink-0" aria-hidden="true">
          {pulse && (
            <span
              className={cn(
                'animate-ping absolute inline-flex h-full w-full rounded-full opacity-75',
                DOT_CLASSES[variant]
              )}
            />
          )}
          <span className={cn('relative inline-flex rounded-full h-1.5 w-1.5', DOT_CLASSES[variant])} />
        </span>
      )}
      {children}
    </span>
  );
}
