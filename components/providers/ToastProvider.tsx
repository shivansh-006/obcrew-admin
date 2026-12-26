'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { OB_EASE } from '@/lib/motion';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  title?: string;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  toast: (options: { title?: string; message: string; variant?: ToastVariant; durationMs?: number }) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const VARIANT_META: Record<
  ToastVariant,
  { icon: React.ComponentType<{ className?: string }>; badgeCls: string; borderCls: string }
> = {
  success: {
    icon: CheckCircle2,
    badgeCls: 'bg-[#1B744C]/20 text-[#D5E24A]',
    borderCls: 'border-[#D5E24A]/30',
  },
  error: {
    icon: AlertCircle,
    badgeCls: 'bg-[#C83731]/25 text-[#FF8A85]',
    borderCls: 'border-[#C83731]/45',
  },
  warning: {
    icon: AlertTriangle,
    badgeCls: 'bg-[#E99A35]/20 text-[#F4B860]',
    borderCls: 'border-[#E99A35]/40',
  },
  info: {
    icon: Info,
    badgeCls: 'bg-white/10 text-[#A5B7AE]',
    borderCls: 'border-white/15',
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    ({
      title,
      message,
      variant = 'info',
      durationMs = 4200,
    }: {
      title?: string;
      message: string;
      variant?: ToastVariant;
      durationMs?: number;
    }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setItems((prev) => [...prev.slice(-3), { id, title, message, variant }]);
      if (durationMs > 0) {
        window.setTimeout(() => {
          setItems((prev) => prev.filter((item) => item.id !== id));
        }, durationMs);
      }
    },
    []
  );

  const value: ToastContextValue = {
    toast,
    success: (message, title) => toast({ message, title, variant: 'success' }),
    error: (message, title) => toast({ message, title, variant: 'error', durationMs: 5500 }),
    warning: (message, title) => toast({ message, title, variant: 'warning' }),
    info: (message, title) => toast({ message, title, variant: 'info' }),
    dismiss,
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="pointer-events-none fixed right-4 top-20 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5 sm:right-6"
      >
        <AnimatePresence initial={false}>
          {items.map((item) => {
            const meta = VARIANT_META[item.variant];
            const Icon = meta.icon;
            return (
              <motion.div
                key={item.id}
                role="status"
                initial={{ opacity: 0, y: -10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 24, scale: 0.96 }}
                transition={{ duration: 0.2, ease: OB_EASE }}
                className={`pointer-events-auto flex items-start gap-3 rounded-2xl border ${meta.borderCls} bg-[#101817]/95 px-4 py-3 text-[#F3F7F4] shadow-[0_18px_36px_-12px_rgba(11,18,17,0.65)] backdrop-blur-xl`}
              >
                <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${meta.badgeCls}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  {item.title && (
                    <p className="text-xs font-bold tracking-wide text-white">{item.title}</p>
                  )}
                  <p className="text-xs leading-relaxed text-[#D0DDD4]">{item.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Dismiss notification"
                  className="rounded-lg p-1 text-[#A5B7AE] transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    // Graceful no-op fallback if ever rendered outside provider in isolation
    return {
      toast: () => {},
      success: () => {},
      error: () => {},
      warning: () => {},
      info: () => {},
      dismiss: () => {},
    };
  }
  return ctx;
}
