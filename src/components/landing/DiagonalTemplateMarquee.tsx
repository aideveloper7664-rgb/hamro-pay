import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPalette, faArrowRight } from '@fortawesome/free-solid-svg-icons';

export type MarqueeStudioTab = 'crimson' | 'obsidian' | 'store' | 'api';

interface TemplateCardSpec {
  id: string;
  name: string;
  scope: 'Payment Link' | 'API Order' | 'Storefront';
  merchant: string;
  initials: string;
  amount: string;
  bg: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  border: string;
  buttonText: string;
  studioTab: MarqueeStudioTab;
}

const TEMPLATE_CARDS: TemplateCardSpec[] = [
  {
    id: 'crimson-signature',
    name: 'Crimson Signature',
    scope: 'Payment Link',
    merchant: 'Arjun Studio',
    initials: 'AS',
    amount: '₹1,499',
    bg: 'linear-gradient(155deg, #24060e 0%, #0d0205 100%)',
    surface: 'rgba(255, 255, 255, 0.05)',
    text: '#fff2f4',
    muted: '#c2a7ad',
    accent: '#ff1e4b',
    border: 'rgba(255, 45, 85, 0.34)',
    buttonText: '#ffffff',
    studioTab: 'crimson',
  },
  {
    id: 'obsidian-gold',
    name: 'Obsidian Gold',
    scope: 'API Order',
    merchant: 'Vault Luxe',
    initials: 'VL',
    amount: '₹2,450',
    bg: 'linear-gradient(155deg, #16161d 0%, #09090d 100%)',
    surface: 'rgba(255, 255, 255, 0.04)',
    text: '#fafaf9',
    muted: '#a1a1aa',
    accent: '#eab308',
    border: 'rgba(234, 179, 8, 0.32)',
    buttonText: '#09090d',
    studioTab: 'obsidian',
  },
  {
    id: 'arctic-white',
    name: 'Arctic White',
    scope: 'Payment Link',
    merchant: 'Nordic Labs',
    initials: 'NL',
    amount: '₹499',
    bg: '#f8fafc',
    surface: '#eef2f6',
    text: '#0f172a',
    muted: '#64748b',
    accent: '#0284c7',
    border: 'rgba(15, 23, 42, 0.14)',
    buttonText: '#ffffff',
    studioTab: 'crimson',
  },
  {
    id: 'aurora-glass',
    name: 'Aurora Glass',
    scope: 'Payment Link',
    merchant: 'Skyline SaaS',
    initials: 'SK',
    amount: '₹999',
    bg: 'linear-gradient(145deg, #0d1b2a 0%, #0b2536 52%, #07131f 100%)',
    surface: 'rgba(56, 189, 248, 0.09)',
    text: '#f0f9ff',
    muted: '#93c5fd',
    accent: '#38bdf8',
    border: 'rgba(56, 189, 248, 0.3)',
    buttonText: '#082f49',
    studioTab: 'obsidian',
  },
  {
    id: 'cyber-neon',
    name: 'Cyber Neon',
    scope: 'API Order',
    merchant: 'DevCraft',
    initials: 'DC',
    amount: '₹799',
    bg: '#060c09',
    surface: 'rgba(43, 242, 154, 0.08)',
    text: '#ecfdf5',
    muted: '#6ee7b7',
    accent: '#2bf29a',
    border: 'rgba(43, 242, 154, 0.32)',
    buttonText: '#022c22',
    studioTab: 'api',
  },
  {
    id: 'neo-brutal',
    name: 'Neo Brutal',
    scope: 'Storefront',
    merchant: 'Zest Club',
    initials: 'ZC',
    amount: '₹349',
    bg: '#fffbeb',
    surface: '#fef3c7',
    text: '#111827',
    muted: '#4b5563',
    accent: '#f97316',
    border: '#111827',
    buttonText: '#ffffff',
    studioTab: 'store',
  },
  {
    id: 'sunset-pop',
    name: 'Sunset Pop',
    scope: 'Storefront',
    merchant: 'Creator Drop',
    initials: 'CD',
    amount: '₹599',
    bg: 'linear-gradient(155deg, #290b19 0%, #16050d 100%)',
    surface: 'rgba(251, 113, 133, 0.1)',
    text: '#fff1f2',
    muted: '#fda4af',
    accent: '#fb7185',
    border: 'rgba(251, 113, 133, 0.34)',
    buttonText: '#16050d',
    studioTab: 'store',
  },
  {
    id: 'mint-fresh',
    name: 'Mint Fresh',
    scope: 'Payment Link',
    merchant: 'FreshCart',
    initials: 'FC',
    amount: '₹249',
    bg: '#ecfdf5',
    surface: '#d1fae5',
    text: '#064e3b',
    muted: '#047857',
    accent: '#10b981',
    border: 'rgba(16, 185, 129, 0.3)',
    buttonText: '#ffffff',
    studioTab: 'store',
  },
  {
    id: 'midnight-violet',
    name: 'Midnight Violet',
    scope: 'API Order',
    merchant: 'AudioKit',
    initials: 'AK',
    amount: '₹1,299',
    bg: 'linear-gradient(155deg, #1b1035 0%, #0d071c 100%)',
    surface: 'rgba(167, 139, 250, 0.1)',
    text: '#f5f3ff',
    muted: '#c4b5fd',
    accent: '#a78bfa',
    border: 'rgba(167, 139, 250, 0.32)',
    buttonText: '#1e1b4b',
    studioTab: 'api',
  },
  {
    id: 'forest-moss',
    name: 'Forest Moss',
    scope: 'Payment Link',
    merchant: 'GreenStack',
    initials: 'GS',
    amount: '₹899',
    bg: '#09140d',
    surface: 'rgba(74, 222, 128, 0.08)',
    text: '#f0fdf4',
    muted: '#86efac',
    accent: '#4ade80',
    border: 'rgba(74, 222, 128, 0.28)',
    buttonText: '#052e16',
    studioTab: 'obsidian',
  },
  {
    id: 'rose-quartz',
    name: 'Rose Quartz',
    scope: 'Storefront',
    merchant: 'Atelier Co',
    initials: 'AC',
    amount: '₹1,999',
    bg: '#fff1f2',
    surface: '#ffe4e6',
    text: '#4c0519',
    muted: '#9f1239',
    accent: '#e11d48',
    border: 'rgba(225, 29, 72, 0.24)',
    buttonText: '#ffffff',
    studioTab: 'store',
  },
  {
    id: 'split-ocean',
    name: 'Split Ocean',
    scope: 'API Order',
    merchant: 'FlowAPI',
    initials: 'FA',
    amount: '₹1,499',
    bg: 'linear-gradient(155deg, #0a192f 0%, #071120 100%)',
    surface: 'rgba(96, 165, 250, 0.1)',
    text: '#eff6ff',
    muted: '#93c5fd',
    accent: '#60a5fa',
    border: 'rgba(96, 165, 250, 0.3)',
    buttonText: '#0f172a',
    studioTab: 'api',
  },
];

