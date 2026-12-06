'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ShieldCheck, Users } from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import { PendingKycReviewSection } from '@/components/crew/PendingKycReviewSection';
import { ActiveCrewRosterSection } from '@/components/crew/ActiveCrewRosterSection';
import type { ActiveRosterState, CrewManagementTab, PendingKycState } from '@/types/crew';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 20_000,
      refetchOnWindowFocus: true,
      retry: 1,
    },
  },
});

const TABS: {
  id: CrewManagementTab;
  label: string;
  icon: typeof ShieldCheck;
}[] = [
  { id: 'pending', label: 'Pending KYC Review', icon: ShieldCheck },
  { id: 'roster', label: 'Active Crew Roster', icon: Users },
];

export default function CrewVerificationPage() {
  return (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={<div className="p-6 text-xs text-slate-500">Loading crew operations…</div>}>
        <CrewManagementContent />
      </Suspense>
    </QueryClientProvider>
  );
}

function CrewManagementContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'roster' ? 'roster' : 'pending';
  const initialSearch = searchParams.get('search') ?? '';

  const [activeTab, setActiveTab] = useState<CrewManagementTab>(initialTab);

  const [pendingState, setPendingState] = useState<PendingKycState>({
    selectedRole: 'ALL',
    search: initialTab === 'pending' ? initialSearch : '',
    page: 1,
  });

  const [rosterState, setRosterState] = useState<ActiveRosterState>({
    search: initialTab === 'roster' ? initialSearch : '',
    serviceType: 'ALL',
    dutyStatus: 'ALL',
    onboardingType: 'ALL',
    page: 1,
    limit: 10,
  });

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    const paramSearch = searchParams.get('search');
    if (paramTab === 'roster' || paramTab === 'pending') {
      setActiveTab(paramTab);
    }
    if (paramSearch !== null) {
      if (paramTab === 'roster') {
        setRosterState((prev) => ({ ...prev, search: paramSearch, page: 1 }));
      } else {
        setPendingState((prev) => ({ ...prev, search: paramSearch, page: 1 }));
      }
    }
  }, [searchParams]);

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const nextIndex = e.key === 'ArrowRight' ? (index + 1) % TABS.length : (index - 1 + TABS.length) % TABS.length;
      setActiveTab(TABS[nextIndex].id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Tab Navigation */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
        <div>
          <h1 className={`${microgrammaBold.className} text-xl font-bold text-slate-900 tracking-wide`}>
            Crew Management &amp; Verification
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Verify pending crew onboarding and manage active drivers and roadside mechanics.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Crew management views"
          className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl shadow-sm self-start lg:self-auto"
        >
          {TABS.map((tab, index) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`crew-tab-${tab.id}`}
                role="tab"
                type="button"
                aria-selected={isSelected}
                aria-controls={`crew-tabpanel-${tab.id}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isSelected
                    ? 'bg-[#074139] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${isSelected ? 'text-[#95D0CC]' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Panels */}
      <div
        id="crew-tabpanel-pending"
        role="tabpanel"
        aria-labelledby="crew-tab-pending"
        hidden={activeTab !== 'pending'}
      >
        {activeTab === 'pending' && (
          <PendingKycReviewSection state={pendingState} onStateChange={setPendingState} />
        )}
      </div>

      <div
        id="crew-tabpanel-roster"
        role="tabpanel"
        aria-labelledby="crew-tab-roster"
        hidden={activeTab !== 'roster'}
      >
        {activeTab === 'roster' && (
          <ActiveCrewRosterSection state={rosterState} onStateChange={setRosterState} />
        )}
      </div>
    </div>
  );
}
