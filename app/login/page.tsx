'use client';

import { useEffect, useRef, useState, Suspense } from 'react';
import Image from 'next/image';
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
  const cardRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el || e.pointerType === 'touch') return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
    el.style.setProperty('--spot-opacity', '1');
  };

  const handlePointerLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--spot-opacity', '0');
  };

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

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const resolvedEmail = (email || String(formData.get('email') ?? '')).trim();
    const resolvedPassword = password || String(formData.get('password') ?? '');
    if (!resolvedEmail || !resolvedPassword) return;
    if (resolvedEmail !== email) setEmail(resolvedEmail);
    if (resolvedPassword !== password) setPassword(resolvedPassword);
    setIsLoading(true);
    setErrorMsg('');

    try {
      await loginWithCredentials(resolvedEmail, resolvedPassword);
      router.push(nextTarget);
    } catch (err: any) {
      setErrorMsg(err.message || "That email and password don't match. Try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="ob-glass-card relative w-full max-w-[25rem] rounded-[28px] p-7 sm:p-9"
    >
      {/* Internal specular glass sheen & pointer-reactive refraction layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[28px] overflow-hidden"
      >
        <div className="ob-glass-sheen absolute inset-0" />
        <div className="ob-glass-spotlight absolute inset-0" />
        <div className="ob-glass-rim absolute inset-0 rounded-[28px]" />
      </div>

      <div className="relative z-10">
        {/* Mobile-only Falcon icon */}
        <div className="lg:hidden mb-7 flex justify-center">
          <div className="p-3 rounded-2xl bg-[#101817] border border-white/15 shadow-[0_10px_28px_-10px_rgba(16,24,23,0.45)]">
            <Image
              src="/obpark-falcon-icon.svg"
              alt="ObPark"
              width={649}
              height={605}
              priority
              unoptimized
              className="h-9 w-auto select-none"
            />
          </div>
        </div>

        <h2
          className={`${microgrammaBold.className} text-[1.45rem] font-semibold tracking-[-0.01em] text-[#101817]`}
        >
          Sign in
        </h2>
        <p className="text-[0.875rem] text-[#4C5E57] mt-1.5 mb-8 leading-relaxed">
          Enter your credentials to access the admin panel.
        </p>

        {isUnauthorized && (
          <div className="mb-5 flex items-start gap-2 bg-[#D94B45]/12 backdrop-blur-md border border-[#D94B45]/30 text-[#A92F29] rounded-xl px-3.5 py-2.5">
            <p className="text-xs leading-relaxed">
              Access denied: Your account role is not authorized for the ObCrew Operations Portal.
            </p>
          </div>
        )}
        {isSessionExpired && (
          <div className="mb-5 flex items-start gap-2 bg-[#E99A35]/14 backdrop-blur-md border border-[#E99A35]/35 text-[#93580F] rounded-xl px-3.5 py-2.5">
            <p className="text-xs leading-relaxed">
              Your session has expired. Please sign in again to continue.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="email"
              className="text-[0.8125rem] font-semibold text-[#1E2C29] tracking-[0.01em] mb-1.5 block"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="shiva@obrive.com"
              autoFocus
              autoComplete="email"
              required
              className="ob-glass-input w-full px-3.5 py-2.5 rounded-xl text-[#101817] placeholder:text-[#667871] text-sm outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="password"
                className="text-[0.8125rem] font-semibold text-[#1E2C29] tracking-[0.01em] block"
              >
                Password
              </label>
            </div>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="•••••••••••••••"
                autoComplete="current-password"
                required
                className="ob-glass-input w-full px-3.5 py-2.5 pr-10 rounded-xl text-[#101817] placeholder:text-[#667871] text-sm outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5D6F68] hover:text-[#101817] transition-colors rounded-md p-0.5"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 bg-[#D94B45]/12 backdrop-blur-md border border-[#D94B45]/30 rounded-xl px-3.5 py-2.5">
              <p className="text-xs text-[#A92F29] leading-relaxed">{errorMsg}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="ob-glass-btn group w-full py-2.5 px-4 rounded-xl text-sm text-[#171611] font-semibold disabled:opacity-65 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isLoading ? (
              'Signing in…'
            ) : (
              <>
                Sign in
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-disabled:translate-x-0" />
              </>
            )}
          </button>
        </form>

        <p className="text-[0.6875rem] tracking-[0.03em] text-[#4C5E57]/75 text-center mt-8">
          OBCREW Admin · Restricted access
        </p>
      </div>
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

        @keyframes orb-drift-a {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(-24px, 20px, 0) scale(1.06); }
        }
        @keyframes orb-drift-b {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(26px, -18px, 0) scale(1.08); }
        }
        @keyframes glass-rise {
          from { transform: translate3d(0, 10px, 0) scale(0.99); }
          to { transform: translate3d(0, 0, 0) scale(1); }
        }

        .ob-orb-a {
          animation: orb-drift-a 16s ease-in-out infinite;
          will-change: transform;
        }
        .ob-orb-b {
          animation: orb-drift-b 19s ease-in-out infinite;
          will-change: transform;
        }

        /* Architectural frosted glass card — high-craft optical refraction */
        .ob-glass-card {
          --mx: 22%;
          --my: 14%;
          --spot-opacity: 0;
          background: linear-gradient(
            142deg,
            rgba(255, 255, 255, 0.62) 0%,
            rgba(244, 249, 246, 0.40) 46%,
            rgba(229, 239, 233, 0.48) 100%
          );
          backdrop-filter: blur(26px) saturate(180%);
          -webkit-backdrop-filter: blur(26px) saturate(180%);
          border: 1px solid rgba(255, 255, 255, 0.78);
          box-shadow:
            0 32px 72px -20px rgba(16, 24, 23, 0.30),
            0 12px 28px -12px rgba(16, 24, 23, 0.16),
            0 0 0 1px rgba(16, 24, 23, 0.06),
            inset 0 1.5px 0 0 rgba(255, 255, 255, 0.95),
            inset 0 -1px 0 0 rgba(255, 255, 255, 0.35),
            inset 1px 0 0 0 rgba(255, 255, 255, 0.55);
          animation: glass-rise 0.5s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        .ob-glass-sheen {
          background: linear-gradient(
            125deg,
            rgba(255, 255, 255, 0.55) 0%,
            rgba(255, 255, 255, 0.12) 26%,
            rgba(255, 255, 255, 0) 52%,
            rgba(213, 226, 74, 0.12) 100%
          );
        }

        .ob-glass-spotlight {
          opacity: var(--spot-opacity);
          transition: opacity 0.35s ease;
          background: radial-gradient(
            340px circle at var(--mx) var(--my),
            rgba(255, 255, 255, 0.52) 0%,
            rgba(213, 226, 74, 0.14) 26%,
            transparent 66%
          );
        }

        .ob-glass-rim {
          opacity: var(--spot-opacity);
          transition: opacity 0.35s ease;
          padding: 1px;
          background: radial-gradient(
            260px circle at var(--mx) var(--my),
            rgba(213, 226, 74, 0.72),
            rgba(255, 255, 255, 0.4) 38%,
            transparent 70%
          );
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
        }

        .ob-glass-input {
          background: rgba(255, 255, 255, 0.56);
          border: 1px solid rgba(16, 24, 23, 0.13);
          box-shadow: inset 0 1px 2px rgba(16, 24, 23, 0.04);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          transition: background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
        }
        .ob-glass-input:hover {
          background: rgba(255, 255, 255, 0.72);
          border-color: rgba(16, 24, 23, 0.2);
        }
        .ob-glass-input:focus {
          background: rgba(255, 255, 255, 0.9);
          border-color: rgba(42, 39, 32, 0.5);
          box-shadow:
            0 0 0 4px rgba(213, 226, 74, 0.32),
            inset 0 1px 2px rgba(16, 24, 23, 0.03);
        }
        /* Keep browser-autofilled inputs cohesive with frosted glass */
        .ob-glass-input:-webkit-autofill,
        .ob-glass-input:-webkit-autofill:hover,
        .ob-glass-input:-webkit-autofill:focus {
          -webkit-text-fill-color: #101817;
          -webkit-box-shadow: 0 0 0 1000px rgba(255, 255, 255, 0.8) inset;
          transition: background-color 9999s ease-in-out 0s;
        }

        .ob-glass-btn {
          background: linear-gradient(180deg, #DDE958 0%, #D5E24A 52%, #C9D63D 100%);
          border: 1px solid rgba(42, 39, 32, 0.14);
          box-shadow:
            0 10px 24px -10px rgba(139, 152, 24, 0.55),
            inset 0 1px 0 rgba(255, 255, 255, 0.65),
            inset 0 -1px 0 rgba(42, 39, 32, 0.08);
          transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s ease, filter 0.2s ease;
        }
        .ob-glass-btn:hover:not(:disabled) {
          filter: brightness(1.03);
          box-shadow:
            0 14px 30px -10px rgba(139, 152, 24, 0.7),
            0 0 0 1px rgba(213, 226, 74, 0.5),
            inset 0 1px 0 rgba(255, 255, 255, 0.75);
          transform: translateY(-1px);
        }
        .ob-glass-btn:active:not(:disabled) {
          transform: translateY(0) scale(0.985);
        }

        .ob-ambient-grid {
          background-image:
            linear-gradient(to right, rgba(16, 24, 23, 0.055) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(16, 24, 23, 0.055) 1px, transparent 1px);
          background-size: 44px 44px;
          -webkit-mask-image: radial-gradient(ellipse 72% 72% at 50% 50%, #000 18%, transparent 78%);
          mask-image: radial-gradient(ellipse 72% 72% at 50% 50%, #000 18%, transparent 78%);
        }

        @media (prefers-reduced-motion: reduce) {
          .calm-radar-arm,
          .calm-ring-1,
          .calm-ring-2,
          .calm-driver-blip,
          .calm-mechanic-blip,
          .calm-waypoint,
          .ob-orb-a,
          .ob-orb-b,
          .ob-glass-card {
            animation: none !important;
          }
          .ob-glass-spotlight,
          .ob-glass-rim {
            display: none !important;
          }
        }
      `}</style>

      {/* Left — 50% Dark Telemetry Radar Panel (#101817 / #D5E24A) */}
      <div className="hidden lg:flex lg:w-1/2 relative flex-col justify-between overflow-hidden px-12 py-10 bg-[#101817]">
        {/* Subtle ambient radial glow behind the radar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 68% 58% at 50% 52%, rgba(213, 226, 74, 0.08) 0%, rgba(16, 24, 23, 0) 70%)',
          }}
        />

        {/* Brand Falcon Icon */}
        <div className="relative z-10">
          <Image
            src="/obpark-falcon-icon.svg"
            alt="ObPark"
            width={649}
            height={605}
            priority
            unoptimized
            className="h-12 w-auto select-none"
          />
        </div>

        {/* Center: Subtle, Calm Radar & Telemetry SVG */}
        <div className="relative z-10 flex-1 my-6">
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
      </div>

      {/* Right — 50% Ambient Depth Field + Frosted Glass Sign In */}
      <div className="relative w-full lg:w-1/2 flex items-center justify-center px-6 py-12 overflow-hidden bg-gradient-to-br from-[#DCE8DF] via-[#C9D8CE] to-[#B0C5B9] lg:border-l lg:border-white/40">
        {/* Layered ambient orbs & crisp shapes for authentic optical glass refraction */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {/* Deep architectural grid */}
          <div className="ob-ambient-grid absolute inset-0" />

          {/* Bold lime luminous sphere tucked behind the top-right corner of the card */}
          <div
            className="ob-orb-a absolute top-[8%] right-[10%] h-[21rem] w-[21rem] rounded-full blur-[44px]"
            style={{
              background:
                'radial-gradient(circle at 38% 38%, rgba(226, 239, 86, 0.95) 0%, rgba(198, 214, 59, 0.62) 48%, rgba(213, 226, 74, 0) 74%)',
            }}
          />

          {/* Sculpted emerald-obsidian sphere tucked behind the bottom-left corner of the card */}
          <div
            className="ob-orb-b absolute bottom-[8%] left-[10%] h-[22rem] w-[22rem] rounded-full blur-[46px]"
            style={{
              background:
                'radial-gradient(circle at 60% 42%, rgba(20, 46, 39, 0.72) 0%, rgba(44, 84, 72, 0.44) 48%, rgba(131, 157, 146, 0) 76%)',
            }}
          />

          {/* Secondary bright lime accent edge right behind card perimeter */}
          <div
            className="absolute top-[52%] right-[20%] h-[11rem] w-[11rem] rounded-full blur-[34px]"
            style={{
              background:
                'radial-gradient(circle, rgba(213, 226, 74, 0.72) 0%, rgba(213, 226, 74, 0) 72%)',
            }}
          />

          {/* Crisp studio specular glow behind upper-left */}
          <div
            className="absolute top-[16%] left-[14%] h-[18rem] w-[18rem] rounded-full blur-[54px]"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 255, 255, 0.92) 0%, rgba(234, 242, 239, 0.28) 55%, transparent 76%)',
            }}
          />

          {/* Echoed telemetry contour arcs connecting left and right halves */}
          <svg
            viewBox="0 0 600 600"
            className="absolute -left-24 top-1/2 -translate-y-1/2 h-[38rem] w-[38rem] opacity-40"
            fill="none"
          >
            <circle cx="300" cy="300" r="210" stroke="#101817" strokeOpacity="0.16" strokeWidth="1" />
            <circle cx="300" cy="300" r="275" stroke="#101817" strokeOpacity="0.09" strokeWidth="1" strokeDasharray="4 8" />
            <circle cx="445" cy="155" r="5" fill="#D5E24A" fillOpacity="0.85" />
          </svg>

          {/* Whisper-quiet film grain */}
          <div
            className="absolute inset-0 opacity-[0.045]"
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
            }}
          />
        </div>

        <div className="relative z-10 w-full flex justify-center">
          <Suspense fallback={<div className="w-full max-w-[25rem] text-center text-sm text-[#4C5E57]">Loading…</div>}>
            <ObCrewLoginForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
