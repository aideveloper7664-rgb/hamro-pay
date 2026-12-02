import { useEffect, useState } from 'react';

const LOGO_SRC = '/assets/aistudio/HamroPay_logo_4K_704df172.png';
const TOTAL_DURATION_MS = 5000;
const FADE_START_MS = 4600;

export default function SplashScreen() {
  const shouldSkip =
    typeof window !== 'undefined' &&
    (window.location.pathname.startsWith('/pay/') ||
      window.location.pathname.startsWith('/auth/callback'));

  const [visible, setVisible] = useState<boolean>(() => !shouldSkip);
  const [fading, setFading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);

  useEffect(() => {
    if (shouldSkip) return;

    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / FADE_START_MS);
      // Smooth ease-out curve for crisp native-app feel
      const eased = 1 - Math.pow(1 - ratio, 2.2);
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
    }, TOTAL_DURATION_MS);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [shouldSkip]);

  if (!visible) return null;

  return (
    <div
      aria-label="Loading HamroPay"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden bg-[#040001] select-none transition-all duration-400 ease-out ${
        fading ? 'opacity-0 scale-[1.02] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 44%, rgba(255, 24, 58, 0.16) 0%, rgba(16, 2, 5, 0.96) 46%, #030001 100%)',
      }}
    >
      <style>{`
        @keyframes hpSplashLogoIn {
          0% {
            opacity: 0;
            transform: translateY(10px) scale(0.92);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes hpSplashHalo {
          0%, 100% {
            opacity: 0.32;
            transform: scale(0.96);
          }
          50% {
            opacity: 0.52;
            transform: scale(1.04);
          }
        }
        @keyframes hpSplashOrbit {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }
        @keyframes hpSplashShimmer {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(220%);
          }
        }
        .hp-splash-logo-in {
          animation: hpSplashLogoIn 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .hp-splash-halo {
          animation: hpSplashHalo 3.2s ease-in-out infinite;
        }
        .hp-splash-orbit {
          animation: hpSplashOrbit 7s linear infinite;
        }
        .hp-splash-shimmer {
          animation: hpSplashShimmer 1.8s ease-in-out infinite;
        }
      `}</style>

      {/* Subtle architectural grid backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,77,109,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,77,109,0.5) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'radial-gradient(circle at center, black 25%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(circle at center, black 25%, transparent 72%)',
        }}
      />

      <div className="relative flex flex-col items-center justify-center px-6 w-full max-w-sm">
        {/* Soft ambient crimson halo + thin orbital ring */}
        <div className="relative flex items-center justify-center">
          <div
            className="hp-splash-halo pointer-events-none absolute -inset-6 rounded-full blur-3xl"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 30, 75, 0.5) 0%, rgba(255, 30, 75, 0) 70%)',
            }}
          />

          {/* Subtle precision ring around full logo frame */}
          <div className="relative p-3 sm:p-4 rounded-[30px] bg-black/80 border border-[rgba(255,45,85,0.22)] shadow-[0_24px_64px_rgba(0,0,0,0.85),0_0_40px_rgba(255,30,75,0.14)] backdrop-blur-xl hp-splash-logo-in">
            <div className="pointer-events-none absolute -inset-[1px] rounded-[30px] overflow-hidden opacity-60">
              <div
                className="hp-splash-orbit absolute -inset-1/2"
                style={{
                  background:
                    'conic-gradient(from 0deg, transparent 0deg, rgba(255, 45, 85, 0.6) 45deg, transparent 110deg, transparent 360deg)',
                }}
              />
              <div className="absolute inset-[1.5px] rounded-[29px] bg-[#040001]" />
            </div>

            <img
              src={LOGO_SRC}
              alt="HamroPay"
              className="relative z-10 w-52 h-52 sm:w-64 sm:h-64 object-contain rounded-2xl"
            />
          </div>
        </div>

        {/* Clean minimal 5-second loading bar */}
        <div className="mt-9 w-full max-w-[240px] space-y-2.5 hp-splash-logo-in">
          <div className="flex items-center justify-between text-[11px] font-semibold tracking-wide text-[#b89fa5]">
            <span className="text-[#fff2f4]/90">Loading</span>
            <span className="font-mono tabular-nums text-[#ff8ca3]">{progress}%</span>
          </div>

          <div className="relative h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden border border-white/[0.06]">
            <div
              className="relative h-full rounded-full bg-gradient-to-r from-[#d8002f] via-[#ff1e4b] to-[#ff5e7e] transition-[width] duration-75 ease-linear overflow-hidden shadow-[0_0_12px_rgba(255,30,75,0.65)]"
              style={{ width: `${progress}%` }}
            >
              <div
                className="hp-splash-shimmer absolute inset-y-0 w-1/2"
                style={{
                  background:
                    'linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
