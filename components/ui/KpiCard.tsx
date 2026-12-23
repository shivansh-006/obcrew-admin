'use client';

import React from 'react';
import { LucideIcon } from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';

export interface KpiCardProps {
  title: string;
  value: React.ReactNode;
  icon?: LucideIcon | React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  isLoading?: boolean;
  variant?: 'default' | 'amber' | 'emerald' | 'rose' | 'blue' | 'gray';
  className?: string;
  valueClassName?: string;
}

const VARIANTS = {
  default: {
    title: 'text-[#3A4B44]',
    iconBox: 'bg-[#EAF2EF] text-[#101817]',
    value: 'text-[#101817]',
  },
  amber: {
    title: 'text-[#9A5B0E]',
    iconBox: 'bg-[#E99A35]/20 text-[#9A5B0E]',
    value: 'text-[#9A5B0E]',
  },
  emerald: {
    title: 'text-[#1B744C]',
    iconBox: 'bg-[#23865A]/15 text-[#1B744C]',
    value: 'text-[#1B744C]',
  },
  rose: {
    title: 'text-[#C83731]',
    iconBox: 'bg-[#D94B45]/15 text-[#C83731]',
    value: 'text-[#C83731]',
  },
  blue: {
    title: 'text-[#1E2E2A]',
    iconBox: 'bg-[#DCE8E2] text-[#1E2E2A]',
    value: 'text-[#101817]',
  },
  gray: {
    title: 'text-[#4C5E57]',
    iconBox: 'bg-[#EAF2EF] text-[#4C5E57]',
    value: 'text-[#3A4B44]',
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
    <div className={`ob-clay-card rounded-2xl px-5 py-4 ${className}`}>
      <div className="flex items-start justify-between gap-2">
        <p className={`text-[10.5px] font-bold uppercase tracking-[0.08em] font-michroma leading-tight break-words flex-1 min-w-0 ${v.title}`}>
          {title}
        </p>
        {iconElement && (
          <div className={`ob-clay-icon p-2 rounded-xl shrink-0 ${v.iconBox}`}>
            {iconElement}
          </div>
        )}
      </div>

      <p className={`${microgrammaBold.className} text-2xl font-bold mt-2 tabular-nums ${v.value} ${valueClassName}`}>
        {isLoading ? '—' : value}
      </p>

      {(subtitle || action) ? (
        <div className="mt-1 flex items-center justify-between text-xs font-medium text-[#4C5E57] gap-2">
          {subtitle && (
            <div className="truncate">
              {typeof subtitle === 'string' ? <span>{subtitle}</span> : subtitle}
            </div>
          )}
          {action && <div className="ml-auto shrink-0">{action}</div>}
        </div>
      ) : null}
    </div>
  );
}

export default KpiCard;
