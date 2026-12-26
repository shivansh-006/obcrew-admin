'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Spinner({
  size = 'md',
  className,
  label,
}: {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  label?: string;
}) {
  const sizeCls = size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-6 w-6' : 'h-4 w-4';
  return (
    <span className={cn('inline-flex items-center gap-2', className)} role="status">
      <Loader2 className={cn('animate-spin text-[#101817]', sizeCls)} />
      {label && <span className="text-xs font-medium text-[#52645D]">{label}</span>}
    </span>
  );
}

export function StatusIndicator({
  status,
  label,
  pulse = false,
  className,
}: {
  status: 'online' | 'warning' | 'offline' | 'error';
  label: string;
  pulse?: boolean;
  className?: string;
}) {
  const dotCls =
    status === 'online'
      ? 'bg-[#1B744C]'
      : status === 'warning'
        ? 'bg-[#E99A35]'
        : status === 'error'
          ? 'bg-[#C83731]'
          : 'bg-[#839D92]';

  return (
    <span className={cn('inline-flex items-center gap-2 text-xs font-semibold', className)}>
      <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
        {pulse && (
          <span
            className={cn('animate-ping absolute inline-flex h-full w-full rounded-full opacity-65', dotCls)}
          />
        )}
        <span className={cn('relative inline-flex rounded-full h-2 w-2', dotCls)} />
      </span>
      <span>{label}</span>
    </span>
  );
}

export function Tooltip({
  content,
  children,
  side = 'top',
  className,
}: {
  content: React.ReactNode;
  children: React.ReactNode;
  side?: 'top' | 'bottom' | 'right';
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  const posCls =
    side === 'bottom'
      ? 'top-full left-1/2 -translate-x-1/2 mt-1.5'
      : side === 'right'
        ? 'left-full top-1/2 -translate-y-1/2 ml-2'
        : 'bottom-full left-1/2 -translate-x-1/2 mb-1.5';

  return (
    <span
      className={cn('relative inline-flex', className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      {open && content && (
        <span
          role="tooltip"
          className={cn(
            'pointer-events-none absolute z-50 whitespace-nowrap rounded-lg border border-white/15 bg-[#101817] px-2.5 py-1 text-[11px] font-medium text-[#F3F7F4] shadow-lg',
            posCls
          )}
        >
          {content}
        </span>
      )}
    </span>
  );
}

export function Popover({
  trigger,
  children,
  align = 'right',
  className,
}: {
  trigger: (args: { open: boolean; toggle: () => void }) => React.ReactNode;
  children: (close: () => void) => React.ReactNode;
  align?: 'left' | 'right';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={cn('relative inline-block', className)}>
      {trigger({ open, toggle: () => setOpen((v) => !v) })}
      {open && (
        <div
          className={cn(
            'absolute top-full mt-2 z-50 min-w-[220px] rounded-2xl border border-white/85 bg-white/95 p-3 shadow-[0_20px_42px_-16px_rgba(16,24,23,0.3)] backdrop-blur-xl',
            align === 'right' ? 'right-0' : 'left-0'
          )}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}
