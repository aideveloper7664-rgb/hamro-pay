import React, { useState, useEffect, useRef } from 'react';
import {
  FontAwesomeIcon,
  faBolt,
  faBars,
  faShieldHalved,
} from '../lib/fontawesome';
import {
  faPaperPlane,
  faCheck,
  faMobileScreen,
  faPalette,
  faStore,
  faCode,
  faLink,
  faChartLine,
  faRocket,
  faCircleQuestion,
  faPlus,
  faArrowUp,
  faBook,
  faCirclePlay,
  faTableCells,
  faLaptopCode,
  faSliders,
  faMusic,
  faGift,
  faMoon,
  faXmark,
  faCalculator,
  faCopy,
  faDownload,
  faLock,
} from '@fortawesome/free-solid-svg-icons';
import { PaytmIcon, AmazonPayIcon } from './BrandIcons';
import Hero3DScene from './Hero3DScene';
import instantUpiImg from '../assets/images/instant_upi_settlement_1796203252024.jpg';
import beautifulCheckoutImg from '../assets/images/beautiful_checkout_1796203252240.jpg';
import builtinStorefrontImg from '../assets/images/builtin_storefront_1796203253654.jpg';
import secureVaultImg from '../assets/images/secure_upi_vault_1796203254318.jpg';

interface LandingPageProps {
  onOpenAuth: (mode?: 'login' | 'signup') => void;
}

const LOGO_SRC = '/assets/aistudio/HamroPay_logo_4K_704df172.png';

const HERO_ORDERS = [
  { amount: 1499, oid: 'HP-89291' },
  { amount: 899, oid: 'HP-89292' },
  { amount: 2450, oid: 'HP-89293' },
  { amount: 5000, oid: 'HP-89294' },
];

const TICKER_ITEMS = [
  ['Rohan K.', 2450],
  ['Priya S.', 899],
  ['Verma Traders', 18200],
  ["Ankit's Store", 1299],
  ['Neha D.', 5000],
  ['Kumar Digital', 749],
  ['Sneha Arts', 3150],
  ['Rahul M.', 620],
] as const;

const PRODUCTS = [
  {
    name: 'Growth Playbook eBook',
    price: '₹199',
    color: '#2bf29a',
    icon: faBook,
    desc: 'A 120-page guide to launching and pricing your first digital product.',
    meta: 'PDF · 120 pages · Instant download',
  },
  {
    name: 'Reels Masterclass',
    price: '₹999',
    color: '#ff4d6d',
    icon: faCirclePlay,
    desc: '12 video lessons on shooting, editing and selling with short videos.',
    meta: '12 videos · Lifetime access · Certificate',
  },
  {
    name: 'Notion Business Kit',
    price: '₹349',
    color: '#60a5fa',
    icon: faTableCells,
    desc: 'Ready-to-use dashboards for clients, invoices and content planning.',
    meta: 'Notion · 20 templates · Free updates',
  },
  {
    name: 'Invoice Maker Pro',
    price: '₹1,499',
    color: '#ffb834',
    icon: faLaptopCode,
    desc: 'Desktop app that turns orders into GST-ready invoices in one click.',
    meta: 'Windows · Mac · 1 year updates',
  },
  {
    name: 'Photo Preset Pack',
    price: '₹249',
    color: '#c084fc',
    icon: faSliders,
    desc: '30 mobile and desktop presets for warm, clean, high-contrast photos.',
    meta: '30 presets · Mobile · Desktop',
  },
  {
    name: 'Lo-fi Beat Pack',
    price: '₹399',
    color: '#22d3ee',
    icon: faMusic,
    desc: '25 royalty-free lo-fi loops for reels, streams and podcasts.',
    meta: '25 loops · WAV · Royalty-free',
  },
];

type StudioTabId = 'crimson' | 'obsidian' | 'store' | 'api';

const STUDIO_TABS: Array<{
  id: StudioTabId;
  title: string;
  subtitle: string;
  badge: string;
  icon: typeof faPalette;
  accent: string;
}> = [
  {
    id: 'crimson',
    title: 'Checkout · Crimson',
    subtitle: 'Signature dark-crimson payment link with instant QR & app intent',
    badge: 'Theme 01',
    icon: faPalette,
    accent: '#ff1e4b',
  },
  {
    id: 'obsidian',
    title: 'Checkout · Obsidian',
    subtitle: 'Minimal high-contrast glass QR checkout for SaaS & agencies',
    badge: 'Theme 02',
    icon: faMoon,
    accent: '#ffb834',
  },
  {
    id: 'store',
    title: 'Store · Boutique',
    subtitle: 'Zero-code digital storefront with automatic file delivery',
    badge: 'Storefront',
    icon: faStore,
    accent: '#2bf29a',
  },
  {
    id: 'api',
    title: 'Developer Portal',
    subtitle: 'REST endpoints + instant webhook verification for custom apps',
    badge: 'Hamro API',
    icon: faCode,
    accent: '#a78bfa',
  },
];

const PLAN_TIERS = [
  { id: 'free', name: 'Free', monthlyCost: 0, rateLabel: '₹0 / month · Starter limits' },
  { id: 'starter', name: 'Growth', monthlyCost: 499, rateLabel: '0% per transaction · Flat plan' },
  { id: 'pro', name: 'Scale', monthlyCost: 1499, rateLabel: '0% per transaction · Priority API' },
] as const;

const ARTICLES = [
  {
    tag: 'HamroPay Gateway',
    title: 'HamroPay Gateway: The Basics',
    body: 'The HamroPay gateway is a UPI payment gateway and digital store rolled into one dashboard. Create a payment link inside HamroPay, share it with your customer, and HamroPay handles the UPI charge, receipt, and instant settlement — free to start.',
  },
  {
    tag: 'HamroPay UPI Gateway',
    title: 'How the HamroPay UPI Gateway Handles Payments',
    body: 'The HamroPay UPI gateway works with every major UPI app — Google Pay, PhonePe, Paytm, BHIM, Amazon Pay, and CRED — so your customer pays with whichever app they already use. Orders verify in real time automatically.',
  },
  {
    tag: 'HamroPay Payment Gateway',
    title: 'HamroPay Payment Gateway for Digital Products',
    body: 'Selling an eBook, course, template pack, or software? Attach a private delivery link to any payment link or storefront product and pick from 5+ premium checkout themes. Share anywhere and deliver access automatically.',
  },
  {
    tag: '0 Rupee Gateway',
    title: 'Best Payment Gateway at 0 Rupee',
    body: "Most payment gateways charge a monthly fee or demand lengthy paperwork before accepting a single rupee. HamroPay works at ₹0 a month with zero setup cost and no document hurdle.",
  },
  {
    tag: 'Getting Started',
    title: 'Getting Started with HamroPay',
    body: 'Getting started takes under five minutes — sign up, connect your cashier UPI, and your dashboard is ready to create payment links or storefront pages immediately.',
  },
  {
    tag: 'HamroPay Integration',
    title: 'HamroPay Integration Using the Hamro API',
    body: 'Developers can integrate HamroPay inside any website or app using REST endpoints to create orders, poll status, and verify webhook signatures with guides for HTML, PHP, and Node.js.',
  },
  {
    tag: 'Free Gateway',
    title: 'HamroPay Free Gateway Plan, Explained',
    body: 'The HamroPay free gateway plan includes payment links, all UPI apps support, and premium checkout page themes with no forced upgrade.',
  },
];

const FAQS = [
  {
    q: 'What is HamroPay?',
    a: 'HamroPay is a UPI payment gateway and digital product selling platform built for businesses and solo creators. Create payment links, accept UPI payments from any app, and sell digital products online without writing code.',
  },
  {
    q: 'Is the HamroPay UPI gateway really free to start?',
    a: "Yes. You can start using the HamroPay UPI gateway for ₹0 per month with no setup fee and no hidden charges — payment links, all UPI apps, and 5+ checkout themes are included.",
  },
  {
    q: 'Which UPI apps work with the HamroPay payment gateway?',
    a: 'Every major UPI app works seamlessly, including Google Pay, PhonePe, Paytm, BHIM UPI, Amazon Pay, and CRED.',
  },
  {
    q: 'Can I create a payment link for my digital product?',
    a: 'Yes. Generate a payment link for any eBook, course, template, or software in seconds and deliver private access links automatically upon payment.',
  },
  {
    q: 'Do I need documents to start collecting payments?',
    a: 'No. HamroPay offers instant onboarding so creators and fast-moving merchants can start collecting payments right away.',
  },
  {
    q: 'Can I use HamroPay as a digital store?',
    a: "Yes. HamroPay's Store Portal gives you a dedicated storefront link where customers browse products, customize carts, and pay directly via UPI.",
  },
  {
    q: 'Does HamroPay have a Developer Portal or API?',
    a: 'Yes. The Developer Portal provides REST endpoints to create orders, check payment status, and configure webhooks with examples for HTML, PHP, and Node.js.',
  },
  {
    q: 'How many businesses use HamroPay?',
    a: 'HamroPay is trusted by 1,000+ businesses across India, processing over ₹1,00,000+ monthly through its UPI gateway.',
  },
  {
    q: 'Is the HamroPay payment gateway safe and secure?',
    a: 'Yes. Encrypted UPI flows and automated UTR verification settle funds directly into your connected UPI account with live history inside your dashboard.',
  },
  {
    q: 'How can I contact HamroPay support?',
    a: 'Reach HamroPay support anytime via email or the Support Desk directly inside your dashboard.',
  },
  {
    q: 'How fast do payments settle?',
    a: 'Payments settle in under 2 seconds directly into your connected cashier UPI account with zero T+1 or T+2 payout wait.',
  },
  {
    q: 'What makes HamroPay different from other gateways?',
    a: 'HamroPay combines a direct 0-paperwork UPI payment gateway, a digital storefront with automatic delivery, 5+ checkout themes, Hamro Credits, and 25% referral cashback in one workspace.',
  },
];

