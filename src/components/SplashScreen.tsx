import { useEffect, useState } from 'react';

const LOGO_SRC = '/assets/aistudio/HamroPay_logo_4K_704df172.png';

export default function SplashScreen() {
  const shouldSkip =
    typeof window !== 'undefined' &&
    (window.location.pathname.startsWith('/pay/') ||
      window.location.pathname.startsWith('/auth/callback'));

  const [visible, setVisible] = useState<boolean>(() => !shouldSkip);
  const [fading, setFading] = useState<boolean>(false);

  useEffect(() => {
    if (shouldSkip) return;

    const fadeTimer = window.setTimeout(() => {
      setFading(true);
    }, 2700);

    const hideTimer = window.setTimeout(() => {
      setVisible(false);
    }, 3000);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [shouldSkip]);

  if (!visible) return null;

  return (
    <div
      aria-label="Loading HamroPay"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#030001] select-none transition-opacity duration-300 ease-out ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 46%, rgba(255, 24, 58, 0.16) 0%, rgba(16, 2, 5, 0.96) 48%, #020000 100%)',
      }}
    >
      <style>{`
        @keyframes hpSplashEnter {
          0% { opacity: 0; transform: scale(0.9); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes hpSplashBar {
          0% { transform: scaleX(0); }
          100% { transform: scaleX(1); }
        }
        .hp-splash-logo {
          animation: hpSplashEnter 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .hp-splash-bar {
          transform-origin: left center;
          animation: hpSplashBar 2.7s cubic-bezier(0.25, 0.8, 0.25, 1) forwards;
        }
      `}</style>

      <div className="relative flex flex-col items-center justify-center px-6">
        <div
          className="absolute inset-0 rounded-full blur-3xl opacity-35 pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(255,30,75,0.55), transparent 70%)' }}
        />
        <img
          src={LOGO_SRC}
          alt="HamroPay"
          className="hp-splash-logo relative w-56 h-56 sm:w-72 sm:h-72 md:w-80 md:h-80 object-contain drop-shadow-[0_0_36px_rgba(255,30,75,0.35)]"
        />

        <div className="mt-6 w-40 sm:w-48 h-1 rounded-full bg-white/10 overflow-hidden">
          <div className="hp-splash-bar h-full w-full rounded-full bg-gradient-to-r from-[#ff1e4b] via-[#ff4d6d] to-[#ff1e4b]" />
        </div>
      </div>
    </div>
  );
}
