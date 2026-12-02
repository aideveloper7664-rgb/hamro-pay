import { useEffect, useState } from 'react';
import {
  FontAwesomeIcon,
  faShieldHalved,
  faBolt,
  faHandshake,
} from '../lib/fontawesome';

const LOGO_SRC = '/assets/aistudio/HamroPay_logo_4K_704df172.png';
const TOTAL_DURATION_MS = 5000;
const FADE_START_MS = 4600;

interface SplashScreenProps {
  onComplete?: () => void;
}

export default function SplashScreen({ onComplete }: SplashScreenProps) {
  const shouldSkip =
    typeof window !== 'undefined' &&
    (window.location.pathname.startsWith('/pay/') ||
      window.location.pathname.startsWith('/auth/callback'));

  const [visible, setVisible] = useState<boolean>(() => !shouldSkip);
  const [fading, setFading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);

  useEffect(() => {
    if (shouldSkip) {
      onComplete?.();
      return;
    }

    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / FADE_START_MS);
      const eased = 1 - Math.pow(1 - ratio, 1.85);
      setProgress(Math.min(100, Math.round(eased * 100)));

      if (ratio < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    const fadeTimer = window.setTimeout(() => {
      setProgress(100);
      setFading(true);
    }, FADE_START_MS);

    const hideTimer = window.setTimeout(() => {
      setVisible(false);
      onComplete?.();
    }, TOTAL_DURATION_MS);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [shouldSkip, onComplete]);

  if (!visible) return null;

  return (
    <div
      aria-label="Loading HamroPay"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden bg-[#050001] select-none transition-all duration-400 ease-out ${
        fading ? 'opacity-0 scale-[1.015] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      style={{
        backgroundColor: '#050001',
        backgroundImage:
          'radial-gradient(ellipse at 50% 42%, rgba(165, 8, 28, 0.22) 0%, rgba(18, 2, 5, 0.96) 52%, #050001 100%)',
      }}
    >
      <style>{`
        @keyframes hpFadeScaleIn {
          0% {
            opacity: 0;
            transform: translateY(10px) scale(0.95);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes hpBarPulse {
          0%, 100% {
            box-shadow: 0 0 12px rgba(255, 24, 52, 0.75), 0 0 24px rgba(255, 24, 52, 0.35);
          }
          50% {
            box-shadow: 0 0 18px rgba(255, 42, 70, 0.95), 0 0 32px rgba(255, 24, 52, 0.55);
          }
        }
        .hp-splash-enter {
          animation: hpFadeScaleIn 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .hp-splash-fill {
          animation: hpBarPulse 1.8s ease-in-out infinite;
        }
      `}</style>

      {/* Top-Left Diagonal Crimson Waves */}
      <svg
        className="pointer-events-none absolute top-0 left-0 w-[340px] sm:w-[560px] md:w-[680px] h-auto opacity-95"
        viewBox="0 0 680 340"
        fill="none"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="hpTopWaveA" x1="0" y1="0" x2="640" y2="260" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#d90722" stopOpacity="0.88" />
            <stop offset="55%" stopColor="#8e0316" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#200105" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="hpTopWaveB" x1="0" y1="0" x2="480" y2="300" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ff1f3d" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#2a0207" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M0 0 H460 C350 95 205 185 0 250 Z" fill="url(#hpTopWaveA)" />
        <path
          d="M0 165 C180 120 330 62 470 0"
          stroke="url(#hpTopWaveB)"
          strokeWidth="2.5"
          fill="none"
        />
        <path
          d="M0 305 C195 230 390 135 585 0"
          stroke="rgba(255, 36, 66, 0.25)"
          strokeWidth="1.5"
          fill="none"
        />
      </svg>

      {/* Subtle Crimson Dot Matrix Patterns */}
      <div
        className="pointer-events-none absolute top-14 right-6 sm:top-16 sm:right-12 w-32 h-24 sm:w-44 sm:h-32 opacity-35"
        style={{
          backgroundImage: 'radial-gradient(rgba(255, 42, 68, 0.7) 1.5px, transparent 1.5px)',
          backgroundSize: '14px 14px',
          maskImage: 'radial-gradient(circle at center, black 30%, transparent 80%)',
          WebkitMaskImage: 'radial-gradient(circle at center, black 30%, transparent 80%)',
        }}
      />
      <div
        className="pointer-events-none hidden md:block absolute left-10 bottom-36 w-40 h-28 opacity-30"
        style={{
          backgroundImage: 'radial-gradient(rgba(255, 42, 68, 0.75) 1.5px, transparent 1.5px)',
          backgroundSize: '14px 14px',
          maskImage: 'radial-gradient(circle at center, black 25%, transparent 80%)',
          WebkitMaskImage: 'radial-gradient(circle at center, black 25%, transparent 80%)',
        }}
      />

      {/* Desktop Bottom Left Mountain Silhouette */}
      <svg
        className="pointer-events-none hidden md:block absolute bottom-6 left-0 w-[440px] lg:w-[540px] h-auto opacity-90"
        viewBox="0 0 540 210"
        fill="none"
      >
        <defs>
          <linearGradient id="hpMtnFill" x1="180" y1="20" x2="260" y2="210" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6c0614" />
            <stop offset="55%" stopColor="#290208" />
            <stop offset="100%" stopColor="#090102" />
          </linearGradient>
        </defs>
        <path
          d="M0 195 L65 130 L105 148 L175 68 L222 108 L268 38 L322 106 L372 135 L430 165 L510 198 L540 210 L0 210 Z"
          fill="url(#hpMtnFill)"
        />
        <path
          d="M65 130 L105 148 L175 68 L222 108 L268 38 L322 106 L372 135 L430 165"
          stroke="rgba(255, 42, 72, 0.55)"
          strokeWidth="1.6"
          fill="none"
        />
        <path
          d="M268 38 L248 92 L274 128 L255 168"
          stroke="rgba(255, 65, 92, 0.35)"
          strokeWidth="1.2"
          fill="none"
        />
        <path
          d="M175 68 L160 118 L184 146"
          stroke="rgba(255, 65, 92, 0.3)"
          strokeWidth="1.1"
          fill="none"
        />
      </svg>

      {/* Desktop Bottom Right Pagoda Temple Silhouette */}
      <svg
        className="pointer-events-none hidden md:block absolute bottom-6 right-4 w-[360px] lg:w-[430px] h-auto opacity-90"
        viewBox="0 0 420 230"
        fill="none"
      >
        <defs>
          <linearGradient id="hpTempleFill" x1="260" y1="20" x2="260" y2="230" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#560410" />
            <stop offset="100%" stopColor="#120104" />
          </linearGradient>
        </defs>
        {/* Smaller side shrine */}
        <g stroke="rgba(255, 38, 66, 0.5)" strokeWidth="1.2" fill="url(#hpTempleFill)">
          <path d="M98 128 L104 140 H92 Z" />
          <path d="M62 152 Q98 144 134 152 L124 160 H72 Z" />
          <path d="M52 174 Q98 164 144 174 L134 182 H62 Z" />
          <rect x="68" y="182" width="60" height="32" />
        </g>
        {/* Main 4-tier Nepali Pagoda */}
        <g stroke="rgba(255, 42, 72, 0.65)" strokeWidth="1.35" fill="url(#hpTempleFill)">
          {/* Spire */}
          <line x1="270" y1="18" x2="270" y2="38" stroke="rgba(255, 80, 105, 0.85)" strokeWidth="1.8" />
          <path d="M262 46 L270 32 L278 46 Z" />
          {/* Tier 1 */}
          <path d="M224 64 Q270 54 316 64 L303 73 H237 Z" />
          <rect x="242" y="73" width="56" height="14" />
          {/* Tier 2 */}
          <path d="M204 94 Q270 81 336 94 L320 105 H220 Z" />
          <rect x="228" y="105" width="84" height="17" />
          {/* Tier 3 */}
          <path d="M184 130 Q270 115 356 130 L338 142 H202 Z" />
          <rect x="212" y="142" width="116" height="20" />
          {/* Tier 4 */}
          <path d="M164 170 Q270 154 376 170 L356 183 H184 Z" />
          {/* Base Plinth & Pillars */}
          <rect x="196" y="183" width="148" height="34" />
          <rect x="256" y="191" width="28" height="26" fill="#080102" />
          <line x1="220" y1="183" x2="220" y2="217" />
          <line x1="240" y1="183" x2="240" y2="217" />
          <line x1="300" y1="183" x2="300" y2="217" />
          <line x1="320" y1="183" x2="320" y2="217" />
        </g>
      </svg>

      {/* Mobile Bottom Mountains & Pagoda Silhouette */}
      <svg
        className="pointer-events-none md:hidden absolute bottom-8 inset-x-0 w-full h-auto opacity-90"
        viewBox="0 0 430 175"
        fill="none"
        preserveAspectRatio="xMidYMax slice"
      >
        <defs>
          <linearGradient id="hpMobTemple" x1="215" y1="20" x2="215" y2="175" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#650513" />
            <stop offset="100%" stopColor="#140104" />
          </linearGradient>
        </defs>
        {/* Background Mountain Peaks */}
        <path
          d="M0 155 L58 102 L115 128 L185 88 L265 118 L345 64 L430 120 L430 175 L0 175 Z"
          fill="#1b0206"
          stroke="rgba(255, 36, 66, 0.35)"
          strokeWidth="1.2"
        />
        {/* Foreground Pagoda */}
        <g stroke="rgba(255, 48, 76, 0.65)" strokeWidth="1.25" fill="url(#hpMobTemple)">
          <line x1="175" y1="30" x2="175" y2="46" stroke="rgba(255, 85, 110, 0.85)" strokeWidth="1.6" />
          <path d="M169 52 L175 41 L181 52 Z" />
          <path d="M142 66 Q175 58 208 66 L198 74 H152 Z" />
          <rect x="155" y="74" width="40" height="11" />
          <path d="M126 91 Q175 81 224 91 L212 100 H138 Z" />
          <rect x="142" y="100" width="66" height="14" />
          <path d="M110 120 Q175 108 240 120 L226 130 H124 Z" />
          <rect x="130" y="130" width="90" height="32" />
          <rect x="165" y="138" width="20" height="24" fill="#070102" />
        </g>
      </svg>

      {/* Bottom Sweeping Crimson Wave */}
      <svg
        className="pointer-events-none absolute bottom-0 inset-x-0 w-full h-[88px] sm:h-[115px]"
        viewBox="0 0 1440 140"
        fill="none"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="hpBottomWave" x1="0" y1="60" x2="1440" y2="90" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ff1430" />
            <stop offset="35%" stopColor="#940418" />
            <stop offset="72%" stopColor="#380209" />
            <stop offset="100%" stopColor="#e80a26" />
          </linearGradient>
        </defs>
        <path
          d="M0 34 C290 118 620 132 1020 92 C1210 73 1345 45 1440 12 V140 H0 Z"
          fill="url(#hpBottomWave)"
          opacity="0.9"
        />
        <path
          d="M0 68 C340 130 780 125 1440 44 V140 H0 Z"
          fill="#070102"
          opacity="0.72"
        />
        <path
          d="M0 34 C290 118 620 132 1020 92 C1210 73 1345 45 1440 12"
          stroke="rgba(255, 72, 95, 0.75)"
          strokeWidth="2.5"
          fill="none"
        />
      </svg>

      {/* ============ CENTER CONTENT ============ */}
      <div className="relative z-10 w-full max-w-3xl px-5 sm:px-6 flex flex-col items-center text-center hp-splash-enter -mt-12 md:-mt-4">
        {/* MOBILE HERO LOCKUP */}
        <div className="flex md:hidden flex-col items-center w-full">
          <div className="w-48 h-48 sm:w-60 sm:h-60 flex items-center justify-center">
            <img
              src={LOGO_SRC}
              alt="Hamro Pay"
              className="w-full h-full object-contain mix-blend-screen drop-shadow-[0_0_26px_rgba(255,28,58,0.45)]"
            />
          </div>
          <p className="mt-2 w-full text-[11.5px] sm:text-[13px] font-semibold tracking-[0.08em] sm:tracking-[0.14em] text-[#f3e5e8]/90 flex items-center justify-center gap-2 sm:gap-2.5 whitespace-nowrap">
            <span>Fast</span>
            <span className="w-1 h-1 rounded-full bg-[#ff1e3b] shadow-[0_0_6px_#ff1e3b] shrink-0" />
            <span>Secure</span>
            <span className="w-1 h-1 rounded-full bg-[#ff1e3b] shadow-[0_0_6px_#ff1e3b] shrink-0" />
            <span>Reliable</span>
          </p>
        </div>

        {/* DESKTOP HERO LOCKUP */}
        <div className="hidden md:flex flex-col items-center">
          <div className="flex items-center justify-center gap-8">
            {/* Full uncropped HamroPay logo */}
            <div className="w-44 h-44 lg:w-48 lg:h-48 flex items-center justify-center shrink-0">
              <img
                src={LOGO_SRC}
                alt="Hamro Pay"
                className="w-full h-full object-contain mix-blend-screen drop-shadow-[0_0_26px_rgba(255,28,58,0.45)]"
              />
            </div>

            {/* Thin glowing vertical divider */}
            <div className="w-[1.5px] h-32 bg-gradient-to-b from-transparent via-[#ff2442] to-transparent shadow-[0_0_12px_rgba(255,36,66,0.75)] shrink-0" />

            {/* Brand Title + Tagline */}
            <div className="flex flex-col items-start text-left">
              <h1 className="font-display text-5xl lg:text-[54px] font-extrabold tracking-tight leading-none text-white">
                Hamro <span className="text-[#ff1633]">Pay</span>
              </h1>
              <p className="mt-3 text-sm font-medium tracking-[0.14em] text-[#e8d5d9]/90 flex items-center gap-3 whitespace-nowrap">
                <span>Fast</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#ff1e3b] shadow-[0_0_6px_#ff1e3b] shrink-0" />
                <span>Secure</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#ff1e3b] shadow-[0_0_6px_#ff1e3b] shrink-0" />
                <span>Reliable</span>
              </p>
            </div>
          </div>

          {/* Subtitle with subtle side lines */}
          <div className="mt-6 flex items-center justify-center gap-4 w-full max-w-md">
            <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-white/25" />
            <span className="text-sm italic font-medium text-[#e9d8dc]/90 tracking-wide whitespace-nowrap">
              Your Trusted Payment Gateway
            </span>
            <span className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-white/25" />
          </div>
        </div>

        {/* PROGRESS BAR */}
        <div className="mt-6 md:mt-7 w-full max-w-[240px] md:max-w-[430px] flex flex-col items-center">
          <div className="w-full h-2.5 rounded-full bg-white/[0.06] border border-white/15 p-[1.5px] overflow-hidden shadow-inner">
            <div
              className="hp-splash-fill h-full rounded-full bg-gradient-to-r from-[#ff2a46] via-[#ff102e] to-[#ff4761] transition-[width] duration-75 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>

          <span className="mt-3 text-xs font-medium text-[#e9d8dc]/85 tracking-wide md:hidden">
            Launching...
          </span>
          <span className="mt-3 text-xs font-medium text-[#e9d8dc]/85 tracking-wide hidden md:inline">
            Starting...
          </span>
        </div>

        {/* DESKTOP TRUST BADGES */}
        <div className="hidden md:flex items-center justify-center gap-12 mt-8">
          <div className="flex flex-col items-center gap-2">
            <div className="w-11 h-11 rounded-xl bg-white/[0.06] border border-white/15 flex items-center justify-center text-white shadow-[0_6px_20px_rgba(0,0,0,0.45)]">
              <FontAwesomeIcon icon={faShieldHalved} className="text-[18px]" />
            </div>
            <span className="text-[11px] font-medium text-[#e2cfd3]/90">100% Secure</span>
          </div>

          <div className="flex flex-col items-center gap-2">
            <div className="w-11 h-11 rounded-xl bg-white/[0.06] border border-white/15 flex items-center justify-center text-white shadow-[0_6px_20px_rgba(0,0,0,0.45)]">
              <FontAwesomeIcon icon={faBolt} className="text-[18px]" />
            </div>
            <span className="text-[11px] font-medium text-[#e2cfd3]/90">Instant Payments</span>
          </div>

          <div className="flex flex-col items-center gap-2">
            <div className="w-11 h-11 rounded-xl bg-white/[0.06] border border-white/15 flex items-center justify-center text-white shadow-[0_6px_20px_rgba(0,0,0,0.45)]">
              <FontAwesomeIcon icon={faHandshake} className="text-[18px]" />
            </div>
            <span className="text-[11px] font-medium text-[#e2cfd3]/90">Trusted Platform</span>
          </div>
        </div>
      </div>

      {/* MOBILE BOTTOM ATTRIBUTION */}
      <div className="md:hidden absolute bottom-5 inset-x-0 z-10 flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#e9d8dc]/80">
        <span>Powered by Hamro Pay</span>
        <span className="text-[#ff1e3b]">♥</span>
      </div>
    </div>
  );
}
