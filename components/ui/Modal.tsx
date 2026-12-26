'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import { cn } from '@/lib/utils';
import { drawerPanelVariants, modalOverlayVariants, modalPanelVariants } from '@/lib/motion';
import { Button } from './Button';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '5xl';
  zIndexClass?: string;
  disableClose?: boolean;
  children: React.ReactNode;
  bodyClassName?: string;
}

const MAX_WIDTH_MAP = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-3xl',
  '5xl': 'max-w-5xl',
};

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  headerActions,
  footer,
  maxWidth = 'lg',
  zIndexClass = 'z-50',
  disableClose = false,
  children,
  bodyClassName,
}: ModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !disableClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, disableClose, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          variants={modalOverlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={(e) => {
            if (e.target === e.currentTarget && !disableClose) onClose();
          }}
          className={cn(
            'fixed inset-0 flex items-center justify-center p-3 sm:p-4 bg-[#0B1211]/65 backdrop-blur-sm',
            zIndexClass
          )}
        >
          <motion.div
            variants={modalPanelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className={cn(
              'relative w-full max-h-[92vh] flex flex-col rounded-[24px] border border-white/85 bg-[#F7FAF8] shadow-[0_0_0_1px_rgba(16,24,23,0.08),0_4px_12px_rgba(11,18,17,0.12),0_20px_28px_-10px_rgba(11,18,17,0.16)] overflow-hidden',
              MAX_WIDTH_MAP[maxWidth]
            )}
          >
            {(title || headerActions) && (
              <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-[#101817]/10 bg-white/85 backdrop-blur-md shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  {icon && (
                    <div className="h-9 w-9 rounded-xl bg-[#101817] text-[#D5E24A] flex items-center justify-center shrink-0 shadow-xs">
                      {icon}
                    </div>
                  )}
                  <div className="min-w-0">
                    {title && (
                      <h3
                        className={cn(
                          microgrammaBold.className,
                          'text-sm font-bold text-[#101817] tracking-wide truncate'
                        )}
                      >
                        {title}
                      </h3>
                    )}
                    {subtitle && (
                      <p className="text-[11px] font-medium text-[#52645D] mt-0.5 truncate">
                        {subtitle}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {headerActions}
                  <button
                    type="button"
                    disabled={disableClose}
                    onClick={onClose}
                    aria-label="Close dialog"
                    className="p-1.5 rounded-xl text-[#52645D] hover:text-[#101817] hover:bg-[#101817]/[0.06] transition-colors disabled:opacity-40"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            <div className={cn('flex-1 overflow-y-auto custom-scrollbar p-5 sm:p-6', bodyClassName)}>
              {children}
            </div>

            {footer && (
              <div className="px-5 sm:px-6 py-4 border-t border-[#101817]/10 bg-white/75 flex flex-wrap items-center justify-end gap-2 shrink-0">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  kicker?: string;
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  widthClass?: string;
  ariaLabel?: string;
  children: React.ReactNode;
}

export function Drawer({
  isOpen,
  onClose,
  title,
  subtitle,
  kicker,
  headerActions,
  footer,
  widthClass = 'max-w-lg',
  ariaLabel = 'Details drawer',
  children,
}: DrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
        >
          <motion.div
            variants={modalOverlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 bg-[#0B1211]/55 backdrop-blur-[2px]"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.aside
            variants={drawerPanelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className={cn(
              'relative z-10 flex h-full w-full flex-col bg-[#F5F9F6] border-l border-white/75 shadow-[0_20px_60px_-15px_rgba(11,18,17,0.65)]',
              widthClass
            )}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#101817]/10 bg-white/85 backdrop-blur-md px-5 py-4 shrink-0">
              <div className="min-w-0 pr-2">
                {kicker && (
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#1B744C]">
                    {kicker}
                  </p>
                )}
                {title && (
                  <h2
                    className={cn(
                      microgrammaBold.className,
                      'mt-0.5 text-sm font-bold text-[#101817] truncate'
                    )}
                  >
                    {title}
                  </h2>
                )}
                {subtitle && (
                  <p className="text-xs text-[#52645D] mt-0.5 truncate">{subtitle}</p>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {headerActions}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close drawer"
                  className="p-2 rounded-xl border border-[#101817]/10 bg-white text-[#394A43] hover:text-[#101817] hover:bg-[#EAF2EF] transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-5">{children}</div>

            {footer && (
              <div className="border-t border-[#101817]/10 bg-white/85 p-4 shrink-0">
                {footer}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason?: string) => void | Promise<void>;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'success' | 'charcoal' | 'lime';
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  isSubmitting?: boolean;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'charcoal',
  requireReason = false,
  reasonLabel = 'Reason',
  reasonPlaceholder = 'Enter reason…',
  isSubmitting = false,
}: ConfirmDialogProps) {
  const [reason, setReason] = useState('');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setReason('');
      setValidationError('');
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (requireReason && !reason.trim()) {
      setValidationError('Please enter a reason to proceed.');
      return;
    }
    setValidationError('');
    await onConfirm(requireReason ? reason.trim() : undefined);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      icon={<AlertTriangle className="h-4 w-4" />}
      maxWidth="md"
      zIndexClass="z-[70]"
      disableClose={isSubmitting}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs leading-relaxed text-[#394A43]">{description}</p>

        {requireReason && (
          <div className="space-y-1.5">
            <label
              htmlFor="ob-confirm-reason"
              className="block text-[11px] font-bold uppercase tracking-[0.07em] text-[#394A43]"
            >
              {reasonLabel} <span className="text-[#C83731]">*</span>
            </label>
            <textarea
              id="ob-confirm-reason"
              rows={3}
              maxLength={500}
              value={reason}
              disabled={isSubmitting}
              onChange={(e) => {
                setReason(e.target.value);
                if (validationError && e.target.value.trim()) setValidationError('');
              }}
              placeholder={reasonPlaceholder}
              className="ob-input w-full rounded-xl px-3.5 py-2.5 text-xs text-[#101817] placeholder:text-[#52645D]/75 resize-none"
            />
            {validationError && (
              <p role="alert" className="text-[11px] font-medium text-[#C83731]">{validationError}</p>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#101817]/10">
          <Button
            variant="secondary"
            size="sm"
            onClick={onClose}
            disabled={isSubmitting}
            autoFocus={variant === 'danger'}
          >
            {cancelLabel}
          </Button>
          <Button
            type="submit"
            variant={variant}
            size="sm"
            loading={isSubmitting}
            disabled={isSubmitting || (requireReason && !reason.trim())}
          >
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
