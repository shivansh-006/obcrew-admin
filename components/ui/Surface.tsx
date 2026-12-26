'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { microgrammaBold } from '@/lib/fonts';

export type SurfaceVariant = 'glass' | 'data' | 'clay' | 'charcoal' | 'inset';

export interface SurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: SurfaceVariant;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const SURFACE_VARIANT: Record<SurfaceVariant, string> = {
  glass: 'ob-glass-surface rounded-[22px]',
  data: 'ob-data-surface rounded-[22px]',
  clay: 'ob-clay-card rounded-2xl',
  charcoal: 'ob-command-banner rounded-[22px] text-[#F3F7F4]',
  inset: 'ob-inset-panel rounded-xl',
};

const PADDING_MAP = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-7',
};

export function Surface({
  variant = 'glass',
  padding = 'none',
  className,
  children,
  ...props
}: SurfaceProps) {
  return (
    <div className={cn(SURFACE_VARIANT[variant], PADDING_MAP[padding], className)} {...props}>
      {children}
    </div>
  );
}

export function SurfaceHeader({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'px-5 py-4 border-b border-[#101817]/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function SurfaceTitle({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn(
        microgrammaBold.className,
        'text-sm font-bold tracking-[0.015em] text-[#101817]',
        className
      )}
      {...props}
    >
      {children}
    </h2>
  );
}
