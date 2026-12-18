import React, { useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faHouse,
  faMobileScreen,
  faBolt,
  faLayerGroup,
  faPalette,
  faCalculator,
  faCircleQuestion,
  faRocket,
  IconDefinition,
} from '@fortawesome/free-solid-svg-icons';

interface DockItem {
  id: string;
  label: string;
  targetId?: string;
  icon: IconDefinition;
  hideOnMobile?: boolean;
  isPrimaryAction?: boolean;
}

const DOCK_ITEMS: DockItem[] = [
  { id: 'home', label: 'Home', targetId: 'home', icon: faHouse },
  { id: 'apps', label: 'UPI Apps', targetId: 'apps', icon: faMobileScreen, hideOnMobile: true },
  { id: 'features', label: 'Features', targetId: 'features', icon: faBolt },
  { id: 'templates', label: 'Themes', targetId: 'templates-showcase', icon: faLayerGroup },
  { id: 'studio', label: 'Studio', targetId: 'dashboard', icon: faPalette },
  { id: 'calculator', label: 'Savings', targetId: 'calculator', icon: faCalculator, hideOnMobile: true },
  { id: 'faq', label: 'FAQ', targetId: 'faq', icon: faCircleQuestion },
  { id: 'signup', label: 'Start Free', icon: faRocket, isPrimaryAction: true },
];

interface FluidBellDockProps {
  onOpenAuth: (mode?: 'login' | 'signup') => void;
}

