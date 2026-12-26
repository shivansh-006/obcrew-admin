import Link from 'next/link';
import { ArrowLeft, Compass } from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center ob-admin-canvas p-6">
      <div className="ob-glass-surface max-w-md w-full rounded-[24px] p-8 text-center">
        <div className="mx-auto mb-4 h-12 w-12 rounded-2xl bg-[#0E1715] text-[#D5E24A] flex items-center justify-center shadow-[0_2px_4px_rgba(11,18,17,0.18),0_8px_18px_-8px_rgba(11,18,17,0.4)]">
          <Compass className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="text-xs font-semibold text-[#465851] tabular-nums">404</p>
        <h1
          className={`${microgrammaBold.className} mt-1 text-xl font-bold leading-[1.15] text-[#101817]`}
        >
          Route not found
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#465851]">
          This operations view does not exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            href="/admin"
            className="ob-clay-btn-lime inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold leading-[1.4] text-[#101817]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Operations Hub</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
