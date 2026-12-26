'use client';

import { useEffect, useRef, useState, Suspense } from 'react';
import {
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  AlertTriangle,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { microgrammaBold } from '@/lib/fonts';
import { useAuth } from '@/hooks/useAuth';
import { useAuthStore } from '@/store/auth.store';

const WAYPOINTS = [
  { label: 'Dispatch', desc: 'Spatial Routing' },
  { label: 'Crew & Fleet', desc: 'Driver & RSA' },
  { label: 'Settlements', desc: 'Ledgers' },
];

function FalconCrest({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 14 592 592"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} select-none`}
      role="img"
      aria-label="ObPark"
    >
      <path
        d="M295.526 314.942C293.372 394.641 223.639 456.076 143.099 453.899C62.5588 451.723 1.71 386.76 3.86348 307.061C6.01696 227.362 73.0534 164.518 153.593 166.694C234.133 168.87 297.679 235.243 295.526 314.942Z"
        fill="#D5E24A"
      />
      <mask
        id="login_falcon_mask"
        style={{ maskType: 'alpha' }}
        maskUnits="userSpaceOnUse"
        x="3"
        y="166"
        width="293"
        height="288"
      >
        <path
          d="M295.526 314.946C293.372 394.645 223.639 456.079 143.099 453.903C62.5588 451.727 1.71 386.764 3.86348 307.065C6.01696 227.366 73.0534 164.522 153.593 166.698C234.133 168.874 297.679 235.247 295.526 314.946Z"
          fill="white"
        />
      </mask>
      <g mask="url(#login_falcon_mask)">
        <path
          d="M3.13512 299.704C55.0146 305.851 81.1424 313.149 127.19 338.822C146.239 347.934 158.97 351.143 185.913 352.656C227.411 355.704 247.602 363.33 267.929 397.369C259.057 408.717 251.615 415.603 237.343 426.068C234.514 391.046 202.317 378.751 186.444 377.76C142.085 375.958 126.111 399.777 123.668 411.912C140.46 376.708 178.15 379.33 194.897 385.042C225.383 396.061 229.071 421.696 226.929 432.441L216.562 437.621C224.587 425.862 218.243 410.917 213.801 405.625C204.048 392.495 182.594 391.099 173.086 392.042C150.34 396.281 142.965 409.166 142.121 415.079C146.76 402.496 161.113 397.532 167.711 396.623C197.4 393.46 207.066 411.797 208.188 421.361C209.453 446.697 170.386 452.998 150.898 452.643C117.322 452.959 82.1151 444.873 50.1386 427.708L130.868 427.7L41.6867 422.609L28.8925 411.373L111.241 411.44L23.414 405.924L14.166 395.133L94.7622 395.443L9.90783 389.896C-0.417067 372.294 -3.96407 361.976 -6.08513 341.584L3.37287 341.943C5.3882 357.794 8.26696 365.539 16.8893 377.257C10.2984 364.065 9.07738 356.358 9.86427 342.19L113.354 346.126C69.8169 320.003 45.4204 312.117 -0.153435 305.949L3.13512 299.704Z"
          fill="#2A2720"
        />
      </g>
      <path
        d="M1.86133 16H429.233H432.268L432.266 16.0263C452.33 16.3731 472.154 20.1575 490.708 27.1922C510.199 34.5813 527.909 45.4118 542.825 59.0651C557.742 72.7185 569.576 88.9273 577.648 106.766C585.721 124.605 589.877 143.724 589.877 163.033C589.877 182.343 585.721 201.463 577.648 219.3C569.576 237.14 557.742 253.348 542.825 267.002C527.909 280.655 510.199 291.486 490.708 298.875C472.574 305.75 453.231 309.521 433.635 310.013C453.231 310.504 472.574 314.273 490.708 321.148C510.199 328.537 527.909 339.368 542.825 353.021C557.742 366.675 569.576 382.885 577.648 400.723C585.721 418.562 589.877 437.682 589.877 456.99C589.877 476.299 585.721 495.418 577.648 513.258C569.576 531.096 557.742 547.305 542.825 560.958C527.909 574.613 510.199 585.441 490.708 592.831C472.152 599.867 452.328 603.651 432.264 603.998L432.268 604.237H1.86133V454.076H398.217C420.902 454.076 429.151 438.478 429.151 424.193L429.233 428.921V310.067V309.956V206.709L429.151 211.852C429.151 189.405 428.076 169.117 398.217 168.997L1.86133 166.161V16Z"
        fillRule="evenodd"
        clipRule="evenodd"
        fill="#D5E24A"
      />
    </svg>
  );
}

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
      className="ob-glass-card relative w-full max-w-[26rem] rounded-[28px] p-6 sm:p-8"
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
        <h2
          className={`${microgrammaBold.className} text-[1.45rem] font-bold tracking-[-0.01em] text-[#101817] mb-6`}
        >
          Sign In
        </h2>

        {isUnauthorized && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 bg-[#C83731]/12 backdrop-blur-md border border-[#C83731]/30 text-[#A92B26] rounded-xl px-3.5 py-2.5"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <p className="text-xs leading-relaxed font-medium">
              Access denied: Your account role is not authorized for the ObCrew Operations Portal.
            </p>
          </div>
        )}
        {isSessionExpired && (
          <div
            role="status"
            className="mb-5 flex items-start gap-2.5 bg-[#E99A35]/16 backdrop-blur-md border border-[#E99A35]/35 text-[#93550B] rounded-xl px-3.5 py-2.5"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <p className="text-xs leading-relaxed font-medium">
              Your session has expired. Please sign in again to continue.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#394A43] mb-1.5 block"
            >
              Operator Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@obcrew.com"
              autoFocus
              autoComplete="email"
              required
              className="ob-glass-input w-full px-3.5 py-2.5 rounded-xl text-[#101817] placeholder:text-[#52645D]/70 text-sm outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="password"
                className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#394A43] block"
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
                className="ob-glass-input w-full px-3.5 py-2.5 pr-10 rounded-xl text-[#101817] placeholder:text-[#52645D]/70 text-sm outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#52645D] hover:text-[#101817] transition-colors rounded-lg p-1.5 hover:bg-[#101817]/[0.06]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 bg-[#C83731]/12 backdrop-blur-md border border-[#C83731]/30 rounded-xl px-3.5 py-2.5"
            >
              <AlertCircle className="h-4 w-4 text-[#C83731] shrink-0 mt-0.5" />
              <p className="text-xs text-[#A92B26] leading-relaxed font-medium">{errorMsg}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="ob-glass-btn group w-full py-2.5 px-4 rounded-xl text-sm leading-[1.4] text-[#101817] font-bold disabled:opacity-65 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2 transition-[transform,filter,box-shadow] duration-150 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97]"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Authenticating…</span>
              </>
            ) : (
              <>
                <span>Sign in to Command</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5 group-disabled:translate-x-0" />
              </>
            )}
          </button>
        </form>

        <div className="mt-7 pt-4 border-t border-[#101817]/10 flex items-center justify-between text-[11px] text-[#52645D]">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <ShieldCheck className="h-3.5 w-3.5 text-[#1B744C]" />
            OBCREW Admin
          </span>
          <span className="font-medium">Authorized personnel only</span>
        </div>
      </div>
    </div>
  );
}