export default function FluidBellDock({ onOpenAuth }: FluidBellDockProps) {
  const dockRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const pointerXRef = useRef<number | null>(null);
  const currentWeightsRef = useRef<number[]>(DOCK_ITEMS.map(() => 0));
  const velocityWeightsRef = useRef<number[]>(DOCK_ITEMS.map(() => 0));
  const rafRef = useRef<number>(0);

  const [activeId, setActiveId] = useState<string>('home');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Track active section smoothly while scrolling
  useEffect(() => {
    const sections = DOCK_ITEMS.filter((it) => it.targetId).map((it) => ({
      id: it.id,
      targetId: it.targetId as string,
    }));

    let ticking = false;
    const updateActive = () => {
      ticking = false;
      const anchor = window.innerHeight * 0.42;
      let chosen = 'home';

      for (const sec of sections) {
        const el = document.getElementById(sec.targetId);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= anchor) {
          chosen = sec.id;
        }
      }
      setActiveId(chosen);
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateActive);
      }
    };

    updateActive();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const wakeSpring = () => {
    if (reducedMotion || rafRef.current) return;

    const tick = () => {
      let moving = false;
      const pointerX = pointerXRef.current;

      DOCK_ITEMS.forEach((_, idx) => {
        const btn = itemRefs.current[idx];
        let targetWeight = 0;

        if (pointerX !== null && btn && btn.offsetParent !== null) {
          const rect = btn.getBoundingClientRect();
          const centerX = rect.left + rect.width / 2;
          const dist = Math.abs(pointerX - centerX);
          const sigma = 68;
          targetWeight = Math.exp(-(dist * dist) / (2 * sigma * sigma));
        }

        const cur = currentWeightsRef.current[idx];
        let vel = velocityWeightsRef.current[idx];
        const force = (targetWeight - cur) * 0.24;
        vel = (vel + force) * 0.68;
        const next = cur + vel;

        if (Math.abs(targetWeight - next) > 0.002 || Math.abs(vel) > 0.002) {
          moving = true;
        }

        const settled = !moving && Math.abs(targetWeight - next) <= 0.002 ? targetWeight : next;
        currentWeightsRef.current[idx] = settled;
        velocityWeightsRef.current[idx] = moving ? vel : 0;

        if (btn) {
          const scale = 1 + settled * 0.34;
          const lift = settled * 11;
          btn.style.transform = `translateY(${-lift.toFixed(2)}px) scale(${scale.toFixed(3)})`;
        }
      });

      if (moving) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = 0;
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch' || reducedMotion) return;
    pointerXRef.current = e.clientX;
    wakeSpring();
  };

  const handlePointerLeave = () => {
    pointerXRef.current = null;
    setHoveredIdx(null);
    wakeSpring();
  };

  const handleAction = (item: DockItem) => {
    if (item.isPrimaryAction) {
      onOpenAuth('signup');
      return;
    }
    if (item.targetId) {
      const target = document.getElementById(item.targetId);
      if (target) {
        target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      }
    }
  };

  return (
    <nav
      ref={dockRef}
      aria-label="Quick section dock"
      className="hp-dock-wrap"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <style>{`
        .hp-dock-wrap {
          position: fixed;
          left: 50%;
          bottom: 16px;
          transform: translateX(-50%);
          z-index: 58;
          display: flex;
          align-items: flex-end;
          gap: 6px;
          padding: 7px 11px;
          border-radius: 22px;
          background: rgba(14, 3, 7, 0.88);
          border: 1px solid rgba(255, 45, 85, 0.28);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          box-shadow:
            0 18px 44px -14px rgba(0, 0, 0, 0.92),
            0 0 28px -12px rgba(255, 30, 75, 0.45),
            inset 0 1px 0 rgba(255, 255, 255, 0.08);
          user-select: none;
        }
        .hp-dock-divider {
          width: 1px;
          height: 24px;
          align-self: center;
          margin: 0 3px;
          background: rgba(255, 45, 85, 0.26);
          flex-shrink: 0;
        }
        .hp-dock-slot {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        .hp-dock-tip {
          position: absolute;
          bottom: calc(100% + 14px);
          left: 50%;
          transform: translate(-50%, 4px);
          padding: 4px 9px;
          border-radius: 8px;
          font-size: 0.7rem;
          font-weight: 700;
          letter-spacing: 0.01em;
          white-space: nowrap;
          color: #fff2f4;
          background: rgba(24, 6, 11, 0.96);
          border: 1px solid rgba(255, 45, 85, 0.34);
          box-shadow: 0 8px 20px -8px rgba(0, 0, 0, 0.9);
          pointer-events: none;
          opacity: 0;
          transition: opacity 0.16s ease, transform 0.16s ease;
        }
        .hp-dock-tip.show {
          opacity: 1;
          transform: translate(-50%, 0);
        }
        .hp-dock-btn {
          width: 40px;
          height: 40px;
          border-radius: 13px;
          border: 1px solid rgba(255, 255, 255, 0.08);
          background: rgba(255, 255, 255, 0.05);
          color: #e8cfd5;
          display: grid;
          place-items: center;
          font-size: 0.94rem;
          cursor: pointer;
          transform-origin: bottom center;
          transition: background 0.2s, border-color 0.2s, color 0.2s;
          will-change: transform;
          padding: 0;
        }
        .hp-dock-btn:hover,
        .hp-dock-btn:focus-visible {
          background: rgba(255, 30, 75, 0.16);
          border-color: rgba(255, 77, 109, 0.45);
          color: #ffffff;
          outline: none;
        }
        .hp-dock-btn.is-active {
          color: #ffffff;
          border-color: rgba(255, 77, 109, 0.45);
          background: rgba(255, 30, 75, 0.18);
        }
        .hp-dock-btn.is-primary {
          background: linear-gradient(135deg, #ff1e4b 0%, #c8002c 100%);
          border-color: rgba(255, 110, 138, 0.5);
          color: #ffffff;
          box-shadow: 0 6px 16px -4px rgba(255, 30, 75, 0.7);
        }
        .hp-dock-dot {
          position: absolute;
          bottom: -4px;
          left: 50%;
          transform: translateX(-50%);
          width: 4px;
          height: 4px;
          border-radius: 99px;
          background: #ff4d6d;
          box-shadow: 0 0 8px #ff1e4b;
          pointer-events: none;
        }
        @media (max-width: 640px) {
          .hp-dock-wrap {
            bottom: 12px;
            gap: 5px;
            padding: 6px 8px;
            border-radius: 18px;
          }
          .hp-dock-hide-sm {
            display: none;
          }
          .hp-dock-btn {
            width: 36px;
            height: 36px;
            border-radius: 11px;
            font-size: 0.86rem;
          }
          .hp-dock-tip {
            display: none;
          }
        }
      `}</style>

      {DOCK_ITEMS.map((item, idx) => {
        const isActive = !item.isPrimaryAction && activeId === item.id;
        return (
          <React.Fragment key={item.id}>
            {item.isPrimaryAction && <span className="hp-dock-divider" aria-hidden="true" />}
            <div className={`hp-dock-slot ${item.hideOnMobile ? 'hp-dock-hide-sm' : ''}`}>
              <span className={`hp-dock-tip ${hoveredIdx === idx ? 'show' : ''}`}>
                {item.label}
              </span>
              <button
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                type="button"
                aria-label={item.label}
                className={`hp-dock-btn ${isActive ? 'is-active' : ''} ${
                  item.isPrimaryAction ? 'is-primary' : ''
                }`}
                onMouseEnter={() => setHoveredIdx(idx)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx(null)}
                onClick={() => handleAction(item)}
              >
                <FontAwesomeIcon icon={item.icon} />
              </button>
              {isActive && <span className="hp-dock-dot" aria-hidden="true" />}
            </div>
          </React.Fragment>
        );
      })}
    </nav>
  );
}