const ROWS: Array<{ cards: TemplateCardSpec[]; direction: 'left' | 'right'; duration: string }> = [
  { cards: TEMPLATE_CARDS.slice(0, 6), direction: 'left', duration: '42s' },
  { cards: [...TEMPLATE_CARDS.slice(6, 12)], direction: 'right', duration: '48s' },
  {
    cards: [
      TEMPLATE_CARDS[2],
      TEMPLATE_CARDS[8],
      TEMPLATE_CARDS[0],
      TEMPLATE_CARDS[10],
      TEMPLATE_CARDS[4],
      TEMPLATE_CARDS[1],
    ],
    direction: 'left',
    duration: '45s',
  },
];

function MiniQrMatrix({ color }: { color: string }) {
  return (
    <svg
      width="38"
      height="38"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <rect x="2" y="2" width="7" height="7" rx="1.4" stroke={color} strokeWidth="2" />
      <rect x="4.5" y="4.5" width="2" height="2" fill={color} />
      <rect x="15" y="2" width="7" height="7" rx="1.4" stroke={color} strokeWidth="2" />
      <rect x="17.5" y="4.5" width="2" height="2" fill={color} />
      <rect x="2" y="15" width="7" height="7" rx="1.4" stroke={color} strokeWidth="2" />
      <rect x="4.5" y="17.5" width="2" height="2" fill={color} />
      <rect x="11" y="4" width="2" height="2" fill={color} />
      <rect x="11" y="9" width="2" height="2" fill={color} />
      <rect x="11" y="14" width="2" height="2" fill={color} />
      <rect x="15" y="12" width="2.5" height="2.5" fill={color} />
      <rect x="19" y="12" width="2.5" height="2.5" fill={color} />
      <rect x="15" y="16" width="2.5" height="2.5" fill={color} />
      <rect x="19" y="19" width="3" height="3" fill={color} />
    </svg>
  );
}

