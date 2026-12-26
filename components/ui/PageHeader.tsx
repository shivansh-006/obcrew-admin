'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import { cn } from '@/lib/utils';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface PageHeaderProps {
  title: React.ReactNode;
  accentTitle?: React.ReactNode;
  description?: React.ReactNode;
  kicker?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
  variant?: 'command' | 'mineral';
  className?: string;
}

export function PageHeader({
  title,
  accentTitle,
  description,
  kicker,
  breadcrumbs,
  actions,
  variant = 'command',
  className,
}: PageHeaderProps) {
  const isCommand = variant === 'command';

  return (
    <section
      className={cn(
        isCommand
          ? 'ob-command-banner rounded-[24px] p-5 sm:p-6 text-[#F3F7F4]'
          : 'ob-glass-surface rounded-[22px] p-5 sm:p-6 text-[#101817]',
        'flex flex-col lg:flex-row lg:items-center justify-between gap-4',
        className
      )}
    >
      <div className="min-w-0 space-y-1.5">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
            {breadcrumbs.map((crumb, index) => (
              <React.Fragment key={`${crumb.label}-${index}`}>
                {index > 0 && (
                  <ChevronRight
                    className={cn(
                      'h-3 w-3 shrink-0',
                      isCommand ? 'text-[#A5B7AE]/60' : 'text-[#52645D]/60'
                    )}
                  />
                )}
                {crumb.href ? (
                  <Link
                    href={crumb.href}
                    className={cn(
                      'transition-colors',
                      isCommand
                        ? 'text-[#A5B7AE] hover:text-[#D5E24A]'
                        : 'text-[#52645D] hover:text-[#101817]'
                    )}
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className={isCommand ? 'text-[#D5E24A] font-semibold' : 'text-[#101817] font-semibold'}>
                    {crumb.label}
                  </span>
                )}
              </React.Fragment>
            ))}
          </nav>
        )}

        {kicker && (
          <p
            className={cn(
              'text-[10px] font-bold uppercase tracking-[0.16em]',
              isCommand ? 'text-[#D5E24A]' : 'text-[#1B744C]'
            )}
          >
            {kicker}
          </p>
        )}

        <h1
          className={cn(
            microgrammaBold.className,
            'text-lg sm:text-xl md:text-[1.4rem] font-bold tracking-[0.015em] leading-[1.15]',
            isCommand ? 'text-white' : 'text-[#101817]'
          )}
        >
          {title}
          {accentTitle && (
            <>
              {' '}
              <span className={isCommand ? 'text-[#D5E24A]' : 'text-[#1B744C]'}>{accentTitle}</span>
            </>
          )}
        </h1>

        {description && (
          <p
            className={cn(
              'text-xs sm:text-[0.8125rem] leading-relaxed max-w-2xl',
              isCommand ? 'text-[#B9CBC2]' : 'text-[#465851]'
            )}
          >
            {description}
          </p>
        )}
      </div>

      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </section>
  );
}
