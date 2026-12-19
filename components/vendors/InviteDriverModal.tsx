'use client';

import type { FormEvent } from 'react';
import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useMutation } from '@tanstack/react-query';
import { AlertTriangle, LoaderCircle, ShieldAlert, X } from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import { apiClient, ApiClientError } from '@/lib/api/client';

async function inviteAgencyDriver(vendorId: string, phoneNumber: string): Promise<void> {
  // Authoritative admin contract: POST /admin/vendors/:id/members
  // Body: { phoneNumber: string } (E.164 format with country code)
  // Guard: RolesGuard @Roles('ADMIN_OBPARK', 'SUPER_ADMIN_OBPARK')
  await apiClient(`/admin/vendors/${encodeURIComponent(vendorId)}/members`, {
    method: 'POST',
    body: JSON.stringify({ phoneNumber }),
  });
}

interface InviteDriverModalProps {
  vendorId: string;
  agencyName: string;
  onClose: () => void;
  onInvited: () => void;
}

export function InviteDriverModal({
  vendorId,
  agencyName,
  onClose,
  onInvited,
}: InviteDriverModalProps) {
  const [phoneNumber, setPhoneNumber] = useState('+91');
  const inviteMutation = useMutation({
    mutationFn: (number: string) => inviteAgencyDriver(vendorId, number),
  });

  // Backend DTO validation: Matches /^\+[1-9]\d{9,14}$/
  const PHONE_REGEX = /^\+[1-9]\d{9,14}$/;
  const cleanPhone = phoneNumber.trim().replace(/[\s()-]/g, '');
  const isPhoneValid = PHONE_REGEX.test(cleanPhone);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inviteMutation.isPending || !isPhoneValid) return;
    try {
      await inviteMutation.mutateAsync(cleanPhone);
      onInvited();
      onClose();
    } catch {
      // Handled by mutation error display below
    }
  };

  const isSubmitting = inviteMutation.isPending;
  const rawError = inviteMutation.error;

  let errorMessage = '';
  let isPermissionError = false;

  if (rawError instanceof ApiClientError) {
    if (rawError.status === 403) {
      isPermissionError = true;
      errorMessage =
        rawError.message ||
        'Freelancer Protection (403): Independent freelance partners cannot be bound to an agency fleet.';
    } else if (rawError.status === 404) {
      errorMessage =
        'No verified driver or mechanic was found with this phone number. The partner must first complete individual KYC.';
    } else if (rawError.status === 409) {
      errorMessage =
        'This partner is already affiliated with an agency or has an active invite pending.';
    } else {
      errorMessage = rawError.message;
    }
  } else if (rawError instanceof Error) {
    errorMessage = rawError.message;
  }

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !isSubmitting) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#101817]/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-[#A3B197]/50 bg-white p-6 shadow-2xl focus:outline-none">
          <div className="flex items-start justify-between gap-4 border-b border-[#A3B197]/35 pb-4">
            <div>
              <Dialog.Title className={`${microgrammaBold.className} text-sm font-bold text-[#2A2720]`}>
                Link Driver to Agency Fleet
              </Dialog.Title>
              <Dialog.Description className="mt-0.5 text-xs text-[#78857F]">
                Target Agency: <span className="font-semibold text-[#263431]">{agencyName}</span>
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                disabled={isSubmitting}
                aria-label="Close invite dialog"
                className="rounded-md p-1.5 text-[#78857F] hover:bg-[#EAF2EF] hover:text-[#2A2720] disabled:opacity-50 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label htmlFor="driver-phone" className="mb-1.5 block text-xs font-semibold text-[#263431]">
                Driver / Mechanic Mobile Number <span className="text-[#D94B45]">*</span>
              </label>
              <input
                id="driver-phone"
                type="tel"
                autoComplete="tel"
                required
                value={phoneNumber}
                onChange={(event) => {
                  setPhoneNumber(event.target.value);
                  if (inviteMutation.isError) inviteMutation.reset();
                }}
                placeholder="+919876543210"
                className="w-full rounded-lg border border-[#A3B197]/60 bg-white px-3 py-2 text-xs font-mono text-[#263431] placeholder:text-[#78857F] outline-none transition-colors focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/40"
              />
              <p className={`mt-1.5 text-[11px] ${cleanPhone.length > 3 && !isPhoneValid ? 'text-[#D94B45]' : 'text-[#78857F]'}`}>
                {cleanPhone.length > 3 && !isPhoneValid
                  ? 'Must include country code, e.g. +919876543210 (10–15 digits).'
                  : 'Backend contract requires international E.164 format.'}
              </p>
            </div>

            {errorMessage && (
              <div
                className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
                  isPermissionError
                    ? 'border-[#E99A35]/35 bg-[#E99A35]/12 text-[#B57018]'
                    : 'border-[#D94B45]/30 bg-[#D94B45]/10 text-[#C03D37]'
                }`}
              >
                {isPermissionError ? (
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B57018]" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D94B45]" />
                )}
                <div className="space-y-0.5">
                  <p className="font-bold">{isPermissionError ? 'Backend Role Guard' : 'Invitation Rejected'}</p>
                  <p className="text-[11px] leading-relaxed">{errorMessage}</p>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 border-t border-[#A3B197]/30 pt-4">
              <Dialog.Close asChild>
                <button
                  type="button"
                  disabled={isSubmitting}
                  className="rounded-lg border border-[#A3B197]/50 bg-white px-3.5 py-2 text-xs font-semibold text-[#263431] transition-colors hover:bg-[#EAF2EF] disabled:opacity-50"
                >
                  Cancel
                </button>
              </Dialog.Close>
              <button
                type="submit"
                disabled={isSubmitting || !isPhoneValid}
                className="flex items-center gap-1.5 rounded-lg bg-[#D5E24A] px-4 py-2 text-xs font-bold text-[#2A2720] shadow-sm transition-colors hover:bg-[#C6D43B] disabled:opacity-50"
              >
                {isSubmitting && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}
                Send Link Request
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
