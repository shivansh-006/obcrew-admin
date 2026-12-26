'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ShieldCheck, Users } from 'lucide-react';
import { PendingKycReviewSection } from '@/components/crew/PendingKycReviewSection';
import { ActiveCrewRosterSection } from '@/components/crew/ActiveCrewRosterSection';
import { PageHeader, Surface, TableSkeleton, Tabs } from '@/components/ui';
import type { ActiveRosterState, CrewManagementTab, PendingKycState } from '@/types/crew';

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
    <Suspense
      fallback={
        <Surface variant="data">
          <TableSkeleton rows={5} cols={6} />
        </Surface>
      }
    >
      <CrewManagementContent />
    </Suspense>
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

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Workforce & Fleet · Verification"
        title="Crew"
        accentTitle="Management"
        description="Verify pending crew KYC documents and manage active chauffeurs and roadside mechanics."
      />

      <div className="flex items-center justify-between gap-4">
        <Tabs
          tabs={TABS}
          value={activeTab}
          onChange={setActiveTab}
          ariaLabel="Crew management views"
          idPrefix="crew-tab"
        />
      </div>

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
