import React, { useEffect, useId, useRef, useState } from 'react';

interface CurvedPathScrollProps {
  phrase?: string;
}

export default function CurvedPathScroll({
  phrase = 'INSTANT UPI · ZERO PAPERWORK · DIRECT SETTLEMENT · BUILT FOR CREATORS',
}: CurvedPathScrollProps) {
  const rawId = useId();
  const safeId = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const pathId = `hp-curve-path-${safeId}`;
  const gradId = `hp-curve-grad-${safeId}`;

  const sectionRef = useRef<HTMLElement>(null);
  const textPathRef = useRef<SVGTextPathElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      if (textPathRef.current) {
        textPathRef.current.setAttribute('startOffset', '50%');
      }
      return;
    }

    let target = 0;
    let current = 0;
    let velocity = 0;
    let rafId = 0;
    let active = false;

    const computeScrollTarget = () => {
      const el = sectionRef.current;
      if (!el) return 0;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const raw = -rect.top / scrollable;
      return Math.min(1, Math.max(0, raw));
    };

    const applyProgress = (p: number) => {
      // Sweep cleanly from right edge (92%) across the arch to left (-96%)
      const offsetPct = 92 - p * 188;
      if (textPathRef.current) {
        textPathRef.current.setAttribute('startOffset', `${offsetPct.toFixed(2)}%`);
      }
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      }
    };

    const tick = () => {
      const force = (target - current) * 0.14;
      velocity = (velocity + force) * 0.72;
      current += velocity;

      if (Math.abs(target - current) < 0.0005 && Math.abs(velocity) < 0.0005) {
        current = target;
        velocity = 0;
        applyProgress(current);
        active = false;
        rafId = 0;
        return;
      }

      applyProgress(current);
      rafId = window.requestAnimationFrame(tick);
    };

    const wake = () => {
      target = computeScrollTarget();
      if (!active) {
        active = true;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    current = computeScrollTarget();
    target = current;
    applyProgress(current);

    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);

    return () => {
      window.removeEventListener('scroll', wake);
      window.removeEventListener('resize', wake);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return (
    <section
      ref={sectionRef}
      aria-label="HamroPay scrolling highlight"
      className={`hp-path-section ${reducedMotion ? 'is-reduced' : ''}`}
    >
      <style>{`
        .hp-path-section {
          position: relative;
          width: 100%;
          height: clamp(165vh, 195vh, 215vh);
          background:
            radial-gradient(68% 45% at 50% 50%, rgba(255, 30, 75, 0.12) 0%, rgba(16, 3, 7, 0) 74%),
            #070102;
          border-top: 1px solid rgba(255, 45, 85, 0.12);
        }
        .hp-path-section.is-reduced {
          height: auto;
          padding: 72px 0;
        }
        .hp-path-sticky {
          position: sticky;
          top: 0;
          height: 100vh;
          height: 100dvh;
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          padding: 0 12px;
        }
        .hp-path-section.is-reduced .hp-path-sticky {
          position: relative;
          height: auto;
        }
        .hp-path-eyebrow {
          font-size: 0.76rem;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: #ff6b88;
          margin-bottom: 18px;
          text-align: center;
        }
        .hp-path-svg {
          width: min(1480px, 114vw);
          height: auto;
          overflow: visible;
          display: block;
          user-select: none;
        }
        .hp-path-text {
          font-family: 'Inter', system-ui, -apple-system, sans-serif;
          font-weight: 900;
          font-size: clamp(78px, 11vw, 134px);
          letter-spacing: -0.04em;
          text-transform: uppercase;
          fill: url(#${gradId});
        }
        .hp-path-section.is-reduced .hp-path-text {
          font-size: 46px;
        }
        .hp-path-progress-wrap {
          width: min(220px, 52vw);
          height: 3px;
          border-radius: 99px;
          background: rgba(255, 45, 85, 0.16);
          overflow: hidden;
          margin-top: 28px;
        }
        .hp-path-progress-bar {
          width: 100%;
          height: 100%;
          transform-origin: left center;
          transform: scaleX(0);
          background: linear-gradient(90deg, #ff1e4b, #ff4d6d, #ffb834);
          border-radius: 99px;
        }
        @media (max-width: 760px) {
          .hp-path-section {
            height: clamp(135vh, 150vh, 165vh);
          }
          .hp-path-svg {
            width: 132vw;
          }
        }
      `}</style>

      <div className="hp-path-sticky">
        <span className="hp-path-eyebrow">Built for instant checkout speed</span>

        <svg
          className="hp-path-svg"
          viewBox="0 0 1440 360"
          role="img"
          aria-label={phrase}
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#fff2f4" />
              <stop offset="48%" stopColor="#ffccd6" />
              <stop offset="100%" stopColor="#ff4d6d" />
            </linearGradient>
            <path id={pathId} d="M -260 250 Q 720 40 1700 250" fill="none" />
          </defs>

          <use
            href={`#${pathId}`}
            stroke="rgba(255, 45, 85, 0.22)"
            strokeWidth="1.5"
            strokeDasharray="6 9"
          />

          <text className="hp-path-text" textAnchor={reducedMotion ? 'middle' : 'start'}>
            <textPath
              ref={textPathRef}
              href={`#${pathId}`}
              startOffset={reducedMotion ? '50%' : '92%'}
            >
              {reducedMotion ? 'INSTANT UPI · ZERO PAPERWORK' : phrase}
            </textPath>
          </text>
        </svg>

        {!reducedMotion && (
          <div className="hp-path-progress-wrap" aria-hidden="true">
            <div ref={progressBarRef} className="hp-path-progress-bar" />
          </div>
        )}
      </div>
    </section>
  );
}