const POPULAR_TOPICS = [
  'HamroPay gateway',
  'HamroPay UPI gateway',
  '0 rupee payment gateway',
  'HamroPay integration',
  'HamroPay API',
  'Hamro Credits',
  'Instant UPI settlement',
  'Digital product store',
  'No-code payment link',
];

function OrbitRings({
  cfg,
  center = 300,
  className = 'hp-orb',
}: {
  cfg: Array<[number, number, number]>;
  center?: number;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox={`0 0 ${center * 2} ${center * 2}`}
      aria-hidden="true"
    >
      {cfg.map(([r, n, d], i) => {
        const dots = [];
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2;
          dots.push(
            <circle
              key={k}
              cx={Number((center + r * Math.cos(a)).toFixed(1))}
              cy={Number((center + r * Math.sin(a)).toFixed(1))}
              r={d}
            />
          );
        }
        return (
          <g
            key={i}
            style={
              {
                '--s': `${70 + i * 28}s`,
                animationDirection: i % 2 ? 'reverse' : 'normal',
                transformOrigin: `${center}px ${center}px`,
              } as React.CSSProperties
            }
          >
            {dots}
          </g>
        );
      })}
    </svg>
  );
}

export default function LandingPage({ onOpenAuth }: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showTopBtn, setShowTopBtn] = useState(false);

  // Hero 3D order loop state
  const [heroReady, setHeroReady] = useState(false);
  const [orderIdx, setOrderIdx] = useState(0);
  const [isPaid, setIsPaid] = useState(false);
  const [receivedToday, setReceivedToday] = useState(1499);

  // Interactive Studio state
  const [studioTab, setStudioTab] = useState<StudioTabId>('crimson');
  const [studioSimPaid, setStudioSimPaid] = useState(false);
  const [studioUnlocked, setStudioUnlocked] = useState(false);
  const [copiedApi, setCopiedApi] = useState(false);

  // Interactive Savings Calculator state
  const [monthlyVolume, setMonthlyVolume] = useState(150000);
  const [avgOrderVal, setAvgOrderVal] = useState(499);
  const [selectedPlan, setSelectedPlan] = useState<(typeof PLAN_TIERS)[number]['id']>('free');

  // Selected product dialog
  const [selectedProduct, setSelectedProduct] = useState<(typeof PRODUCTS)[number] | null>(null);

  // FAQ state
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Steps progress
  const [stepsProgress, setStepsProgress] = useState(0);

  // Counters animation trigger
  const [statsVisible, setStatsVisible] = useState(false);
  const [refVisible, setRefVisible] = useState(false);
  const [statVals, setStatVals] = useState({ vol: 0, biz: 0, up: 0, ref: 0 });
  const [refCashVal, setRefCashVal] = useState(0);

  const stepsRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLElement>(null);
  const referralCardRef = useRef<HTMLDivElement>(null);

  // Intro & live order ticker loop for 3D card
  useEffect(() => {
    const enterTimer = window.setTimeout(() => setHeroReady(true), 60);
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      setIsPaid(true);
      setReceivedToday(1499);
      return () => window.clearTimeout(enterTimer);
    }

    let idx = 0;
    let total = 1499;
    let paidTimer = 0;
    let loopTimer = 0;

    const runCycle = () => {
      const current = HERO_ORDERS[idx % HERO_ORDERS.length];
      setOrderIdx(idx % HERO_ORDERS.length);
      setIsPaid(false);
      idx += 1;

      paidTimer = window.setTimeout(() => {
        setIsPaid(true);
        const start = total;
        const target = total + current.amount;
        total = target;
        const t0 = performance.now();
        const anim = (t: number) => {
          const p = Math.min(1, (t - t0) / 850);
          const v = Math.round(start + (target - start) * (1 - Math.pow(1 - p, 3)));
          setReceivedToday(v);
          if (p < 1) requestAnimationFrame(anim);
        };
        requestAnimationFrame(anim);
      }, 2800);

      loopTimer = window.setTimeout(runCycle, 6000);
    };

    const startTimer = window.setTimeout(runCycle, 1200);

    return () => {
      window.clearTimeout(enterTimer);
      window.clearTimeout(startTimer);
      window.clearTimeout(paidTimer);
      window.clearTimeout(loopTimer);
    };
  }, []);

  // Scroll listeners (progress bar, back-to-top, steps progress)
  useEffect(() => {
    const onScroll = () => {
      const docHeight = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const p = Math.min(1, Math.max(0, window.scrollY / docHeight));
      setScrollProgress(p);
      setShowTopBtn(window.scrollY > 560);

      if (stepsRef.current) {
        const r = stepsRef.current.getBoundingClientRect();
        const sp = Math.min(
          1,
          Math.max(0, (window.innerHeight * 0.72 - r.top) / Math.max(1, r.height * 0.9))
        );
        setStepsProgress(sp);
      }
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Reveal observer
  useEffect(() => {
    const els = Array.from(document.querySelectorAll('.hp-lp .hp-r, .hp-lp .hp-fold'));
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Stats & referral counter observers
  useEffect(() => {
    const obsList: IntersectionObserver[] = [];

    if (statsRef.current) {
      const obs = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting && !statsVisible) {
            setStatsVisible(true);
            obs.disconnect();
            const t0 = performance.now();
            const tick = (t: number) => {
              const p = Math.min(1, (t - t0) / 1300);
              const e = 1 - Math.pow(1 - p, 3);
              setStatVals({
                vol: Math.round(1 * e),
                biz: Math.round(1000 * e),
                up: Number((99.9 * e).toFixed(1)),
                ref: Math.round(25 * e),
              });
              if (p < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
          }
        },
        { threshold: 0.35 }
      );
      obs.observe(statsRef.current);
      obsList.push(obs);
    }

    if (referralCardRef.current) {
      const obs = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting && !refVisible) {
            setRefVisible(true);
            obs.disconnect();
            const t0 = performance.now();
            const tick = (t: number) => {
              const p = Math.min(1, (t - t0) / 1200);
              const e = 1 - Math.pow(1 - p, 3);
              setRefCashVal(Math.round(25 * e));
              if (p < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
          }
        },
        { threshold: 0.35 }
      );
      obs.observe(referralCardRef.current);
      obsList.push(obs);
    }

    return () => obsList.forEach((o) => o.disconnect());
  }, [statsVisible, refVisible]);

  // Bento spotlight
  const handleBentoPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--x', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--y', `${e.clientY - r.top}px`);
  };

  const handleCopyApi = () => {
    const payload = `curl -X POST https://api.hamropay.in/v1/orders \\\n  -H "Authorization: Bearer hp_live_9482a1" \\\n  -d '{"amount": 1499, "order_id": "HP-1042"}'`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(payload).catch(() => {});
    }
    setCopiedApi(true);
    window.setTimeout(() => setCopiedApi(false), 1800);
  };

  const currentOrder = HERO_ORDERS[orderIdx];
  const activePlanObj = PLAN_TIERS.find((p) => p.id === selectedPlan) || PLAN_TIERS[0];
  const legacyGatewayFee = Math.round(monthlyVolume * 0.02); // 2% standard gateway MDR
  const hamroMonthlyCost = activePlanObj.monthlyCost;
  const monthlySavings = Math.max(0, legacyGatewayFee - hamroMonthlyCost);
  const annualSavings = monthlySavings * 12;
  const estTxCount = Math.max(1, Math.round(monthlyVolume / avgOrderVal));

  return (
    <div className={`hp-lp ${heroReady ? 'go' : ''}`}>
      <style>{`
        .hp-lp {
          --hp-crimson: #ff1e4b;
          --hp-crimson-2: #ff4d6d;
          --hp-crimson-deep: #b8002c;
          --hp-bg: #070102;
          --hp-bg-2: #0d0306;
          --hp-card: rgba(24, 6, 10, 0.85);
          --hp-border: rgba(255, 45, 85, 0.22);
          --hp-border-strong: rgba(255, 65, 100, 0.45);
          --hp-text: #fff2f4;
          --hp-muted: #c2a7ad;
          --hp-gold: #ffb834;
          --hp-green: #2bf29a;
          --hp-ease: cubic-bezier(.16, 1, .3, 1);

          font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
          color: var(--hp-muted);
          background: var(--hp-bg);
          overflow-x: hidden;
          -webkit-font-smoothing: antialiased;
          min-height: 100vh;
          position: relative;
        }
        .hp-lp * {
          box-sizing: border-box;
        }
        .hp-lp h1, .hp-lp h2, .hp-lp h3, .hp-lp h4 {
          font-family: 'Inter', system-ui, -apple-system, sans-serif;
          color: var(--hp-text);
          line-height: 1.08;
          letter-spacing: -0.03em;
          font-weight: 800;
          text-wrap: balance;
        }
        .hp-lp h2 {
          font-size: clamp(1.95rem, 4vw, 3.05rem);
          max-width: 19ch;
        }
        .hp-w {
          width: min(1180px, 92vw);
          margin: auto;
        }
        .hp-s {
          padding: clamp(68px, 9vw, 112px) 0;
          position: relative;
        }
        .hp-s-alt {
          background: linear-gradient(180deg, #0b0204 0%, #100307 50%, #090204 100%);
          border-top: 1px solid rgba(255, 45, 85, 0.12);
          border-bottom: 1px solid rgba(255, 45, 85, 0.12);
        }
        .hp-sub {
          max-width: 48ch;
          margin-top: 14px;
          color: var(--hp-muted);
          line-height: 1.65;
        }
        .hp-se {
          font-style: italic;
          font-weight: 800;
          background: linear-gradient(transparent 66%, rgba(255, 30, 75, 0.45) 66%);
          padding: 0 0.1em;
          color: #fff;
        }
        .hp-kicker {
          display: inline-flex;
          gap: 8px;
          align-items: center;
          font-weight: 700;
          font-size: 0.74rem;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #ff6b88;
          margin-bottom: 14px;
        }
        .hp-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          min-height: 44px;
          padding: 12px 24px;
          border-radius: 99px;
          font-weight: 700;
          font-size: 0.94rem;
          cursor: pointer;
          transition: transform 0.25s var(--hp-ease), box-shadow 0.25s, background 0.2s;
          text-decoration: none;
          border: none;
          white-space: nowrap;
        }
        .hp-btn:hover {
          transform: translateY(-2px);
        }
        .hp-btn:active {
          transform: scale(0.97);
        }
        .hp-btn-primary {
          background: linear-gradient(135deg, #ff1e4b 0%, #c8002c 100%);
          color: #fff;
          box-shadow: 0 14px 32px -10px rgba(255, 30, 75, 0.72);
        }
        .hp-btn-primary:hover {
          box-shadow: 0 18px 38px -8px rgba(255, 30, 75, 0.9);
        }
        .hp-btn-glass {
          background: rgba(255, 255, 255, 0.06);
          color: #fff2f4;
          border: 1px solid rgba(255, 45, 85, 0.3);
        }
        .hp-btn-glass:hover {
          background: rgba(255, 30, 75, 0.14);
          border-color: rgba(255, 77, 109, 0.55);
        }

        /* Scrollbar progress */
        .hp-bar {
          position: fixed;
          top: 0;
          left: 0;
          height: 3px;
          width: 100%;
          transform-origin: 0;
          background: linear-gradient(90deg, #ff1e4b, #ff4d6d, #ffb834);
          z-index: 80;
          pointer-events: none;
        }

        /* Back to top */
        .hp-top-btn {
          position: fixed;
          right: 20px;
          bottom: 20px;
          z-index: 60;
          width: 48px;
          height: 48px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #fff2f4;
          background: linear-gradient(145deg, #24070e 0%, #120307 100%);
          border: 1px solid rgba(255, 45, 85, 0.36);
          box-shadow: 0 12px 28px -8px rgba(0, 0, 0, 0.88), 0 0 20px -6px rgba(255, 30, 75, 0.42);
          opacity: 0;
          transform: translateY(18px) scale(0.8);
          pointer-events: none;
          cursor: pointer;
          transition: opacity 0.3s, transform 0.35s var(--hp-ease), border-color 0.25s, box-shadow 0.25s;
        }
        .hp-top-btn.on {
          opacity: 1;
          transform: translateY(0) scale(1);
          pointer-events: auto;
        }
        .hp-top-btn:hover {
          transform: translateY(-2px) scale(1.04);
          border-color: rgba(255, 77, 109, 0.65);
          box-shadow: 0 16px 32px -8px rgba(0, 0, 0, 0.92), 0 0 24px -4px rgba(255, 30, 75, 0.6);
        }
        .hp-top-btn:active {
          transform: scale(0.95);
        }
        .hp-top-btn > svg.hp-ring {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          transform: rotate(-90deg);
          pointer-events: none;
        }
        .hp-top-btn > svg.hp-ring circle {
          fill: none;
          stroke-width: 2.5;
        }
        .hp-top-btn > svg.hp-ring .t {
          stroke: rgba(255, 255, 255, 0.1);
        }
        .hp-top-btn > svg.hp-ring .p {
          stroke: #ff1e4b;
          stroke-linecap: round;
          stroke-dasharray: 132;
        }
        .hp-top-btn .hp-top-arrow {
          position: relative;
          z-index: 2;
          width: 15px;
          height: 15px;
          color: #fff2f4;
          transition: transform 0.25s var(--hp-ease), color 0.2s;
        }
        .hp-top-btn:hover .hp-top-arrow {
          transform: translateY(-2px);
          color: #ff4d6d;
        }

        /* Reveal animation */
        .hp-r {
          opacity: 0;
          transform: translateY(20px);
          transition: opacity 0.7s var(--hp-ease), transform 0.7s var(--hp-ease);
          transition-delay: var(--d, 0s);
        }
        .hp-r.in {
          opacity: 1;
          transform: none;
        }

        /* 3-Zone Top Navigation Bar */
        .hp-nav-pill {
          position: fixed;
          z-index: 70;
          top: 12px;
          left: 50%;
          transform: translateX(-50%);
          width: min(1160px, 94vw);
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 7px 10px 7px 14px;
          border-radius: 99px;
          color: #fff;
          background: rgba(14, 3, 7, 0.88);
          border: 1px solid rgba(255, 45, 85, 0.25);
          backdrop-filter: blur(16px);
          box-shadow: 0 16px 40px -14px rgba(0, 0, 0, 0.75);
        }
        .hp-nav-logo {
          display: flex;
          align-items: center;
          gap: 10px;
          font-weight: 800;
          font-size: 1.12rem;
          color: #fff;
          text-decoration: none;
          flex-shrink: 0;
          white-space: nowrap;
        }
        .hp-nav-logo img {
          width: 38px;
          height: 38px;
          border-radius: 10px;
          background: #000;
          object-fit: contain;
          border: 1px solid rgba(255, 45, 85, 0.35);
          padding: 2px;
        }
        .hp-nav-links {
          display: flex;
          gap: 22px;
          margin: 0 auto;
          font-size: 0.88rem;
          font-weight: 600;
          list-style: none;
          padding: 0;
        }
        .hp-nav-links a {
          color: #dec8cd;
          transition: color 0.2s;
          text-decoration: none;
          white-space: nowrap;
        }
        .hp-nav-links a:hover {
          color: #ff4d6d;
        }
        .hp-nav-right {
          display: flex;
          gap: 6px;
          align-items: center;
          flex-shrink: 0;
        }
        .hp-nav-right .hp-btn {
          min-height: 38px;
          padding: 8px 16px;
          font-size: 0.85rem;
        }
        .hp-login-btn {
          min-height: 38px;
          padding: 8px 14px;
          font-weight: 700;
          font-size: 0.86rem;
          color: #fff2f4;
          background: transparent;
          border: none;
          cursor: pointer;
          transition: color 0.2s;
          white-space: nowrap;
        }
        .hp-login-btn:hover {
          color: #ff4d6d;
        }
        .hp-mb {
          display: none;
          width: 40px;
          height: 40px;
          border-radius: 99px;
          align-items: center;
          justify-content: center;
          background: rgba(255, 30, 75, 0.14);
          border: 1px solid rgba(255, 45, 85, 0.3);
          color: #fff;
          cursor: pointer;
        }

        /* Hero */
        .hp-hero {
          position: relative;
          min-height: 100svh;
          display: flex;
          flex-direction: column;
          justify-content: center;
          padding: 108px 0 88px;
          color: #fff;
          overflow: hidden;
          background: var(--hp-bg);
        }
        .hp-aur i {
          position: absolute;
          border-radius: 50%;
          filter: blur(95px);
          opacity: 0.42;
          pointer-events: none;
        }
        .hp-aur i:nth-child(1) { width: 520px; height: 520px; background: #ff1e4b; left: -12%; top: -16%; opacity: 0.3; }
        .hp-aur i:nth-child(2) { width: 460px; height: 460px; background: #8b0024; right: -8%; top: 8%; opacity: 0.45; }
        .hp-aur i:nth-child(3) { width: 380px; height: 380px; background: #ffb834; opacity: 0.12; left: 36%; bottom: -22%; }
        .hp-gr {
          position: absolute;
          inset: 0;
          pointer-events: none;
          background: linear-gradient(rgba(255, 45, 85, 0.055) 1px, transparent 1px),
                      linear-gradient(90deg, rgba(255, 45, 85, 0.055) 1px, transparent 1px);
          background-size: 56px 56px;
          -webkit-mask: radial-gradient(72% 72% at 50% 42%, #000, transparent);
          mask: radial-gradient(72% 72% at 50% 42%, #000, transparent);
        }
        .hp-hg {
          position: relative;
          display: grid;
          grid-template-columns: 1.04fr 0.96fr;
          gap: clamp(24px, 4vw, 44px);
          align-items: center;
        }
        .hp-hero h1 {
          color: #fff2f4;
          font-size: clamp(2.45rem, 5vw, 4.35rem);
          font-weight: 800;
          line-height: 1.05;
        }
        .hp-hero h1 span {
          display: block;
          overflow: hidden;
          padding-bottom: 0.08em;
        }
        .hp-hero h1 b {
          display: block;
          font-weight: inherit;
          transform: translateY(105%);
          transition: transform 0.9s var(--hp-ease);
        }
        .go .hp-hero h1 b {
          transform: none;
        }
        .go .hp-hero h1 span + span b {
          transition-delay: 0.12s;
        }
        .hp-hero h1 span + span b {
          background: linear-gradient(90deg, #fff2f4 0%, #ff4d6d 55%, #ffb834 100%);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }
        .hp-ia {
          opacity: 0;
          transform: translateY(14px);
          transition: opacity 0.8s var(--hp-ease), transform 0.8s var(--hp-ease);
          transition-delay: var(--d, 0s);
        }
        .go .hp-ia {
          opacity: 1;
          transform: none;
        }
        .hp-lead {
          max-width: 35em;
          margin: 20px 0 28px;
          font-size: 1.06rem;
          color: rgba(255, 232, 236, 0.84);
          line-height: 1.65;
        }
        .hp-cb {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }
        .hp-ticks {
          display: flex;
          flex-wrap: wrap;
          gap: 10px 20px;
          margin-top: 24px;
          font-weight: 600;
          font-size: 0.88rem;
          color: #f3dce0;
        }
        .hp-ticks svg {
          color: #2bf29a;
          margin-right: 7px;
        }

        /* Ticker */
        .hp-tk {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          display: flex;
          align-items: center;
          overflow: hidden;
          border-top: 1px solid rgba(255, 45, 85, 0.22);
          background: rgba(12, 3, 6, 0.94);
        }
        .hp-tk em {
          flex: none;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 18px;
          font-weight: 700;
          font-size: 0.78rem;
          font-style: normal;
          background: #1b050b;
          border-right: 1px solid rgba(255, 45, 85, 0.2);
          color: #fff;
          position: relative;
          z-index: 1;
        }
        .hp-tm {
          display: flex;
          gap: 40px;
          padding-left: 40px;
          width: max-content;
          white-space: nowrap;
          font-size: 0.86rem;
          animation: hpMq 38s linear infinite;
        }
        .hp-tm b { color: #fff; }
        .hp-tm u { text-decoration: none; color: #2bf29a; font-weight: 700; margin-left: 6px; font-variant-numeric: tabular-nums; }
        @keyframes hpMq {
          to { transform: translateX(-50%); }
        }

        /* Two column layout */
        .hp-two {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: clamp(28px, 5vw, 68px);
          align-items: center;
        }

        /* UPI Apps Glass Folder */
        .hp-fold {
          position: relative;
          width: min(440px, 90vw);
          margin: auto;
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: clamp(10px, 3vw, 18px);
          padding: clamp(18px, 4.5vw, 28px);
          border-radius: 32px;
          background: radial-gradient(120% 90% at 20% 0, #ff4d6d, #d8002f 55%, #4d0012);
          box-shadow: 0 36px 76px -26px rgba(255, 30, 75, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.3);
          opacity: 0;
          transform: translateY(36px) scale(0.94);
          transition: opacity 0.7s var(--hp-ease), transform 0.85s var(--hp-ease);
        }
        .hp-fold.in {
          opacity: 1;
          transform: none;
        }
        .hp-fold .hp-ic {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
          padding: clamp(12px, 2.8vw, 18px) 6px 12px;
          border-radius: 20px;
          background: rgba(14, 2, 6, 0.5);
          border: 1px solid rgba(255, 255, 255, 0.22);
          color: #fff;
          font-weight: 700;
          font-size: clamp(0.7rem, 2.4vw, 0.82rem);
          text-align: center;
          transition: transform 0.4s var(--hp-ease), background 0.3s;
        }
        .hp-fold .hp-ic:hover {
          background: rgba(14, 2, 6, 0.78);
          transform: translateY(-5px);
        }

        /* Bento grid */
        .hp-bento {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
          margin-top: 42px;
        }
        .hp-bc {
          position: relative;
          padding: 26px;
          border-radius: 24px;
          background: rgba(24, 6, 10, 0.82);
          border: 1px solid var(--hp-border);
          overflow: hidden;
          min-height: 205px;
          transition: transform 0.4s var(--hp-ease), border-color 0.3s;
        }
        .hp-bc:before {
          content: "";
          position: absolute;
          inset: 0;
          background: radial-gradient(260px circle at var(--x, 50%) var(--y, 0), rgba(255, 30, 75, 0.16), transparent 70%);
          opacity: 0;
          transition: opacity 0.35s;
        }
        .hp-bc:hover:before { opacity: 1; }
        .hp-bc:hover {
          transform: translateY(-5px);
          border-color: var(--hp-border-strong);
        }
        .hp-bc > * { position: relative; }
        .hp-bc.big {
          grid-column: span 2;
          background: linear-gradient(135deg, rgba(168, 8, 42, 0.38), rgba(20, 4, 9, 0.94));
        }
        .hp-bi {
          display: grid;
          place-items: center;
          width: 46px;
          height: 46px;
          border-radius: 14px;
          background: rgba(255, 30, 75, 0.16);
          border: 1px solid rgba(255, 45, 85, 0.35);
          color: #ff4d6d;
          font-size: 1.05rem;
          margin-bottom: 16px;
        }
        .hp-bc.big .hp-bi {
          background: linear-gradient(135deg, #ff1e4b, #c8002c);
          color: #fff;
          border: none;
        }
        .hp-bc h3 { font-size: 1.28rem; margin-bottom: 8px; }
        .hp-bc p { font-size: 0.94rem; max-width: 38ch; color: var(--hp-muted); }
        .hp-bc pre {
          margin-top: 14px;
          padding: 13px 15px;
          border-radius: 14px;
          background: #080103;
          border: 1px solid rgba(255, 45, 85, 0.22);
          color: #ffd6de;
          font: 0.78rem/1.6 'JetBrains Mono', ui-monospace, monospace;
          overflow: auto;
        }
        .hp-bc pre b { color: #ff4d6d; font-weight: 700; }

        /* Range input custom crimson thumb */
        .hp-range {
          -webkit-appearance: none;
          appearance: none;
          width: 100%;
          height: 8px;
          border-radius: 99px;
          background: rgba(255, 45, 85, 0.22);
          outline: none;
        }
        .hp-range::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: #ff1e4b;
          border: 2px solid #fff;
          cursor: pointer;
          box-shadow: 0 0 14px rgba(255, 30, 75, 0.75);
        }
        .hp-range::-moz-range-thumb {
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: #ff1e4b;
          border: 2px solid #fff;
          cursor: pointer;
        }

        /* Product Rail */
        .hp-rail {
          overflow: hidden;
          margin-top: 46px;
          -webkit-mask: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
          mask: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
        }
        .hp-belt {
          display: flex;
          gap: 20px;
          width: max-content;
          animation: hpMq 44s linear infinite;
        }
        .hp-rail:hover .hp-belt {
          animation-play-state: paused;
        }
        .hp-pl {
          width: 215px;
          padding: 20px 16px;
          border-radius: 24px;
          background: rgba(26, 6, 11, 0.88);
          border: 1px solid rgba(255, 45, 85, 0.22);
          text-align: center;
          cursor: pointer;
          transition: transform 0.35s var(--hp-ease), background 0.25s, border-color 0.25s;
        }
        .hp-pl:hover {
          transform: translateY(-6px);
          background: rgba(42, 9, 17, 0.96);
          border-color: rgba(255, 77, 109, 0.48);
        }
        .hp-pm {
          position: relative;
          display: grid;
          place-items: center;
          width: 112px;
          height: 112px;
          margin: 0 auto 14px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(255, 255, 255, 0.08), transparent 70%);
          border: 3px solid var(--c);
          font-size: 2.1rem;
          color: var(--c);
        }
        .hp-pl b {
          display: block;
          color: #fff2f4;
          font-size: 0.96rem;
          font-weight: 700;
        }
        .hp-pl em {
          font-style: normal;
          font-weight: 800;
          color: var(--c);
          font-size: 0.92rem;
          margin-top: 4px;
          display: inline-block;
          font-variant-numeric: tabular-nums;
        }

        /* Steps */
        .hp-steps {
          position: relative;
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 28px;
          margin-top: 54px;
        }
        .hp-tr {
          position: absolute;
          top: 21px;
          left: 12.5%;
          right: 12.5%;
          height: 3px;
          background: rgba(255, 45, 85, 0.18);
          border-radius: 3px;
        }
        .hp-tr i {
          position: absolute;
          inset: 0;
          border-radius: 3px;
          background: linear-gradient(90deg, #ff1e4b, #ffb834);
          transform: scaleX(var(--p, 0));
          transform-origin: left;
          display: block;
        }
        .hp-step {
          position: relative;
          text-align: center;
        }
        .hp-step .n {
          position: relative;
          z-index: 1;
          display: grid;
          place-items: center;
          width: 44px;
          height: 44px;
          margin: 0 auto 16px;
          border-radius: 50%;
          font-weight: 800;
          font-size: 1rem;
          background: #140509;
          border: 2px solid rgba(255, 45, 85, 0.25);
          color: #a3888e;
          transition: 0.4s var(--hp-ease);
        }
        .hp-step.on .n {
          background: linear-gradient(135deg, #ff1e4b, #c8002c);
          border-color: #ff4d6d;
          color: #fff;
          transform: scale(1.1);
          box-shadow: 0 0 20px rgba(255, 30, 75, 0.55);
        }
        .hp-step h3 { font-size: 1.15rem; margin-bottom: 6px; }

        /* Stats Band */
        .hp-st {
          background: linear-gradient(135deg, #b8002c 0%, #3d0411 60%, #140206 100%);
          color: #fff;
          overflow: hidden;
          border-top: 1px solid rgba(255, 77, 109, 0.3);
          border-bottom: 1px solid rgba(255, 77, 109, 0.3);
        }
        .hp-sg {
          position: relative;
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 28px;
        }
        .hp-sg b {
          display: block;
          font-weight: 800;
          font-size: clamp(2.1rem, 4.8vw, 3.8rem);
          letter-spacing: -0.04em;
          line-height: 1;
          font-variant-numeric: tabular-nums;
        }
        .hp-sg span {
          opacity: 0.88;
          font-weight: 600;
          margin-top: 8px;
          display: block;
        }
        .hp-orb {
          position: absolute;
          right: -10%;
          top: 50%;
          width: min(700px, 90vw);
          translate: 0 -50%;
          fill: rgba(255, 255, 255, 0.16);
          pointer-events: none;
        }
        .hp-orb g {
          animation: hpSpin var(--s) linear infinite;
        }
        @keyframes hpSpin {
          to { transform: rotate(360deg); }
        }

        /* Referral Card */
        .hp-rc {
          position: relative;
          padding: 36px;
          border-radius: 30px;
          background: linear-gradient(160deg, #21060d, #0a0204);
          border: 1px solid rgba(255, 45, 85, 0.26);
          color: #d4b8be;
          overflow: hidden;
          isolation: isolate;
        }
        .hp-rc:before {
          content: "";
          position: absolute;
          inset: -60%;
          background: conic-gradient(from 0deg, transparent, rgba(255, 30, 75, 0.6), transparent 30%);
          animation: hpSpin 8s linear infinite;
          z-index: -2;
        }
        .hp-rc:after {
          content: "";
          position: absolute;
          inset: 2px;
          border-radius: 28px;
          background: linear-gradient(160deg, #1d050b, #0a0204);
          z-index: -1;
        }
        .hp-rn {
          display: block;
          font-weight: 800;
          font-size: clamp(3.6rem, 8.5vw, 6rem);
          line-height: 1;
          color: #ffb834;
          font-variant-numeric: tabular-nums;
        }
        .hp-rd {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          opacity: 0.36;
          fill: rgba(255, 77, 109, 0.35);
          z-index: -1;
          pointer-events: none;
        }
        .hp-rd g {
          animation: hpSpin var(--s) linear infinite;
        }

        /* Articles & FAQ */
        .hp-ar {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0 clamp(24px, 5vw, 68px);
          margin-top: 40px;
        }
        .hp-ar article {
          position: relative;
          padding: 24px 0;
          border-top: 1px solid rgba(255, 45, 85, 0.18);
        }
        .hp-ar article:before {
          content: "";
          position: absolute;
          top: -1px;
          left: 0;
          width: 100%;
          height: 2px;
          background: #ff1e4b;
          transform: scaleX(0);
          transform-origin: left;
          transition: transform 0.5s var(--hp-ease);
        }
        .hp-ar article:hover:before {
          transform: scaleX(1);
        }
        .hp-ar small {
          font-weight: 700;
          color: #ff4d6d;
          font-size: 0.8rem;
        }
        .hp-ar h3 {
          font-size: 1.22rem;
          margin: 6px 0 8px;
        }
        .hp-ar p {
          font-size: 0.94rem;
          max-width: 62ch;
          color: var(--hp-muted);
          line-height: 1.65;
        }
        .hp-fq {
          columns: 2;
          column-gap: clamp(24px, 5vw, 68px);
          margin-top: 40px;
        }
        .hp-q {
          break-inside: avoid;
          border-top: 1px solid rgba(255, 45, 85, 0.18);
        }
        .hp-q button {
          display: flex;
          width: 100%;
          justify-content: space-between;
          align-items: center;
          gap: 18px;
          padding: 18px 0;
          font-weight: 700;
          font-size: 1.02rem;
          color: #fff2f4;
          background: none;
          border: none;
          cursor: pointer;
          text-align: left;
        }
        .hp-q .hp-qi {
          flex: none;
          display: grid;
          place-items: center;
          width: 30px;
          height: 30px;
          border-radius: 50%;
          background: rgba(255, 30, 75, 0.14);
          color: #ff4d6d;
          font-size: 0.78rem;
          transition: transform 0.4s var(--hp-ease), background 0.25s, color 0.25s;
        }
        .hp-q.open .hp-qi {
          transform: rotate(45deg);
          background: #ff1e4b;
          color: #fff;
        }
        .hp-q .hp-qa {
          display: grid;
          grid-template-rows: 0fr;
          transition: grid-template-rows 0.4s var(--hp-ease);
        }
        .hp-q.open .hp-qa {
          grid-template-rows: 1fr;
        }
        .hp-q .hp-qa p {
          min-height: 0;
          overflow: hidden;
          font-size: 0.94rem;
          color: var(--hp-muted);
          line-height: 1.65;
        }
        .hp-q.open .hp-qa p {
          padding-bottom: 18px;
        }

        /* CTA Band */
        .hp-cta {
          position: relative;
          overflow: hidden;
          text-align: center;
          color: #fff;
          padding: clamp(82px, 11vw, 138px) 0;
          background: radial-gradient(60% 90% at 50% 0, #c8002c, #4f0315 52%, #0a0104);
        }
        .hp-cta h2 {
          color: #fff;
          margin: 0 auto 16px;
          max-width: 15ch;
        }
        .hp-cta p {
          max-width: 36em;
          margin: 0 auto 28px;
          font-size: 1.06rem;
          color: rgba(255, 242, 244, 0.86);
        }
        .hp-cta .hp-cb {
          justify-content: center;
        }
        .hp-cta .hp-orb {
          right: auto;
          left: 50%;
          translate: -50% -50%;
        }

        /* Footer */
        .hp-footer {
          background: #050001;
          border-top: 1px solid rgba(255, 45, 85, 0.2);
          color: #b89fa5;
          padding: 64px 0 32px;
        }
        .hp-fg {
          display: grid;
          grid-template-columns: 1.6fr 1fr 1fr 1fr;
          gap: 36px;
        }
        .hp-footer h4 {
          font-size: 0.95rem;
          color: #fff2f4;
          margin-bottom: 14px;
        }
        .hp-footer ul { list-style: none; padding: 0; margin: 0; }
        .hp-footer li { margin: 8px 0; }
        .hp-footer a, .hp-footer button.hp-foot-link {
          color: #b89fa5;
          font-size: 0.92rem;
          transition: color 0.2s;
          background: none;
          border: none;
          padding: 0;
          cursor: pointer;
          text-decoration: none;
        }
        .hp-footer a:hover, .hp-footer button.hp-foot-link:hover {
          color: #ff4d6d;
        }
        .hp-fb {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 42px;
          padding-top: 22px;
          border-top: 1px solid rgba(255, 45, 85, 0.16);
          font-size: 0.86rem;
        }

        @media (max-width: 960px) {
          .hp-nav-links {
            position: absolute;
            top: calc(100% + 10px);
            left: 0;
            right: 0;
            flex-direction: column;
            gap: 0;
            display: none;
            padding: 10px;
            border-radius: 22px;
            background: #140509;
            border: 1px solid rgba(255, 45, 85, 0.28);
            box-shadow: 0 30px 60px -20px rgba(0, 0, 0, 0.85);
          }
          .hp-nav-links.open { display: flex; }
          .hp-nav-links a { padding: 12px 16px; display: block; }
          .hp-mb { display: flex; }
          .hp-login-btn { display: none; }
          .hp-nav-right { margin-left: auto; }
          .hp-hg, .hp-two { grid-template-columns: 1fr; }
          .hp-bento { grid-template-columns: 1fr; }
          .hp-bc.big { grid-column: auto; }
          .hp-ar { grid-template-columns: 1fr; }
          .hp-fq { columns: 1; }
          .hp-sg, .hp-fg { grid-template-columns: 1fr 1fr; }
        }
        @media (max-width: 760px) {
          .hp-steps { grid-template-columns: 1fr; gap: 30px; }
          .hp-tr { top: 22px; bottom: 22px; left: 21px; right: auto; width: 3px; height: auto; }
          .hp-tr i { transform: scaleY(var(--p, 0)); transform-origin: top; }
          .hp-step { text-align: left; padding-left: 64px; }
          .hp-step .n { position: absolute; left: 0; top: 0; margin: 0; }
        }
      `}</style>

      {/* Top Scroll Progress Bar */}
      <div className="hp-bar" style={{ transform: `scaleX(${scrollProgress})` }} />

      {/* Back to Top Button */}
      <button
        type="button"
        className={`hp-top-btn ${showTopBtn ? 'on' : ''}`}
        aria-label="Back to top"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        <svg className="hp-ring" viewBox="0 0 48 48" aria-hidden="true">
          <circle className="t" cx="24" cy="24" r="21" />
          <circle
            className="p"
            cx="24"
            cy="24"
            r="21"
            style={{ strokeDashoffset: 132 * (1 - Math.min(1, scrollProgress)) }}
          />
        </svg>
        <FontAwesomeIcon icon={faArrowUp} className="hp-top-arrow" />
      </button>

      {/* 3-Zone Floating Pill Navigation */}
      <nav className="hp-nav-pill" aria-label="Main navigation">
        <a href="#home" className="hp-nav-logo">
          <img src={LOGO_SRC} alt="HamroPay logo" />
          <span>
            Hamro<span className="text-[#ff4d6d]">Pay</span>
          </span>
        </a>

        <ul className={`hp-nav-links ${mobileMenuOpen ? 'open' : ''}`}>
          <li><a href="#features" onClick={() => setMobileMenuOpen(false)}>Features</a></li>
          <li><a href="#dashboard" onClick={() => setMobileMenuOpen(false)}>Studio</a></li>
          <li><a href="#calculator" onClick={() => setMobileMenuOpen(false)}>Calculator</a></li>
          <li><a href="#products" onClick={() => setMobileMenuOpen(false)}>Products</a></li>
          <li><a href="#articles" onClick={() => setMobileMenuOpen(false)}>Developers</a></li>
          <li><a href="#faq" onClick={() => setMobileMenuOpen(false)}>FAQ</a></li>
        </ul>

        <div className="hp-nav-right">
          <button
            type="button"
            className="hp-login-btn"
            onClick={() => onOpenAuth('login')}
          >
            Login
          </button>
          <button
            type="button"
            className="hp-btn hp-btn-primary"
            onClick={() => onOpenAuth('signup')}
          >
            <FontAwesomeIcon icon={faBolt} />
            <span>Sign up free</span>
          </button>
        </div>

        <button
          type="button"
          className="hp-mb"
          aria-label="Toggle menu"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
        >
          <FontAwesomeIcon icon={mobileMenuOpen ? faXmark : faBars} />
        </button>
      </nav>

      {/* HERO SECTION WITH INTERACTIVE 3D WEBGL CARD & ORBITAL NETWORK */}
      <header id="home" className="hp-hero">
        <div className="hp-aur" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <div className="hp-gr" aria-hidden="true" />

        <div className="hp-w hp-hg">
          <div>
            <h1>
              <span>
                <b>Accept UPI payments.</b>
              </span>
              <span>
                <b>Sell digital products.</b>
              </span>
            </h1>

            <p className="hp-lead hp-ia" style={{ '--d': '.24s' } as React.CSSProperties}>
              HamroPay is India&apos;s fastest UPI payment gateway and digital store. Create a
              payment link, launch a storefront and settle in under 2 seconds — free to start, zero
              paperwork.
            </p>

            <div className="hp-cb hp-ia" style={{ '--d': '.36s' } as React.CSSProperties}>
              <button
                type="button"
                className="hp-btn hp-btn-primary"
                onClick={() => onOpenAuth('signup')}
              >
                <FontAwesomeIcon icon={faPaperPlane} />
                <span>Start free</span>
              </button>
              <a className="hp-btn hp-btn-glass" href="#dashboard">
                <FontAwesomeIcon icon={faRocket} />
                <span>Try interactive studio</span>
              </a>
            </div>

            <div className="hp-ticks hp-ia" style={{ '--d': '.48s' } as React.CSSProperties}>
              <span>
                <FontAwesomeIcon icon={faCheck} />₹0 a month
              </span>
              <span>
                <FontAwesomeIcon icon={faCheck} />No documents
              </span>
              <span>
                <FontAwesomeIcon icon={faCheck} />Every UPI app
              </span>
              <span>
                <FontAwesomeIcon icon={faCheck} />1,000+ businesses
              </span>
            </div>
          </div>

          {/* Interactive Three.js 3D Hero Stage */}
          <div className="hp-ia" style={{ '--d': '.3s' } as React.CSSProperties}>
            <Hero3DScene
              orderAmount={currentOrder.amount}
              orderId={currentOrder.oid}
              receivedToday={receivedToday}
              externalPaid={isPaid}
            />
          </div>
        </div>

        {/* Live Payments Marquee Ticker */}
        <div className="hp-tk" aria-label="Live recent payments">
          <em>
            <span className="w-2 h-2 rounded-full bg-[#2bf29a]" />
            Live settlements
          </em>
          <div className="hp-tm">
            {[...TICKER_ITEMS, ...TICKER_ITEMS].map(([name, amount], idx) => (
              <span key={idx}>
                <b>{name}</b> received
                <u>₹{amount.toLocaleString('en-IN')}</u>
              </span>
            ))}
          </div>
        </div>
      </header>

      {/* UPI APPS SECTION */}
      <section className="hp-s" id="apps">
        <div className="hp-w hp-two">
          <div>
            <span className="hp-kicker hp-r">
              <FontAwesomeIcon icon={faMobileScreen} />
              <span>UPI apps</span>
            </span>
            <h2 className="hp-r">
              Every UPI app, <span className="hp-se">one link</span>
            </h2>
            <p className="hp-sub hp-r">
              Your customer pays with the app already on their phone. Nothing to install, nothing to
              configure on your side.
            </p>
            <p className="mt-5 text-sm font-semibold text-[#ff9eb1] hp-r">
              Google Pay · PhonePe · Paytm · BHIM · Amazon Pay · CRED
            </p>
          </div>

          {/* 3x2 Crimson Glass UPI Apps Folder */}
          <div className="hp-fold" aria-label="Supported UPI apps">
            <div className="hp-ic">
              <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-lg">
                <svg className="w-7 h-7" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.5a4.7 4.7 0 0 1-2 3.1v2.6h3.2c1.9-1.8 3.1-4.4 3.1-7.5Z" />
                  <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.4l-3.2-2.6c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.9v2.7A10 10 0 0 0 12 22Z" />
                  <path fill="#FBBC05" d="M6.2 13.7a6 6 0 0 1 0-3.4V7.6H2.9a10 10 0 0 0 0 8.8l3.3-2.7Z" />
                  <path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.9 1.5l2.9-2.9A10 10 0 0 0 2.9 7.6l3.3 2.7C7 7.8 9.3 6 12 6Z" />
                </svg>
              </div>
              <span>Google Pay</span>
            </div>

            <div className="hp-ic">
              <div className="w-12 h-12 rounded-2xl bg-[#5f259f] flex items-center justify-center text-white font-black text-xl shadow-lg">
                पे
              </div>
              <span>PhonePe</span>
            </div>

            <div className="hp-ic">
              <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-lg">
                <PaytmIcon className="w-7 h-7" />
              </div>
              <span>Paytm</span>
            </div>

            <div className="hp-ic">
              <div className="w-12 h-12 rounded-2xl bg-[#00733b] flex items-center justify-center shadow-lg">
                <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M5 4l8 8-8 8V4Z" fill="#ff7900" />
                  <path d="M11 4l8 8-8 8V4Z" fill="#ffffff" opacity="0.9" />
                </svg>
              </div>
              <span>BHIM</span>
            </div>

            <div className="hp-ic">
              <div className="w-12 h-12 rounded-2xl bg-[#232f3e] flex items-center justify-center shadow-lg">
                <AmazonPayIcon className="w-7 h-7" />
              </div>
              <span>Amazon Pay</span>
            </div>

            <div className="hp-ic">
              <div className="w-12 h-12 rounded-2xl bg-[#0f1014] border border-white/15 flex items-center justify-center text-white font-extrabold text-[11px] tracking-widest shadow-lg">
                CRED
              </div>
              <span>CRED</span>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES BENTO GRID */}
      <section className="hp-s hp-s-alt" id="features">
        <div className="hp-w">
          <span className="hp-kicker hp-r">
            <FontAwesomeIcon icon={faBolt} />
            <span>Features</span>
          </span>
          <h2 className="hp-r">
            Everything a payment gateway <span className="hp-se">should do</span>
          </h2>

          <div className="hp-bento">
            <div className="hp-bc big hp-r group" onPointerMove={handleBentoPointerMove}>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center h-full">
                <div className="sm:col-span-6">
                  <div className="hp-bi">
                    <FontAwesomeIcon icon={faBolt} />
                  </div>
                  <h3>Instant UPI settlements</h3>
                  <p>
                    Money lands directly in your UPI account in seconds. No T+1 or T+2 delays — full
                    control anytime.
                  </p>
                  <div className="mt-5 inline-flex items-center gap-2.5 text-xs font-bold text-[#2bf29a]">
                    <span className="w-2 h-2 rounded-full bg-[#2bf29a]" />
                    <span>T+0 Direct Settlement · 0% Wait</span>
                  </div>
                </div>
                <div className="sm:col-span-6">
                  <div className="aspect-video w-full rounded-2xl overflow-hidden border border-[rgba(255,45,85,0.28)] bg-[#090204]">
                    <img
                      src={instantUpiImg}
                      alt="Instant UPI settlement energy rings"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div
              className="hp-bc hp-r group flex flex-col justify-between"
              style={{ '--d': '.06s' } as React.CSSProperties}
              onPointerMove={handleBentoPointerMove}
            >
              <div className="aspect-[4/3] max-h-[148px] w-full rounded-2xl overflow-hidden border border-[rgba(255,45,85,0.22)] bg-[#090204] mb-4">
                <img
                  src={beautifulCheckoutImg}
                  alt="Layered frosted glass checkout themes"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <div className="hp-bi !mb-0 !w-9 !h-9 !rounded-xl !text-sm shrink-0">
                    <FontAwesomeIcon icon={faPalette} />
                  </div>
                  <h3 className="!mb-0">Beautiful checkout</h3>
                </div>
                <p>5+ premium payment page themes that match your brand, included free.</p>
              </div>
            </div>

            <div
              className="hp-bc hp-r group flex flex-col justify-between"
              onPointerMove={handleBentoPointerMove}
            >
              <div className="aspect-[4/3] max-h-[148px] w-full rounded-2xl overflow-hidden border border-[rgba(255,45,85,0.22)] bg-[#090204] mb-4">
                <img
                  src={builtinStorefrontImg}
                  alt="Digital storefront glass pavilion"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <div className="hp-bi !mb-0 !w-9 !h-9 !rounded-xl !text-sm shrink-0">
                    <FontAwesomeIcon icon={faStore} />
                  </div>
                  <h3 className="!mb-0">Built-in storefront</h3>
                </div>
                <p>Open a customizable store on your own link with instant digital delivery.</p>
              </div>
            </div>

            <div
              className="hp-bc big hp-r"
              style={{ '--d': '.06s' } as React.CSSProperties}
              onPointerMove={handleBentoPointerMove}
            >
              <div className="hp-bi">
                <FontAwesomeIcon icon={faCode} />
              </div>
              <h3>Developer-friendly API</h3>
              <p>Create orders, check status and receive webhooks from your own site.</p>
              <pre>
                {`POST /api/create-order\n{ `}
                <b>&quot;amount&quot;</b>
                {`: 499, `}
                <b>&quot;order_id&quot;</b>
                {`: "HP-1042" }`}
              </pre>
            </div>

            <div
              className="hp-bc hp-r group flex flex-col justify-between"
              onPointerMove={handleBentoPointerMove}
            >
              <div className="aspect-[4/3] max-h-[148px] w-full rounded-2xl overflow-hidden border border-[rgba(255,45,85,0.22)] bg-[#090204] mb-4">
                <img
                  src={secureVaultImg}
                  alt="Encrypted UPI security shield"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <div className="hp-bi !mb-0 !w-9 !h-9 !rounded-xl !text-sm shrink-0">
                    <FontAwesomeIcon icon={faShieldHalved} />
                  </div>
                  <h3 className="!mb-0">Secure and reliable</h3>
                </div>
                <p>Encrypted UPI transactions, automated UTR checks and a 99.9% uptime SLA.</p>
              </div>
            </div>

            <div
              className="hp-bc hp-r"
              style={{ '--d': '.06s' } as React.CSSProperties}
              onPointerMove={handleBentoPointerMove}
            >
              <div className="hp-bi">
                <FontAwesomeIcon icon={faLink} />
              </div>
              <h3>Payment links</h3>
              <p>Share on WhatsApp, Instagram or your website and get paid in seconds.</p>
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE WORKSPACE & CHECKOUT STUDIO */}
      <section className="hp-s" id="dashboard">
        <div className="hp-w">
          <div className="mb-10">
            <span className="hp-kicker hp-r">
              <FontAwesomeIcon icon={faChartLine} />
              <span>Interactive studio</span>
            </span>
            <h2 className="hp-r">
              Preview every surface <span className="hp-se">live</span>
            </h2>
            <p className="hp-sub hp-r">
              Switch between checkout themes, digital product delivery, and developer API orders —
              test a simulated UPI payment right here.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Tab Switcher */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              {STUDIO_TABS.map((tab) => {
                const isActive = studioTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setStudioTab(tab.id);
                      setStudioSimPaid(false);
                      setStudioUnlocked(false);
                    }}
                    className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer flex items-start gap-4 ${
                      isActive
                        ? 'bg-[#19050a] border-[#ff1e4b] shadow-[0_14px_34px_-16px_rgba(255,30,75,0.65)]'
                        : 'bg-[#0e0306] border-[rgba(255,45,85,0.18)] hover:border-[rgba(255,45,85,0.38)]'
                    }`}
                  >
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-base"
                      style={{
                        background: `${tab.accent}22`,
                        color: tab.accent,
                        border: `1px solid ${tab.accent}44`,
                      }}
                    >
                      <FontAwesomeIcon icon={tab.icon} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white text-sm sm:text-base">{tab.title}</span>
                        <span className="text-[11px] font-bold text-[#c2a7ad]">{tab.badge}</span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#a98c93] mt-1 leading-relaxed">
                        {tab.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Interactive Live Device Preview */}
            <div className="lg:col-span-7 rounded-3xl bg-[#110307] border border-[rgba(255,45,85,0.28)] p-6 sm:p-8 flex flex-col justify-between shadow-2xl">
              {(studioTab === 'crimson' || studioTab === 'obsidian') && (
                <div className="h-full flex flex-col justify-between gap-6">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-sm text-white"
                        style={{
                          background:
                            studioTab === 'crimson'
                              ? 'linear-gradient(135deg,#ff1e4b,#a80028)'
                              : '#1e2028',
                        }}
                      >
                        HP
                      </div>
                      <div>
                        <div className="text-sm font-bold text-white">HamroPay Merchant</div>
                        <div className="text-xs text-[#a98c93]">Order HP-89420</div>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-bold ${
                        studioSimPaid ? 'text-[#2bf29a]' : 'text-[#ffb834]'
                      }`}
                    >
                      {studioSimPaid ? 'Settled · UTR Verified' : 'Awaiting UPI'}
                    </span>
                  </div>

                  <div
                    className={`rounded-2xl p-6 border ${
                      studioTab === 'crimson'
                        ? 'bg-gradient-to-br from-[#2d0611] to-[#0f0206] border-[rgba(255,45,85,0.35)]'
                        : 'bg-[#09090d] border-white/15'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#c2a7ad]">Amount payable</div>
                    <div className="text-3xl sm:text-4xl font-extrabold text-white mt-1 tabular-nums">
                      ₹1,499.00
                    </div>

                    {studioSimPaid ? (
                      <div className="mt-5 p-4 rounded-xl bg-[#09291b] border border-[#2bf29a]/40 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#2bf29a] text-[#041b11] flex items-center justify-center shrink-0">
                          <FontAwesomeIcon icon={faCheck} />
                        </div>
                        <div>
                          <div className="text-sm font-extrabold text-white">
                            Payment verified in 1.8s
                          </div>
                          <div className="text-xs text-[#a7f3d0] font-mono">
                            UTR 432910948211 · T+0 Settled
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-black/40 border border-white/10">
                        <div>
                          <div className="text-sm font-bold text-white">Instant UPI Checkout</div>
                          <div className="text-xs text-[#a98c93] mt-0.5">
                            Works with GPay, PhonePe, Paytm, BHIM &amp; CRED
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setStudioSimPaid(true)}
                          className="hp-btn hp-btn-primary text-xs px-4 py-2 min-h-[40px]"
                        >
                          <FontAwesomeIcon icon={faBolt} />
                          <span>Simulate UPI Pay</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#a98c93]">
                    <span>
                      Theme: {studioTab === 'crimson' ? 'Crimson Signature' : 'Obsidian Dark'}
                    </span>
                    {studioSimPaid && (
                      <button
                        type="button"
                        onClick={() => setStudioSimPaid(false)}
                        className="text-[#ff6b88] font-bold hover:underline cursor-pointer"
                      >
                        Reset demo
                      </button>
                    )}
                  </div>
                </div>
              )}

              {studioTab === 'store' && (
                <div className="h-full flex flex-col justify-between gap-6">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <div>
                      <div className="text-sm font-bold text-white">hamropay.in/s/arjun-studio</div>
                      <div className="text-xs text-[#a98c93]">Digital Storefront Preview</div>
                    </div>
                    <span className="text-xs font-bold text-[#2bf29a]">Auto Delivery On</span>
                  </div>

                  <div className="rounded-2xl bg-[#18050b] border border-[rgba(255,45,85,0.28)] p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#ff1e4b] to-[#7c0622] flex items-center justify-center text-white text-2xl shrink-0">
                        <FontAwesomeIcon icon={faBook} />
                      </div>
                      <div>
                        <div className="text-base font-extrabold text-white">
                          Growth Playbook eBook
                        </div>
                        <div className="text-xs text-[#c2a7ad] mt-1">
                          PDF · 120 pages · Instant private file link
                        </div>
                        <div className="text-lg font-extrabold text-[#2bf29a] mt-1 tabular-nums">
                          ₹199.00
                        </div>
                      </div>
                    </div>

                    {studioUnlocked ? (
                      <button
                        type="button"
                        onClick={() => setStudioUnlocked(false)}
                        className="hp-btn bg-[#2bf29a] text-[#052014] text-xs px-4 py-2 min-h-[42px]"
                      >
                        <FontAwesomeIcon icon={faDownload} />
                        <span>Download Unlocked</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setStudioUnlocked(true)}
                        className="hp-btn hp-btn-primary text-xs px-4 py-2 min-h-[42px]"
                      >
                        <FontAwesomeIcon icon={faLock} />
                        <span>Unlock Demo File</span>
                      </button>
                    )}
                  </div>

                  <div className="text-xs text-[#a98c93]">
                    Customers receive the private download link immediately after UPI verification.
                  </div>
                </div>
              )}

              {studioTab === 'api' && (
                <div className="h-full flex flex-col justify-between gap-5">
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <div>
                      <div className="text-sm font-bold text-white">Hamro API · Order Endpoint</div>
                      <div className="text-xs text-[#a98c93]">Node.js · PHP · HTML · Python</div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyApi}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-white cursor-pointer"
                    >
                      <FontAwesomeIcon icon={copiedApi ? faCheck : faCopy} />
                      <span>{copiedApi ? 'Copied' : 'Copy cURL'}</span>
                    </button>
                  </div>

                  <pre className="p-4 rounded-2xl bg-[#070103] border border-[rgba(255,45,85,0.24)] text-xs leading-relaxed text-[#ffd6de] font-mono overflow-x-auto">
{`POST https://api.hamropay.in/v1/orders
{
  "amount": 1499,
  "order_id": "HP-1042",
  "customer_email": "buyer@example.com"
}

// 200 OK (18ms)
{
  "status": "created",
  "payment_url": "https://hamropay.in/pay/HP-1042"
}`}
                  </pre>

                  <div className="flex items-center justify-between text-xs text-[#a98c93]">
                    <span>HMAC-SHA256 webhook verification built in</span>
                    <button
                      type="button"
                      onClick={() => onOpenAuth('signup')}
                      className="text-[#ff4d6d] font-bold hover:underline cursor-pointer"
                    >
                      Get API Key →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* NEW INTERACTIVE SAVINGS & PAYOUT CALCULATOR */}
      <section className="hp-s hp-s-alt" id="calculator">
        <div className="hp-w">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div>
                <span className="hp-kicker hp-r">
                  <FontAwesomeIcon icon={faCalculator} />
                  <span>Savings calculator</span>
                </span>
                <h2 className="hp-r">
                  Keep more of every <span className="hp-se">rupee</span>
                </h2>
                <p className="hp-sub hp-r">
                  Estimate how much you save every month by switching from 2% MDR payment gateways
                  to HamroPay&apos;s direct UPI architecture.
                </p>
              </div>

              {/* Volume Slider */}
              <div className="p-5 rounded-2xl bg-[#130408] border border-[rgba(255,45,85,0.22)] space-y-3">
                <div className="flex items-center justify-between">
                  <label htmlFor="hp-vol-range" className="text-sm font-bold text-white">
                    Monthly UPI Volume
                  </label>
                  <span className="text-xl font-extrabold text-[#ff4d6d] tabular-nums">
                    ₹{monthlyVolume.toLocaleString('en-IN')}
                  </span>
                </div>
                <input
                  id="hp-vol-range"
                  type="range"
                  min={10000}
                  max={1000000}
                  step={10000}
                  value={monthlyVolume}
                  onChange={(e) => setMonthlyVolume(Number(e.target.value))}
                  className="hp-range"
                />
                <div className="flex justify-between text-[11px] font-semibold text-[#a3888e] tabular-nums">
                  <span>₹10,000</span>
                  <span>₹5,00,000</span>
                  <span>₹10,00,000</span>
                </div>
              </div>

              {/* Avg Ticket + Plan Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#130408] border border-[rgba(255,45,85,0.22)]">
                  <div className="text-xs font-bold text-[#c2a7ad] mb-2.5">Average Order Value</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[199, 499, 999, 2499].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setAvgOrderVal(val)}
                        className={`py-2 rounded-xl text-xs font-bold tabular-nums cursor-pointer transition-colors ${
                          avgOrderVal === val
                            ? 'bg-[#ff1e4b] text-white'
                            : 'bg-white/5 text-[#d4b8be] hover:bg-white/10'
                        }`}
                      >
                        ₹{val.toLocaleString('en-IN')}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#130408] border border-[rgba(255,45,85,0.22)]">
                  <div className="text-xs font-bold text-[#c2a7ad] mb-2.5">HamroPay Plan</div>
                  <div className="flex flex-col gap-1.5">
                    {PLAN_TIERS.map((tier) => (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setSelectedPlan(tier.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold text-left flex items-center justify-between cursor-pointer transition-colors ${
                          selectedPlan === tier.id
                            ? 'bg-[#ff1e4b] text-white'
                            : 'bg-white/5 text-[#d4b8be] hover:bg-white/10'
                        }`}
                      >
                        <span>{tier.name}</span>
                        <span className="tabular-nums">
                          {tier.monthlyCost === 0 ? '₹0' : `₹${tier.monthlyCost}/mo`}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Results Card */}
            <div className="lg:col-span-6">
              <div className="rounded-3xl bg-gradient-to-br from-[#23060e] to-[#0a0204] border border-[rgba(255,45,85,0.34)] p-7 sm:p-8 shadow-2xl space-y-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#ff8ca3]">
                    Estimated Annual Savings
                  </span>
                  <span className="text-xs font-semibold text-[#c2a7ad]">vs 2% MDR gateways</span>
                </div>

                <div className="text-4xl sm:text-5xl font-extrabold text-[#2bf29a] tabular-nums tracking-tight">
                  ₹{annualSavings.toLocaleString('en-IN')}
                  <span className="text-base font-bold text-[#a7f3d0] ml-2">/ year</span>
                </div>

                <div className="space-y-3 pt-2 border-t border-white/10 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#c2a7ad]">Estimated monthly orders</span>
                    <span className="font-bold text-white tabular-nums">
                      ~{estTxCount.toLocaleString('en-IN')} txns
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#c2a7ad]">Typical 2% gateway fees</span>
                    <span className="font-bold text-[#ff6b88] tabular-nums">
                      ₹{legacyGatewayFee.toLocaleString('en-IN')}/mo
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#c2a7ad]">HamroPay ({activePlanObj.name})</span>
                    <span className="font-bold text-[#2bf29a] tabular-nums">
                      ₹{hamroMonthlyCost.toLocaleString('en-IN')}/mo
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-white/10">
                    <span className="font-bold text-white">Net monthly savings</span>
                    <span className="font-extrabold text-[#ffb834] tabular-nums">
                      ₹{monthlySavings.toLocaleString('en-IN')}/mo
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="w-full hp-btn hp-btn-primary"
                >
                  <FontAwesomeIcon icon={faBolt} />
                  <span>Start with {activePlanObj.name} Plan</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DIGITAL PRODUCTS RAIL */}
      <section className="hp-s" id="products">
        <div className="hp-w">
          <h2 className="hp-r">Sell digital products from one link</h2>
          <p className="hp-sub hp-r">
            eBooks, courses, templates, software. Tap any product to preview how it looks in your
            HamroPay store.
          </p>
        </div>

        <div className="hp-rail">
          <div className="hp-belt">
            {[...PRODUCTS, ...PRODUCTS].map((prod, idx) => (
              <button
                key={idx}
                type="button"
                className="hp-pl"
                style={{ '--c': prod.color } as React.CSSProperties}
                onClick={() => setSelectedProduct(prod)}
              >
                <span className="hp-pm">
                  <FontAwesomeIcon icon={prod.icon} />
                </span>
                <b>{prod.name}</b>
                <em>{prod.price}</em>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Product Preview Modal */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-[#140509] border border-[rgba(255,45,85,0.35)] p-7 shadow-2xl space-y-5 text-[#fff2f4]"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h3 className="text-2xl font-extrabold">
                {selectedProduct.name} ·{' '}
                <span style={{ color: selectedProduct.color }}>{selectedProduct.price}</span>
              </h3>
              <p className="mt-2 text-sm text-[#c2a7ad] leading-relaxed">{selectedProduct.desc}</p>
            </div>

            <div className="text-xs font-semibold text-[#ff9eb1] border-t border-white/10 pt-3">
              {selectedProduct.meta}
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                className="hp-btn hp-btn-primary"
                onClick={() => {
                  setSelectedProduct(null);
                  onOpenAuth('signup');
                }}
              >
                Create a link like this
              </button>
              <button
                type="button"
                className="hp-btn hp-btn-glass"
                onClick={() => setSelectedProduct(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HOW IT WORKS */}
      <section className="hp-s hp-s-alt" id="how">
        <div className="hp-w">
          <span className="hp-kicker hp-r">
            <FontAwesomeIcon icon={faRocket} />
            <span>How it works</span>
          </span>
          <h2 className="hp-r">
            Live in under <span className="hp-se">five minutes</span>
          </h2>

          <div
            ref={stepsRef}
            className="hp-steps"
            style={{ '--p': stepsProgress } as React.CSSProperties}
          >
            <div className="hp-tr">
              <i />
            </div>

            {[
              { n: 1, title: 'Sign up free', sub: 'No documents required.' },
              { n: 2, title: 'Create a link or store', sub: 'Set up a payment link or sell a product.' },
              { n: 3, title: 'Share it anywhere', sub: 'WhatsApp, Instagram or your site.' },
              { n: 4, title: 'Get paid instantly', sub: 'Direct UPI settlement, zero delays.' },
            ].map((st, idx) => (
              <div
                key={st.n}
                className={`hp-step ${stepsProgress >= idx / 3 - 0.04 ? 'on' : ''}`}
              >
                <div className="n">{st.n}</div>
                <h3>{st.title}</h3>
                <p className="text-sm text-[#c2a7ad]">{st.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* STATS BAND */}
      <section ref={statsRef} className="hp-s hp-st">
        <OrbitRings
          cfg={[
            [150, 30, 4],
            [190, 40, 3.6],
            [230, 52, 3.2],
            [266, 62, 2.8],
            [294, 74, 2.4],
          ]}
        />
        <div className="hp-w hp-sg">
          <div>
            <b>₹{statVals.vol} Lakh+</b>
            <span>Processed monthly</span>
          </div>
          <div>
            <b>{statVals.biz.toLocaleString('en-IN')}+</b>
            <span>Active businesses</span>
          </div>
          <div>
            <b>{statVals.up.toFixed(1)}%</b>
            <span>Uptime SLA</span>
          </div>
          <div>
            <b>{statVals.ref}%</b>
            <span>Referral cashback</span>
          </div>
        </div>
      </section>

      {/* REFERRAL SECTION */}
      <section className="hp-s">
        <div className="hp-w hp-two">
          <div>
            <h2 className="hp-r">Invite a business, earn cashback</h2>
            <p className="hp-sub hp-r">
              Every business you refer to HamroPay earns you 25% cashback. Share your referral link
              from the dashboard and watch your Hamro Credits grow.
            </p>
            <div className="hp-cb hp-r" style={{ marginTop: '24px' }}>
              <button
                type="button"
                className="hp-btn hp-btn-primary"
                onClick={() => onOpenAuth('signup')}
              >
                <FontAwesomeIcon icon={faGift} />
                <span>Get my referral link</span>
              </button>
            </div>
          </div>

          <div ref={referralCardRef} className="hp-rc hp-r">
            <OrbitRings
              center={200}
              className="hp-rd"
              cfg={[
                [90, 14, 3],
                [130, 20, 3],
                [170, 28, 2.6],
              ]}
            />
            <b className="hp-rn">{refCashVal}%</b>
            <h3 className="text-2xl font-extrabold text-white mt-1 mb-2">Referral cashback</h3>
            <p className="text-sm text-[#d4b8be]">
              Credited straight to your HamroPay wallet. No cap on how many businesses you invite.
            </p>
          </div>
        </div>
      </section>

      {/* GUIDES / ARTICLES */}
      <section className="hp-s hp-s-alt" id="articles">
        <div className="hp-w">
          <h2 className="hp-r">Guides to the HamroPay gateway</h2>
          <div className="hp-ar">
            {ARTICLES.map((art) => (
              <article key={art.title}>
                <small>{art.tag}</small>
                <h3>{art.title}</h3>
                <p>{art.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ + CLEAN TEXT TOPICS */}
      <section className="hp-s" id="faq">
        <div className="hp-w">
          <span className="hp-kicker hp-r">
            <FontAwesomeIcon icon={faCircleQuestion} />
            <span>FAQ</span>
          </span>
          <h2 className="hp-r">
            Questions, <span className="hp-se">answered</span>
          </h2>

          <div className="hp-fq">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className={`hp-q ${isOpen ? 'open' : ''}`}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                  >
                    <span>{item.q}</span>
                    <span className="hp-qi">
                      <FontAwesomeIcon icon={faPlus} />
                    </span>
                  </button>
                  <div className="hp-qa">
                    <p>{item.a}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="mt-10 text-center text-xs text-[#9c7e85] max-w-3xl mx-auto leading-relaxed">
            {POPULAR_TOPICS.join(' · ')}
          </p>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="hp-cta">
        <OrbitRings
          cfg={[
            [150, 30, 4],
            [190, 40, 3.6],
            [230, 52, 3.2],
            [266, 62, 2.8],
            [294, 74, 2.4],
          ]}
        />
        <div className="hp-w relative">
          <h2 className="hp-r">Ready to accept UPI payments?</h2>
          <p>
            Join 1,000+ businesses using HamroPay to collect payments instantly and sell digital
            products — free to start.
          </p>
          <div className="hp-cb">
            <button
              type="button"
              className="hp-btn hp-btn-primary"
              onClick={() => onOpenAuth('signup')}
            >
              <FontAwesomeIcon icon={faRocket} />
              <span>Start for ₹0/month</span>
            </button>
            <button
              type="button"
              className="hp-btn hp-btn-glass"
              onClick={() => onOpenAuth('login')}
            >
              <span>Log in to Dashboard</span>
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="hp-footer">
        <div className="hp-w">
          <div className="hp-fg">
            <div>
              <a href="#home" className="hp-nav-logo mb-3">
                <img src={LOGO_SRC} alt="HamroPay logo" />
                <span>
                  Hamro<span className="text-[#ff4d6d]">Pay</span>
                </span>
              </a>
              <p className="max-w-[32ch] text-sm text-[#b89fa5]">
                UPI payment gateway and digital storefront. Payment links, instant settlement, free
                to start.
              </p>
            </div>

            <div>
              <h4>Product</h4>
              <ul>
                <li><a href="#features">Features</a></li>
                <li><a href="#dashboard">Interactive Studio</a></li>
                <li><a href="#calculator">Calculator</a></li>
                <li><a href="#products">Products</a></li>
              </ul>
            </div>

            <div>
              <h4>Developers</h4>
              <ul>
                <li><a href="#articles">Developer Portal</a></li>
                <li><a href="#articles">Hamro API Docs</a></li>
                <li>
                  <button
                    type="button"
                    className="hp-foot-link"
                    onClick={() => onOpenAuth('login')}
                  >
                    Support Desk
                  </button>
                </li>
                <li><a href="#faq">FAQ</a></li>
              </ul>
            </div>

            <div>
              <h4>Company</h4>
              <ul>
                <li>
                  <button
                    type="button"
                    className="hp-foot-link"
                    onClick={() => onOpenAuth('login')}
                  >
                    Login
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="hp-foot-link"
                    onClick={() => onOpenAuth('signup')}
                  >
                    Sign up free
                  </button>
                </li>
                <li><a href="#faq">Privacy &amp; Security</a></li>
                <li><a href="#articles">Terms &amp; Guides</a></li>
              </ul>
            </div>
          </div>

          <div className="hp-fb">
            <span>© 2026 HamroPay. All rights reserved.</span>
            <span>Built for creators &amp; businesses.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
