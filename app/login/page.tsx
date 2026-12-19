'use client';

import { useEffect, useState, Suspense } from 'react';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { microgrammaBold } from '@/lib/fonts';
import { useAuth } from '@/hooks/useAuth';
import { useAuthStore } from '@/store/auth.store';

const WAYPOINTS = [
  { label: 'Dispatch', desc: 'Spatial Routing' },
  { label: 'Crew & Fleet', desc: 'Driver & RSA' },
  { label: 'Settlements', desc: 'Ledgers' },
];

function ObCrewLoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loginWithCredentials } = useAuth();

  useEffect(() => {
    useAuthStore.getState().setLoggingOut(false);
  }, []);

  const isSessionExpired = searchParams.get('expired') === '1';
  const isUnauthorized = searchParams.get('unauthorized') === '1';
  const rawNext = searchParams.get('next');
  // Only follow paths inside this app (blocks redirects to other sites)
  const nextTarget =
    rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') && !rawNext.startsWith('/\\')
      ? rawNext
      : '/admin';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setIsLoading(true);
    setErrorMsg('');

    try {
      await loginWithCredentials(email.trim(), password);
      router.push(nextTarget);
    } catch (err: any) {
      setErrorMsg(err.message || "That email and password don't match. Try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-sm bg-white border border-[#A3B197]/50 rounded-2xl p-7 sm:p-8 shadow-sm">
      {/* Mobile-only brand text */}
      <div className="lg:hidden mb-7 flex flex-col items-center">
        <div className="px-3.5 py-1.5 rounded-lg bg-[#101817]">
          <h1
            className={`${microgrammaBold.className} text-[1.4rem] font-bold tracking-[0.08em] leading-none`}
          >
            <span className="text-[#D5E24A]">OB</span>
            <span className="text-white">CREW</span>
          </h1>
        </div>
        <p className="text-xs text-[#78857F] mt-2">Admin Panel</p>
      </div>

      <h2 className={`${microgrammaBold.className} text-[1.375rem] font-semibold text-[#2A2720]`}>
        Sign in
      </h2>
      <p className="text-sm text-[#78857F] mt-1 mb-7">
        Enter your credentials to access the admin panel.
      </p>

      {isUnauthorized && (
        <div className="mb-5 flex items-start gap-2 bg-[#D94B45]/10 border border-[#D94B45]/30 text-[#C03D37] rounded-lg px-3 py-2.5">
          <p className="text-xs">
            Access denied: Your account role is not authorized for the ObCrew Operations Portal.
          </p>
        </div>
      )}
      {isSessionExpired && (
        <div className="mb-5 flex items-start gap-2 bg-[#E99A35]/10 border border-[#E99A35]/35 text-[#B57018] rounded-lg px-3 py-2.5">
          <p className="text-xs">
            Your session has expired. Please sign in again to continue.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="email" className="text-sm font-semibold text-[#263431] mb-1.5 block">
            Email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="shiva@obrive.com"
            autoFocus
            autoComplete="email"
            required
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#A3B197] bg-white text-[#263431] placeholder:text-[#78857F] text-sm outline-none transition-colors focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/40"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="password" className="text-sm font-semibold text-[#263431] block">
              Password
            </label>
          </div>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="•••••••••••••••"
              autoComplete="current-password"
              required
              className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-[#A3B197] bg-white text-[#263431] placeholder:text-[#78857F] text-sm outline-none transition-colors focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/40"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#78857F] hover:text-[#2A2720]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2 bg-[#D94B45]/10 border border-[#D94B45]/30 rounded-lg px-3 py-2.5">
            <p className="text-xs text-[#C03D37]">{errorMsg}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading || !email.trim() || !password}
          className="w-full py-2.5 rounded-lg text-sm bg-[#D5E24A] hover:bg-[#C6D43B] text-[#2A2720] font-semibold disabled:opacity-50 flex items-center justify-center gap-2 transition-colors shadow-xs"
        >
          {isLoading ? (
            'Signing in…'
          ) : (
            <>
              Sign in <ArrowRight className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </form>

      <p className="text-[0.6875rem] text-[#78857F] text-center mt-8">
        OBCREW Admin · Restricted access
      </p>
    </div>
  );
}

export default function ObCrewLoginPage() {
  return (
    <div className="min-h-screen flex bg-[#D0DDD4] font-sans">
      <style>{`
        /* Calm, subtle radar rotation & gentle breathing pulses */
        @keyframes subtle-radar-sweep {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes gentle-ring-expand {
          0% { transform: scale(0.45); opacity: 0.4; }
          60% { opacity: 0.18; }
          100% { transform: scale(1.25); opacity: 0; }
        }
        @keyframes calm-blip-breathe {
          0%, 100% { transform: scale(1); opacity: 0.85; }
          50% { transform: scale(1.15); opacity: 0.55; }
        }
        @keyframes subtle-fade-in {
          from { opacity: 0; transform: translateY(5px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .calm-radar-arm {
          transform-origin: 200px 240px;
          animation: subtle-radar-sweep 14s linear infinite;
        }
        .calm-ring-1 {
          transform-origin: 200px 240px;
          animation: gentle-ring-expand 7s cubic-bezier(0.25, 1, 0.5, 1) infinite;
        }
        .calm-ring-2 {
          transform-origin: 200px 240px;
          animation: gentle-ring-expand 7s cubic-bezier(0.25, 1, 0.5, 1) infinite 3.5s;
        }
        .calm-driver-blip {
          transform-origin: 140px 170px;
          animation: calm-blip-breathe 4.5s ease-in-out infinite;
        }
        .calm-mechanic-blip {
          transform-origin: 255px 285px;
          animation: calm-blip-breathe 4.5s ease-in-out infinite 2.25s;
        }
        .calm-waypoint {
          animation: subtle-fade-in 0.8s ease-out backwards;
        }

        @media (prefers-reduced-motion: reduce) {
          .calm-radar-arm, .calm-ring-1, .calm-ring-2, .calm-driver-blip, .calm-mechanic-blip, .calm-waypoint {
            animation: none !important;
          }
        }
      `}</style>

      {/* Left — Dark Telemetry Radar Panel (#101817 / #D5E24A) */}
      <div
        className="hidden lg:flex lg:w-[46%] relative flex-col justify-between overflow-hidden px-12 py-10 bg-[#101817]"
      >
        {/* Brand Header */}
        <div>
          <h1 className={`${microgrammaBold.className} text-[1.85rem] font-bold tracking-[0.1em] leading-none`}>
            <span className="text-[#D5E24A]">OB</span>
            <span className="text-white">CREW</span>
          </h1>
          <p className="text-xs text-[#839D92] mt-1 tracking-wide">
            Admin Panel
          </p>
        </div>

        {/* Center: Subtle, Calm Radar & Telemetry SVG */}
        <div className="relative flex-1 my-8">
          <svg
            viewBox="0 0 400 480"
            className="absolute inset-0 w-full h-full"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="calmSweep" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#D5E24A" stopOpacity="0.22" />
                <stop offset="60%" stopColor="#D5E24A" stopOpacity="0.05" />
                <stop offset="100%" stopColor="#D5E24A" stopOpacity="0" />
              </linearGradient>
              <filter id="softGlow">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Concentric radar rings */}
            <circle cx="200" cy="240" r="170" stroke="#839D92" strokeOpacity="0.22" strokeWidth="1.2" fill="none" />
            <circle cx="200" cy="240" r="120" stroke="#839D92" strokeOpacity="0.28" strokeWidth="1.2" fill="none" />
            <circle cx="200" cy="240" r="70" stroke="#D5E24A" strokeOpacity="0.32" strokeWidth="1.2" fill="none" />

            {/* Subtle crosshair grid lines */}
            <line x1="30" y1="240" x2="370" y2="240" stroke="#839D92" strokeOpacity="0.2" strokeWidth="1" strokeDasharray="3 6" />
            <line x1="200" y1="70" x2="200" y2="410" stroke="#839D92" strokeOpacity="0.2" strokeWidth="1" strokeDasharray="3 6" />

            {/* Gentle, calm expanding rings */}
            <circle cx="200" cy="240" r="120" stroke="#D5E24A" strokeOpacity="0.45" strokeWidth="1.2" fill="none" className="calm-ring-1" />
            <circle cx="200" cy="240" r="120" stroke="#D5E24A" strokeOpacity="0.45" strokeWidth="1.2" fill="none" className="calm-ring-2" />

            {/* Slow, peaceful radar sweep sector */}
            <path
              d="M 200 240 L 360 200 A 170 170 0 0 0 200 70 Z"
              fill="url(#calmSweep)"
              className="calm-radar-arm"
            />

            {/* Central hub point */}
            <circle cx="200" cy="240" r="4.5" fill="#D5E24A" />
            <circle cx="200" cy="240" r="9" stroke="#D5E24A" strokeOpacity="0.4" fill="none" />

            {/* Driver Spot */}
            <g className="calm-driver-blip">
              <circle cx="140" cy="170" r="4" fill="#D5E24A" filter="url(#softGlow)" />
              <circle cx="140" cy="170" r="8" stroke="#D5E24A" strokeOpacity="0.35" fill="none" />
            </g>

            {/* Mechanic Spot */}
            <g className="calm-mechanic-blip">
              <circle cx="255" cy="285" r="4" fill="#E99A35" filter="url(#softGlow)" />
              <circle cx="255" cy="285" r="8" stroke="#E99A35" strokeOpacity="0.35" fill="none" />
            </g>
          </svg>

          {/* Waypoint labels */}
          <div className="relative h-full flex flex-col justify-between py-6 pl-[60%]">
            {WAYPOINTS.map((w, i) => (
              <div
                key={w.label}
                className="calm-waypoint flex items-center gap-2"
                style={{ animationDelay: `${0.15 + i * 0.15}s` }}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#D5E24A]" />
                <span className={`${microgrammaBold.className} text-[0.8125rem] text-white tracking-wide`}>
                  {w.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Left Text */}
        <div className="space-y-3">
          <p className="text-sm text-[#D0DDD4] leading-relaxed max-w-xs">
            Crew and User Management.
          </p>
          <div className="flex items-center gap-2 text-xs text-[#839D92]">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D5E24A] opacity-55" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#D5E24A]" />
            </span>
          </div>
        </div>
      </div>

      {/* Right — Clean, Simple Sign In Form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <Suspense fallback={<div className="w-full max-w-sm text-center text-sm text-[#78857F]">Loading…</div>}>
          <ObCrewLoginForm />
        </Suspense>
      </div>
    </div>
  );
}
