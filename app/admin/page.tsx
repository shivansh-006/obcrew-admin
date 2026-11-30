'use client';

import { Users, MapPin, Building2, AlertTriangle, ArrowUpRight, TrendingUp } from 'lucide-react';
import { microgrammaBold } from '@/lib/fonts';
import Link from 'next/link';
import { KpiCard } from '@/components/ui/KpiCard';

export default function DashboardPage() {
  const stats = [
    { label: 'Active Drivers', value: '42', change: '+12% from yesterday', icon: Users, variant: 'default' as const },
    { label: 'Roadside Mechanics', value: '18', change: '5 on active service', icon: MapPin, variant: 'default' as const },
    { label: 'Fleet Agencies', value: '7', change: '2 pending KYC', icon: Building2, variant: 'default' as const },
    { label: 'Pending Incident Reports', value: '3', change: 'Requires resolution', icon: AlertTriangle, variant: 'amber' as const },
  ];

  return (
    <div className="space-y-6">
      {/* Top Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-[#074139] text-white shadow-xs border border-[#CAEDE6]/30">
        <div>
          <h1 className={`${microgrammaBold.className} text-xl md:text-2xl font-bold tracking-wide`}>
            OBCrew Admin
          </h1>
          <p className="text-xs text-[#95D0CC] mt-1">
            Real-time telemetry and dispatch status across ObPark chauffeur and roadside networks.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/admin/live-map"
            className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-xs font-semibold backdrop-blur-sm transition-all flex items-center gap-1.5"
          >
            <span>Live Telemetry Radar</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/admin/crew"
            className="px-4 py-2 bg-[#95D0CC] text-[#074139] hover:bg-[#b0dedb] rounded-xl text-xs font-bold transition-all shadow-xs"
          >
            Verify Crew (5 Pending)
          </Link>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <KpiCard
            key={s.label}
            title={s.label}
            value={s.value}
            icon={s.icon}
            variant={s.variant}
            subtitle={
              <span className="flex items-center gap-1 text-[0.6875rem] text-gray-400">
                <TrendingUp className="h-3 w-3 text-emerald-600" />
                {s.change}
              </span>
            }
          />
        ))}
      </div>

      {/* Quick Action Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-white border border-[#CAEDE6]/60 shadow-xs space-y-4 hover:border-[#074139]/20 transition-all">
          <h2 className={`${microgrammaBold.className} text-sm font-semibold text-gray-900 flex items-center justify-between`}>
            <span>Pending Crew KYC Reviews</span>
            <Link href="/admin/crew" className="text-xs text-[#074139] hover:underline font-normal font-sans">View all →</Link>
          </h2>
          <div className="space-y-3">
            {[
              { name: 'Rajesh Sharma', role: 'CHAUFFEUR DRIVER', phone: '+91 98765 43210', status: 'DOCS_UPLOADED' },
              { name: 'Amit Verma', role: 'RSA MECHANIC', phone: '+91 91234 56789', status: 'PENDING_POLICE' },
              { name: 'Vikas Kumar', role: 'CHAUFFEUR DRIVER', phone: '+91 99887 76655', status: 'DOCS_UPLOADED' },
            ].map((crew, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 rounded-xl border border-gray-100 hover:border-[#CAEDE6]/60 hover:bg-[#E6F5F2]/20 transition-colors">
                <div>
                  <p className="text-xs font-semibold text-gray-900">{crew.name}</p>
                  <p className="text-[10px] text-gray-400">{crew.role} · {crew.phone}</p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                  {crew.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-white border border-[#CAEDE6]/60 shadow-xs space-y-4 hover:border-[#074139]/20 transition-all">
          <h2 className={`${microgrammaBold.className} text-sm font-semibold text-gray-900 flex items-center justify-between`}>
            <span>Recent Tri-Party Wallet Settled</span>
            <Link href="/admin/settlements" className="text-xs text-[#074139] hover:underline font-normal font-sans">Ledgers →</Link>
          </h2>
          <div className="space-y-3">
            {[
              { trip: 'BK-9021', type: 'CHAUFFEUR (4 hrs)', total: '₹1,200', split: 'Driver ₹840 · Vendor ₹180 · ObPark ₹180' },
              { trip: 'BK-9022', type: 'MECHANIC RSA (Battery Jump)', total: '₹850', split: 'Mechanic ₹722.5 · ObPark ₹127.5 (85/15)' },
              { trip: 'BK-9023', type: 'CHAUFFEUR (Outstation)', total: '₹2,800', split: 'Driver ₹2,380 · ObPark ₹420 (Freelance 85/15)' },
            ].map((settle, idx) => (
              <div key={idx} className="p-3 rounded-xl border border-gray-100 hover:border-[#CAEDE6]/60 hover:bg-[#E6F5F2]/20 transition-colors space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-800">{settle.trip} · {settle.type}</span>
                  <span className="text-xs font-semibold text-[#074139]">{settle.total}</span>
                </div>
                <p className="text-[10px] text-gray-400">{settle.split}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
