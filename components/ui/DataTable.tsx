'use client';

import React from 'react';
import { AlertCircle, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import { cn } from '@/lib/utils';
import { Button } from './Button';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('rounded-xl bg-[#D8E5DD]/80 animate-pulse', className)}
    />
  );
}

export function TableSkeleton({
  rows = 5,
  cols = 6,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <div className="p-4 sm:p-5 space-y-3">
      {Array.from({ length: rows }).map((_, r) => (
        <div
          key={r}
          className="flex items-center gap-4 rounded-xl border border-[#101817]/[0.06] bg-white/70 px-4 py-3 animate-pulse"
        >
          {Array.from({ length: cols }).map((__, c) => (
            <div
              key={c}
              className={cn(
                'h-3.5 rounded-lg bg-[#D8E5DD]/85',
                c === 0 ? 'w-20' : c === cols - 1 ? 'w-16 ml-auto' : 'flex-1 max-w-[140px]'
              )}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div className={cn('py-12 px-6 text-center flex flex-col items-center gap-2.5', className)}>
      {icon && (
        <div className="ob-clay-icon h-11 w-11 rounded-2xl bg-[#EAF2EF] text-[#394A43] flex items-center justify-center mb-0.5">
          {icon}
        </div>
      )}
      <p className={cn(microgrammaBold.className, 'text-sm font-bold text-[#101817]')}>{title}</p>
      {description && (
        <p className="text-xs text-[#52645D] max-w-md leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({
  title = 'Unable to load data',
  message,
  onRetry,
  retryLabel = 'Retry',
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'py-10 px-6 text-center flex flex-col items-center gap-2.5',
        className
      )}
    >
      <div className="h-10 w-10 rounded-2xl bg-[#C83731]/12 border border-[#C83731]/25 text-[#C83731] flex items-center justify-center">
        <AlertCircle className="h-5 w-5" />
      </div>
      <p className={cn(microgrammaBold.className, 'text-sm font-bold text-[#101817]')}>{title}</p>
      <p className="text-xs text-[#C83731] max-w-md leading-relaxed">{message}</p>
      {onRetry && (
        <Button
          variant="outline-danger"
          size="sm"
          onClick={onRetry}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          className="mt-1"
        >
          {retryLabel}
        </Button>
      )}
    </div>
  );
}

export interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems?: number;
  itemLabel?: string;
  disabled?: boolean;
  onPageChange: (nextPage: number) => void;
  className?: string;
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  itemLabel = 'records',
  disabled = false,
  onPageChange,
  className,
}: PaginationProps) {
  return (
    <div
      className={cn(
        'flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-t border-[#101817]/[0.08] bg-[#F4F8F5]/75 px-4 sm:px-5 py-3 text-xs text-[#52645D]',
        className
      )}
    >
      <span className="tabular-nums font-medium">
        Page <strong className="text-[#101817]">{page}</strong> of{' '}
        <strong className="text-[#101817]">{totalPages}</strong>
        {totalItems !== undefined ? ` · ${totalItems} ${itemLabel}` : ''}
      </span>
      <div className="flex items-center gap-2 self-end sm:self-auto">
        <Button
          variant="secondary"
          size="xs"
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          leftIcon={<ChevronLeft className="h-3.5 w-3.5" />}
        >
          Previous
        </Button>
        <Button
          variant="secondary"
          size="xs"
          disabled={disabled || page >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          rightIcon={<ChevronRight className="h-3.5 w-3.5" />}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