interface DiagonalTemplateMarqueeProps {
  onSelectTemplate?: (tab: MarqueeStudioTab) => void;
}

export default function DiagonalTemplateMarquee({
  onSelectTemplate,
}: DiagonalTemplateMarqueeProps) {
  const handleCardClick = (tab: MarqueeStudioTab) => {
    if (onSelectTemplate) {
      onSelectTemplate(tab);
    }
    const target = document.getElementById('dashboard');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="templates-showcase"
      className="hp-s hp-dm-section"
      aria-label="Checkout templates showcase"
    >
      <style>{`
        .hp-dm-section {
          overflow: hidden;
          background:
            radial-gradient(60% 50% at 50% 20%, rgba(255, 30, 75, 0.08), transparent 72%),
            #070102;
          border-bottom: 1px solid rgba(255, 45, 85, 0.12);
        }
        .hp-dm-viewport {
          position: relative;
          width: 100%;
          margin-top: 44px;
          padding: 34px 0;
          overflow: hidden;
        }
        .hp-dm-viewport::before,
        .hp-dm-viewport::after {
          content: "";
          position: absolute;
          top: 0;
          bottom: 0;
          width: clamp(32px, 10vw, 150px);
          z-index: 4;
          pointer-events: none;
        }
        .hp-dm-viewport::before {
          left: 0;
          background: linear-gradient(90deg, #070102 10%, rgba(7, 1, 2, 0));
        }
        .hp-dm-viewport::after {
          right: 0;
          background: linear-gradient(270deg, #070102 10%, rgba(7, 1, 2, 0));
        }
        .hp-dm-stage {
          display: flex;
          flex-direction: column;
          gap: 18px;
          transform: rotate(-5deg) scale(1.04);
          transform-origin: center center;
        }
        .hp-dm-row {
          overflow: hidden;
          width: 100%;
        }
        .hp-dm-track {
          display: flex;
          gap: 16px;
          width: max-content;
          will-change: transform;
        }
        .hp-dm-track.is-left {
          animation: hpDmLeft var(--dur, 44s) linear infinite;
        }
        .hp-dm-track.is-right {
          animation: hpDmRight var(--dur, 46s) linear infinite;
        }
        .hp-dm-row:hover .hp-dm-track,
        .hp-dm-row:focus-within .hp-dm-track {
          animation-play-state: paused;
        }
        @keyframes hpDmLeft {
          from { transform: translate3d(0, 0, 0); }
          to { transform: translate3d(-50%, 0, 0); }
        }
        @keyframes hpDmRight {
          from { transform: translate3d(-50%, 0, 0); }
          to { transform: translate3d(0, 0, 0); }
        }
        .hp-dm-card {
          width: 248px;
          flex: none;
          border-radius: 18px;
          padding: 15px;
          border: 1px solid;
          text-align: left;
          cursor: pointer;
          position: relative;
          display: flex;
          flex-direction: column;
          gap: 12px;
          box-shadow: 0 20px 40px -22px rgba(0, 0, 0, 0.9);
          transition: transform 0.28s cubic-bezier(.16, 1, .3, 1), box-shadow 0.28s;
        }
        .hp-dm-card:hover {
          transform: translateY(-4px) scale(1.02);
          box-shadow: 0 26px 48px -18px rgba(255, 30, 75, 0.35);
          z-index: 2;
        }
        .hp-dm-card:focus-visible {
          outline: 2px solid #ff4d6d;
          outline-offset: 2px;
        }
        .hp-dm-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .hp-dm-brand {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
        }
        .hp-dm-avatar {
          width: 26px;
          height: 26px;
          border-radius: 8px;
          display: grid;
          place-items: center;
          font-size: 0.68rem;
          font-weight: 800;
          flex-shrink: 0;
        }
        .hp-dm-merchant {
          font-size: 0.78rem;
          font-weight: 700;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .hp-dm-scope {
          font-size: 0.65rem;
          font-weight: 700;
          opacity: 0.85;
          white-space: nowrap;
        }
        .hp-dm-mid {
          border-radius: 12px;
          padding: 10px 12px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
        }
        .hp-dm-amt {
          font-size: 1.25rem;
          font-weight: 800;
          line-height: 1.1;
          letter-spacing: -0.02em;
          font-variant-numeric: tabular-nums;
        }
        .hp-dm-foot {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .hp-dm-name {
          font-size: 0.76rem;
          font-weight: 700;
        }
        .hp-dm-cta {
          font-size: 0.68rem;
          font-weight: 800;
          padding: 5px 10px;
          border-radius: 99px;
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }
        @media (max-width: 760px) {
          .hp-dm-stage {
            transform: rotate(-3deg) scale(1.02);
            gap: 14px;
          }
          .hp-dm-card {
            width: 214px;
            padding: 13px;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .hp-dm-stage {
            transform: none;
          }
          .hp-dm-row {
            overflow-x: auto;
            scrollbar-width: none;
          }
          .hp-dm-track.is-left,
          .hp-dm-track.is-right {
            animation: none;
          }
        }
      `}</style>

      <div className="hp-w">
        <span className="hp-kicker hp-r">
          <FontAwesomeIcon icon={faPalette} />
          <span>Checkout themes</span>
        </span>
        <h2 className="hp-r">
          20+ templates, ready in <span className="hp-se">one click</span>
        </h2>
        <p className="hp-sub hp-r">
          Every payment link and API checkout adapts to your brand palette. Hover any card to
          inspect, or tap to jump straight into the live studio.
        </p>
      </div>

      <div className="hp-dm-viewport">
        <div className="hp-dm-stage">
          {ROWS.map((row, rowIndex) => (
            <div key={rowIndex} className="hp-dm-row">
              <div
                className={`hp-dm-track ${row.direction === 'left' ? 'is-left' : 'is-right'}`}
                style={{ '--dur': row.duration } as React.CSSProperties}
              >
                {[...row.cards, ...row.cards].map((card, cardIndex) => (
                  <button
                    key={`${rowIndex}-${card.id}-${cardIndex}`}
                    type="button"
                    className="hp-dm-card"
                    onClick={() => handleCardClick(card.studioTab)}
                    style={{
                      background: card.bg,
                      borderColor: card.border,
                      color: card.text,
                    }}
                  >
                    <div className="hp-dm-head">
                      <div className="hp-dm-brand">
                        <span
                          className="hp-dm-avatar"
                          style={{
                            background: card.accent,
                            color: card.buttonText,
                          }}
                        >
                          {card.initials}
                        </span>
                        <span className="hp-dm-merchant">{card.merchant}</span>
                      </div>
                      <span className="hp-dm-scope" style={{ color: card.muted }}>
                        {card.scope}
                      </span>
                    </div>

                    <div className="hp-dm-mid" style={{ background: card.surface }}>
                      <div>
                        <div
                          style={{
                            fontSize: '0.62rem',
                            fontWeight: 600,
                            color: card.muted,
                            marginBottom: 2,
                          }}
                        >
                          Payable
                        </div>
                        <div className="hp-dm-amt">{card.amount}</div>
                      </div>
                      <MiniQrMatrix color={card.accent} />
                    </div>

                    <div className="hp-dm-foot">
                      <span className="hp-dm-name" style={{ color: card.muted }}>
                        {card.name}
                      </span>
                      <span
                        className="hp-dm-cta"
                        style={{
                          background: card.accent,
                          color: card.buttonText,
                        }}
                      >
                        <span>Preview</span>
                        <FontAwesomeIcon icon={faArrowRight} />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
