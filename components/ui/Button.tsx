'use client';

import React, { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ButtonVariant =
  | 'lime'
  | 'charcoal'
  | 'secondary'
  | 'ghost'
  | 'dark-glass'
  | 'success'
  | 'danger'
  | 'outline-danger';

export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  lime: 'ob-clay-btn-lime font-bold text-[#101817]',
  charcoal: 'ob-btn-charcoal font-bold text-[#D5E24A]',
  secondary:
    'bg-white/90 hover:bg-white text-[#101817] border border-[#101817]/12 shadow-[0_0_0_1px_rgba(16,24,23,0.04),0_2px_4px_rgba(16,24,23,0.05),inset_0_1px_0_rgba(255,255,255,0.95)] font-semibold active:scale-[0.97]',
  ghost:
    'bg-transparent hover:bg-[#101817]/[0.06] text-[#394A43] hover:text-[#101817] font-semibold active:scale-[0.97]',
  'dark-glass': 'ob-glass-btn-dark text-white font-semibold',
  success:
    'bg-gradient-to-b from-[#23865A] to-[#1B744C] hover:brightness-105 text-white border border-[#155C3C]/30 shadow-[0_2px_4px_rgba(16,24,23,0.12),0_6px_14px_-6px_rgba(27,116,76,0.45),inset_0_1px_0_rgba(255,255,255,0.22)] font-semibold active:scale-[0.97]',
  danger:
    'bg-gradient-to-b from-[#D94B45] to-[#C83731] hover:brightness-105 text-white border border-[#A92B26]/30 shadow-[0_2px_4px_rgba(16,24,23,0.12),0_6px_14px_-6px_rgba(200,55,49,0.42),inset_0_1px_0_rgba(255,255,255,0.22)] font-semibold active:scale-[0.97]',
  'outline-danger':
    'bg-white/92 hover:bg-[#C83731]/10 text-[#C83731] border border-[#C83731]/35 font-semibold active:scale-[0.97]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'h-7 px-2.5 text-[11px] leading-[1.4] rounded-lg gap-1.5',
  sm: 'h-8 px-3 text-xs leading-[1.4] rounded-xl gap-1.5',
  md: 'h-9 px-4 text-xs leading-[1.4] rounded-xl gap-2',
  lg: 'h-10 px-5 text-sm leading-[1.4] rounded-xl gap-2',
  icon: 'h-9 w-9 p-0 rounded-xl justify-center',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'secondary',
      size = 'md',
      loading = false,
      disabled,
      leftIcon,
      rightIcon,
      children,
      className,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        className={cn(
          'inline-flex items-center justify-center whitespace-nowrap transition-[transform,background-color,border-color,color,box-shadow,filter] duration-150 ease-[cubic-bezier(0.32,0.72,0,1)] focus-visible:outline-none focus-visible:ring-2 disabled:opacity-50 disabled:pointer-events-none select-none',
          variant === 'dark-glass'
            ? 'focus-visible:ring-[#D5E24A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E1715]'
            : 'focus-visible:ring-[#101817] focus-visible:ring-offset-2',
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          size !== 'icon' &&
            leftIcon &&
            !rightIcon &&
            (size === 'xs' ? 'pl-2' : size === 'sm' ? 'pl-2.5' : size === 'md' ? 'pl-3' : 'pl-3.5'),
          size !== 'icon' &&
            rightIcon &&
            !leftIcon &&
            (size === 'xs' ? 'pr-2' : size === 'sm' ? 'pr-2.5' : size === 'md' ? 'pr-3' : 'pr-3.5'),
          className
        )}
        {...props}
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
        ) : (
          leftIcon && <span className="shrink-0 inline-flex items-center">{leftIcon}</span>
        )}
        {children}
        {!loading && rightIcon && (
          <span className="shrink-0 inline-flex items-center">{rightIcon}</span>
        )}
      </button>
    );
  }
);
Button.displayName = 'Button';
