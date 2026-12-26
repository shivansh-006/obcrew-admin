'use client';

import React, { forwardRef } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface FormFieldProps {
  label?: React.ReactNode;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  required,
  hint,
  error,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="block text-[11px] font-bold uppercase tracking-[0.07em] text-[#394A43]"
        >
          {label}
          {required && <span className="ml-0.5 text-[#C83731]">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p role="alert" className="text-[11px] font-medium text-[#C83731]">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[11px] text-[#52645D]">{hint}</p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'ob-input w-full rounded-xl px-3.5 py-2 text-xs text-[#101817] placeholder:text-[#52645D]/75',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'ob-input w-full rounded-xl px-3.5 py-2.5 text-xs text-[#101817] placeholder:text-[#52645D]/75 resize-none',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Select = forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, style, ...props }, ref) => (
  <div className="relative">
    <select
      ref={ref}
      style={{
        appearance: 'none',
        WebkitAppearance: 'none',
        MozAppearance: 'none',
        backgroundImage: 'none',
        ...style,
      }}
      className={cn(
        'ob-input w-full appearance-none rounded-xl pl-3.5 pr-9 py-2 text-xs font-medium text-[#101817] cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </select>
    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#52645D]" />
  </div>
));
Select.displayName = 'Select';

export interface SearchInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  containerClassName?: string;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  ({ value, onChange, onClear, containerClassName, className, placeholder = 'Search…', ...props }, ref) => {
    return (
      <div className={cn('relative', containerClassName)}>
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#52645D]" />
        <input
          ref={ref}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={cn(
            'ob-input w-full rounded-xl pl-9 pr-8 py-2 text-xs text-[#101817] placeholder:text-[#52645D]/75',
            className
          )}
          {...props}
        />
        {value.length > 0 && (
          <button
            type="button"
            onClick={() => {
              if (onClear) onClear();
              else onChange('');
            }}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#52645D] hover:bg-[#101817]/[0.06] hover:text-[#101817] transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    );
  }
);
SearchInput.displayName = 'SearchInput';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, className, ...props }, ref) => (
    <label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs text-[#101817]">
      <input
        ref={ref}
        type="checkbox"
        className={cn(
          'h-4 w-4 rounded-md border border-[#101817]/25 bg-white text-[#101817] accent-[#101817] focus-visible:ring-2 focus-visible:ring-[#D5E24A]',
          className
        )}
        {...props}
      />
      {label && <span className="font-medium">{label}</span>}
    </label>
  )
);
Checkbox.displayName = 'Checkbox';

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  id?: string;
}

export function Switch({ checked, onChange, label, disabled, id }: SwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'inline-flex items-center gap-2.5 text-xs font-semibold text-[#101817] disabled:opacity-50 select-none',
        disabled ? 'cursor-not-allowed' : 'cursor-pointer'
      )}
    >
      <span
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-150',
          checked
            ? 'bg-[#101817] border-[#101817]'
            : 'bg-[#DDE6E0] border-[#101817]/15 shadow-inner'
        )}
      >
        <span
          className={cn(
            'inline-block h-3.5 w-3.5 rounded-full transition-transform duration-150 shadow-xs',
            checked ? 'translate-x-4 bg-[#D5E24A]' : 'translate-x-0.5 bg-white'
          )}
        />
      </span>
      {label && <span>{label}</span>}
    </button>
  );
}

export interface RadioCardProps {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  description?: string;
  className?: string;
}

export function RadioCard({
  name,
  value,
  checked,
  onChange,
  title,
  description,
  className,
}: RadioCardProps) {
  return (
    <label
      className={cn(
        'flex items-start gap-3 p-3.5 rounded-xl border text-xs cursor-pointer transition-[background-color,border-color,box-shadow] duration-150',
        checked
          ? 'border-[#101817] bg-[#EAF2EF] ring-2 ring-[#D5E24A]/55 shadow-xs'
          : 'border-[#101817]/12 bg-white/80 hover:bg-white hover:border-[#101817]/25',
        className
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="mt-0.5 h-3.5 w-3.5 accent-[#101817]"
      />
      <div className="space-y-0.5">
        <span className="font-bold block text-[#101817]">{title}</span>
        {description && (
          <span className="text-[11px] text-[#52645D] block leading-snug">{description}</span>
        )}
      </div>
    </label>
  );
}
