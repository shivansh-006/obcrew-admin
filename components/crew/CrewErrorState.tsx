'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CrewApiError } from '@/lib/crew-api';
import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface CrewErrorStateProps {
  error: unknown;
  onRetry?: () => void;
  notFoundText?: string;
  showBackToList?: boolean;
  variant?: 'block' | 'inline';
}

export function CrewErrorState({
  error,
  onRetry,
  notFoundText,
  showBackToList = false,
  variant = 'block',
}: CrewErrorStateProps) {
  const pathname = usePathname();
  const status = error instanceof CrewApiError ? error.status : -1;
  const fallback = error instanceof Error ? error.message : 'Something went wrong.';

  let message = fallback;
  let action: React.ReactNode = null;

  if (status === 401) {
    message = 'Your session has expired. Please sign in again.';
    action = (
      <Link
        href={`/login?expired=1&next=${encodeURIComponent(pathname || '/admin/crew')}`}
        className={
          variant === 'inline'
            ? 'font-semibold underline hover:text-[#A92B26]'
            : 'ob-clay-btn-lime px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center'
        }
      >
        Sign in again
      </Link>
    );
  } else if (status === 403) {
    message = "You don't have access to crew verification.";
  } else if (status === 404) {
    message = notFoundText || fallback;
    if (showBackToList) {
      action = (
        <Link
          href="/admin/crew"
          className="px-3.5 py-2 rounded-xl border border-[#101817]/15 bg-white text-xs font-semibold text-[#101817] hover:bg-[#EAF2EF]"
        >
          Back to crew list
        </Link>
      );
    }
  } else if (onRetry && variant === 'block') {
    action = (
      <Button variant="secondary" size="sm" onClick={onRetry}>
        Try again
      </Button>
    );
  }

  if (variant === 'inline') {
    return (
      <p className="text-xs font-medium text-[#C83731]">
        {message}
        {action && <> {action}</>}
      </p>
    );
  }

  return (
    <div className="p-10 flex flex-col items-center gap-3 text-center">
      <div className="h-10 w-10 rounded-2xl bg-[#C83731]/12 border border-[#C83731]/25 text-[#C83731] flex items-center justify-center">
        <AlertCircle className="h-5 w-5" />
      </div>
      <p className="text-xs font-medium text-[#C83731] max-w-md">{message}</p>
      {action}
    </div>
  );
}