export default function ObCrewLoginPage() {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#D0DDD4] font-sans">
      <style>{`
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
          0%, 100% { transform: scale(1); opacity: 0.88; }
          50% { transform: scale(1.16); opacity: 0.55; }
        }
        @keyframes subtle-fade-in {
          from { opacity: 0; transform: translateY(5px); }
          to { opacity: 1; transform: translateY(0); }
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
          from { opacity: 0; transform: translate3d(0, 10px, 0) scale(0.99); }
          to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
        }

        .calm-radar-arm {
          transform-origin: 200px 230px;
          animation: subtle-radar-sweep 14s linear infinite;
        }
        .calm-ring-1 {
          transform-origin: 200px 230px;
          animation: gentle-ring-expand 7s cubic-bezier(0.25, 1, 0.5, 1) infinite;
        }
        .calm-ring-2 {
          transform-origin: 200px 230px;
          animation: gentle-ring-expand 7s cubic-bezier(0.25, 1, 0.5, 1) infinite 3.5s;
        }
        .calm-driver-blip {
          transform-origin: 140px 160px;
          animation: calm-blip-breathe 4.5s ease-in-out infinite;
        }
        .calm-mechanic-blip {
          transform-origin: 255px 275px;
          animation: calm-blip-breathe 4.5s ease-in-out infinite 2.25s;
        }
        .calm-waypoint {
          animation: subtle-fade-in 0.7s ease-out backwards;
        }
        .ob-orb-a {
          animation: orb-drift-a 16s ease-in-out infinite;
          will-change: transform;
        }
        .ob-orb-b {
          animation: orb-drift-b 19s ease-in-out infinite;
          will-change: transform;
        }

        .ob-glass-card {
          --mx: 22%;
          --my: 14%;
          --spot-opacity: 0;
          background: linear-gradient(
            142deg,
            rgba(255, 255, 255, 0.72) 0%,
            rgba(246, 250, 248, 0.54) 48%,
            rgba(232, 241, 236, 0.60) 100%
          );
          backdrop-filter: blur(26px) saturate(175%);
          -webkit-backdrop-filter: blur(26px) saturate(175%);
          border: 1px solid rgba(255, 255, 255, 0.84);
          box-shadow:
            0 32px 72px -20px rgba(11, 18, 17, 0.30),
            0 12px 28px -12px rgba(11, 18, 17, 0.14),
            0 0 0 1px rgba(16, 24, 23, 0.06),
            inset 0 1.5px 0 0 rgba(255, 255, 255, 0.96),
            inset 0 -1px 0 0 rgba(255, 255, 255, 0.40);
          animation: glass-rise 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        .ob-glass-sheen {
          background: linear-gradient(
            125deg,
            rgba(255, 255, 255, 0.55) 0%,
            rgba(255, 255, 255, 0.12) 26%,
            rgba(255, 255, 255, 0) 52%,
            rgba(213, 226, 74, 0.10) 100%
          );
        }

        .ob-glass-spotlight {
          opacity: var(--spot-opacity);
          transition: opacity 0.35s ease;
          background: radial-gradient(
            340px circle at var(--mx) var(--my),
            rgba(255, 255, 255, 0.50) 0%,
            rgba(213, 226, 74, 0.12) 26%,
            transparent 66%
          );
        }

        .ob-glass-rim {
          opacity: var(--spot-opacity);
          transition: opacity 0.35s ease;
          padding: 1px;
          background: radial-gradient(
            260px circle at var(--mx) var(--my),
            rgba(213, 226, 74, 0.68),
            rgba(255, 255, 255, 0.42) 38%,
            transparent 70%
          );
          -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
        }

        .ob-glass-input {
          background: rgba(255, 255, 255, 0.68);
          border: 1px solid rgba(16, 24, 23, 0.14);
          box-shadow: inset 0 1.5px 3px rgba(16, 24, 23, 0.045);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          transition: background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
        }
        .ob-glass-input:hover {
          background: rgba(255, 255, 255, 0.84);
          border-color: rgba(16, 24, 23, 0.22);
        }
        .ob-glass-input:focus {
          background: rgba(255, 255, 255, 0.96);
          border-color: rgba(16, 24, 23, 0.45);
          box-shadow:
            0 0 0 4px rgba(213, 226, 74, 0.34),
            inset 0 1px 2px rgba(16, 24, 23, 0.03);
        }
        .ob-glass-input:-webkit-autofill,
        .ob-glass-input:-webkit-autofill:hover,
        .ob-glass-input:-webkit-autofill:focus {
          -webkit-text-fill-color: #101817;
          -webkit-box-shadow: 0 0 0 1000px rgba(255, 255, 255, 0.88) inset;
          transition: background-color 9999s ease-in-out 0s;
        }

        .ob-glass-btn {
          background: linear-gradient(180deg, #E2EE60 0%, #D5E24A 52%, #C6D43B 100%);
          border: 1px solid rgba(16, 24, 23, 0.14);
          box-shadow:
            0 10px 24px -10px rgba(139, 152, 24, 0.55),
            inset 0 1.5px 0 rgba(255, 255, 255, 0.72),
            inset 0 -2px 3px rgba(16, 24, 23, 0.12);
          transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.2s ease, filter 0.2s ease;
        }
        .ob-glass-btn:hover:not(:disabled) {
          filter: brightness(1.03);
          box-shadow:
            0 14px 30px -10px rgba(139, 152, 24, 0.7),
            0 0 0 1px rgba(213, 226, 74, 0.5),
            inset 0 1.5px 0 rgba(255, 255, 255, 0.8);
          transform: translateY(-1px);
        }
        .ob-glass-btn:active:not(:disabled) {
          transform: translateY(0) scale(0.985);
        }

        .ob-ambient-grid {
          background-image:
            linear-gradient(to right, rgba(16, 24, 23, 0.05) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(16, 24, 23, 0.05) 1px, transparent 1px);
          background-size: 44px 44px;
          -webkit-mask-image: radial-gradient(ellipse 75% 75% at 50% 50%, #000 18%, transparent 80%);
          mask-image: radial-gradient(ellipse 75% 75% at 50% 50%, #000 18%, transparent 80%);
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

      {/* Mobile Compact Command Header */}
      <div className="lg:hidden bg-[#0B1211] px-5 py-4 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-3">
          <FalconCrest className="h-7 w-7" />
          <div>
            <p className={`${microgrammaBold.className} text-sm text-white tracking-wider`}>
              OB<span className="text-[#D5E24A]">CREW</span>
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#A5B7AE]">
              Fleet Command Centre
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] border border-white/12 px-2.5 py-1 text-[10px] font-semibold text-[#D5E24A]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#D5E24A]" />
          Online
        </span>
      </div>

      {/* Left — 50% Dark Spatial Fleet Telemetry Panel (#0B1211 / #D5E24A) */}
      <div className="hidden lg:flex lg:w-1/2 relative flex-col justify-between overflow-hidden px-10 xl:px-14 py-10 bg-[#0B1211] text-[#F3F7F4]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 68% 55% at 50% 50%, rgba(213, 226, 74, 0.08) 0%, rgba(27, 116, 76, 0.08) 45%, rgba(11, 18, 17, 0) 75%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        {/* Center Spatial Radar */}
        <div className="relative z-10 flex-1 my-4 min-h-[360px]">
          <svg
            viewBox="0 0 400 460"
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

            <circle cx="200" cy="230" r="175" stroke="#839D92" strokeOpacity="0.18" strokeWidth="1.2" fill="none" />
            <circle cx="200" cy="230" r="125" stroke="#839D92" strokeOpacity="0.26" strokeWidth="1.2" fill="none" />
            <circle cx="200" cy="230" r="72" stroke="#D5E24A" strokeOpacity="0.30" strokeWidth="1.2" fill="none" />

            <line x1="25" y1="230" x2="375" y2="230" stroke="#839D92" strokeOpacity="0.18" strokeWidth="1" strokeDasharray="3 6" />
            <line x1="200" y1="55" x2="200" y2="405" stroke="#839D92" strokeOpacity="0.18" strokeWidth="1" strokeDasharray="3 6" />

            <circle cx="200" cy="230" r="125" stroke="#D5E24A" strokeOpacity="0.45" strokeWidth="1.2" fill="none" className="calm-ring-1" />
            <circle cx="200" cy="230" r="125" stroke="#D5E24A" strokeOpacity="0.45" strokeWidth="1.2" fill="none" className="calm-ring-2" />

            <path
              d="M 200 230 L 365 190 A 175 175 0 0 0 200 55 Z"
              fill="url(#calmSweep)"
              className="calm-radar-arm"
            />

            <circle cx="200" cy="230" r="4.5" fill="#D5E24A" />
            <circle cx="200" cy="230" r="10" stroke="#D5E24A" strokeOpacity="0.38" fill="none" />

            <g className="calm-driver-blip">
              <circle cx="140" cy="160" r="4.5" fill="#D5E24A" filter="url(#softGlow)" />
              <circle cx="140" cy="160" r="10" stroke="#D5E24A" strokeOpacity="0.35" fill="none" />
            </g>

            <g className="calm-mechanic-blip">
              <circle cx="255" cy="275" r="4.5" fill="#E99A35" filter="url(#softGlow)" />
              <circle cx="255" cy="275" r="10" stroke="#E99A35" strokeOpacity="0.35" fill="none" />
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

      {/* Right — 50% Ambient Depth Field + Liquid Glass Sign In */}
      <div className="relative flex-1 lg:w-1/2 flex items-center justify-center px-5 sm:px-8 py-10 overflow-hidden bg-gradient-to-br from-[#DCE8DF] via-[#C9D8CE] to-[#B4C8BC] lg:border-l lg:border-white/45">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="ob-ambient-grid absolute inset-0" />

          <div
            className="ob-orb-a absolute top-[8%] right-[8%] h-[20rem] w-[20rem] rounded-full blur-[46px]"
            style={{
              background:
                'radial-gradient(circle at 38% 38%, rgba(226, 239, 86, 0.88) 0%, rgba(198, 214, 59, 0.55) 48%, rgba(213, 226, 74, 0) 74%)',
            }}
          />

          <div
            className="ob-orb-b absolute bottom-[8%] left-[8%] h-[21rem] w-[21rem] rounded-full blur-[48px]"
            style={{
              background:
                'radial-gradient(circle at 60% 42%, rgba(20, 46, 39, 0.65) 0%, rgba(44, 84, 72, 0.38) 48%, rgba(131, 157, 146, 0) 76%)',
            }}
          />

          <div
            className="absolute top-[16%] left-[14%] h-[17rem] w-[17rem] rounded-full blur-[54px]"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 255, 255, 0.90) 0%, rgba(234, 242, 239, 0.25) 55%, transparent 76%)',
            }}
          />

          <svg
            viewBox="0 0 600 600"
            className="absolute -left-24 top-1/2 -translate-y-1/2 h-[36rem] w-[36rem] opacity-35"
            fill="none"
          >
            <circle cx="300" cy="300" r="210" stroke="#101817" strokeOpacity="0.16" strokeWidth="1" />
            <circle cx="300" cy="300" r="275" stroke="#101817" strokeOpacity="0.09" strokeWidth="1" strokeDasharray="4 8" />
            <circle cx="445" cy="155" r="5" fill="#D5E24A" fillOpacity="0.85" />
          </svg>
        </div>

        <div className="relative z-10 w-full flex flex-col items-center gap-5">
          <div
            className="hidden lg:flex relative h-[4.25rem] w-[4.25rem] items-center justify-center rounded-full ring-1 ring-[#101817]/15 transition-transform duration-300 ease-out hover:-translate-y-0.5"
            style={{
              background:
                'radial-gradient(circle at 32% 24%, #1F2D29 0%, #101817 62%, #0B1110 100%)',
              boxShadow:
                '0 18px 38px -12px rgba(16, 24, 23, 0.48), 0 2px 8px -2px rgba(16, 24, 23, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.14)',
            }}
            aria-label="ObPark"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-2 rounded-full border border-[#101817]/12"
            />
            <FalconCrest className="h-8 w-8" />
          </div>

          <Suspense
            fallback={
              <div className="w-full max-w-[26rem] rounded-[28px] bg-white/70 p-8 text-center text-xs font-medium text-[#52645D]">
                Initializing secure login…
              </div>
            }
          >
            <ObCrewLoginForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
