'use client';

import React from 'react';
import { LucideIcon } from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import { cn } from '@/lib/utils';

export interface KpiCardProps {
  title: string;
  value: React.ReactNode;
  icon?: LucideIcon | React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  isLoading?: boolean;
  variant?: 'default' | 'amber' | 'emerald' | 'rose' | 'blue' | 'gray' | 'charcoal';
  className?: string;
  valueClassName?: string;
}

const VARIANTS = {
  default: {
    card: 'ob-clay-card',
    title: 'text-[#394A43]',
    iconBox: 'bg-[#EAF2EF] text-[#101817]',
    value: 'text-[#101817]',
    subtitle: 'text-[#52645D]',
  },
  amber: {
    card: 'ob-clay-card',
    title: 'text-[#93550B]',
    iconBox: 'bg-[#E99A35]/20 text-[#93550B]',
    value: 'text-[#93550B]',
    subtitle: 'text-[#52645D]',
  },
  emerald: {
    card: 'ob-clay-card',
    title: 'text-[#1B744C]',
    iconBox: 'bg-[#1B744C]/15 text-[#1B744C]',
    value: 'text-[#1B744C]',
    subtitle: 'text-[#52645D]',
  },
  rose: {
    card: 'ob-clay-card',
    title: 'text-[#C83731]',
    iconBox: 'bg-[#C83731]/14 text-[#C83731]',
    value: 'text-[#C83731]',
    subtitle: 'text-[#52645D]',
  },
  blue: {
    card: 'ob-clay-card',
    title: 'text-[#15545B]',
    iconBox: 'bg-[#1E6F78]/14 text-[#15545B]',
    value: 'text-[#101817]',
    subtitle: 'text-[#52645D]',
  },
  gray: {
    card: 'ob-clay-card',
    title: 'text-[#52645D]',
    iconBox: 'bg-[#EAF2EF] text-[#52645D]',
    value: 'text-[#394A43]',
    subtitle: 'text-[#52645D]',
  },
  charcoal: {
    card: 'ob-command-banner text-[#F3F7F4]',
    title: 'text-[#A5B7AE]',
    iconBox: 'bg-white/10 text-[#D5E24A]',
    value: 'text-white',
    subtitle: 'text-[#A5B7AE]',
  },
};

export function KpiCard({
  title,
  value,
  icon,
  subtitle,
  action,
  isLoading = false,
  variant = 'default',
  className = '',
  valueClassName = '',
}: KpiCardProps) {
  const v = VARIANTS[variant] || VARIANTS.default;

  const renderIcon = () => {
    if (!icon) return null;
    if (React.isValidElement(icon)) return icon;
    const IconComponent = icon as LucideIcon;
    return <IconComponent className="h-4 w-4" />;
  };

  const iconElement = renderIcon();

  return (
    <div className={cn('rounded-2xl px-5 py-4', v.card, className)}>
      <div className="flex items-start justify-between gap-2.5">
        <p
          className={cn(
            'text-[10.5px] font-bold uppercase tracking-[0.07em] leading-snug flex-1 min-w-0',
            v.title
          )}
        >
          {title}
        </p>
        {iconElement && (
          <div
            className={cn(
              'ob-clay-icon h-9 w-9 rounded-xl shrink-0 flex items-center justify-center',
              v.iconBox
            )}
          >
            {iconElement}
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="h-7 w-24 mt-2.5 rounded-lg bg-[#D5E2DB]/80 animate-pulse" />
      ) : (
        <p
          className={cn(
            microgrammaBold.className,
            'text-lg sm:text-xl leading-[1.15] font-bold mt-3 tabular-nums truncate',
            v.value,
            valueClassName
          )}
        >
          {value}
        </p>
      )}

      {(subtitle || action) && (
        <div className={cn('mt-2 flex items-center justify-between text-xs font-medium gap-2', v.subtitle)}>
          {subtitle && (
            <div className="truncate">
              {typeof subtitle === 'string' ? <span>{subtitle}</span> : subtitle}
            </div>
          )}
          {action && <div className="ml-auto shrink-0">{action}</div>}
        </div>
      )}
    </div>
  );
}

export default KpiCard;
