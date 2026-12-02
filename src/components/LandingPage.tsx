import React, { useState, useEffect, useRef, useMemo } from 'react';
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
} from '@fortawesome/free-solid-svg-icons';
import { PaytmIcon, AmazonPayIcon } from './BrandIcons';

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
    chips: ['PDF', '120 pages', 'Instant download'],
  },
  {
    name: 'Reels Masterclass',
    price: '₹999',
    color: '#ff4d6d',
    icon: faCirclePlay,
    desc: '12 video lessons on shooting, editing and selling with short videos.',
    chips: ['12 videos', 'Lifetime access', 'Certificate'],
  },
  {
    name: 'Notion Business Kit',
    price: '₹349',
    color: '#60a5fa',
    icon: faTableCells,
    desc: 'Ready-to-use dashboards for clients, invoices and content planning.',
    chips: ['Notion', '20 templates', 'Free updates'],
  },
  {
    name: 'Invoice Maker Pro',
    price: '₹1,499',
    color: '#ffb834',
    icon: faLaptopCode,
    desc: 'Desktop app that turns orders into GST-ready invoices in one click.',
    chips: ['Windows', 'Mac', '1 year updates'],
  },
  {
    name: 'Photo Preset Pack',
    price: '₹249',
    color: '#c084fc',
    icon: faSliders,
    desc: '30 mobile and desktop presets for warm, clean, high-contrast photos.',
    chips: ['30 presets', 'Mobile', 'Desktop'],
  },
  {
    name: 'Lo-fi Beat Pack',
    price: '₹399',
    color: '#22d3ee',
    icon: faMusic,
    desc: '25 royalty-free lo-fi loops for reels, streams and podcasts.',
    chips: ['25 loops', 'WAV', 'Royalty-free'],
  },
];

const DECK_CARDS = [
  {
    title: 'Dashboard analytics',
    icon: faChartLine,
    badge: 'Live Overview',
    metric: '₹84,250.00',
    sub: '+24.8% settled this week',
    accent: '#ff1e4b',
  },
  {
    title: 'Checkout · Crimson',
    icon: faPalette,
    badge: 'Theme 01',
    metric: '₹1,499.00',
    sub: 'Custom brand checkout link',
    accent: '#ff4d6d',
  },
  {
    title: 'Checkout · Obsidian',
    icon: faMoon,
    badge: 'Theme 02',
    metric: '₹2,999.00',
    sub: 'Dark glass QR experience',
    accent: '#ffb834',
  },
  {
    title: 'Store · Boutique',
    icon: faStore,
    badge: 'Storefront',
    metric: '18 Products',
    sub: 'Instant digital delivery',
    accent: '#2bf29a',
  },
  {
    title: 'Store · Market',
    icon: faStore,
    badge: 'Storefront',
    metric: '42 Orders',
    sub: 'Zero-code catalog grid',
    accent: '#60a5fa',
  },
  {
    title: 'Developer portal',
    icon: faCode,
    badge: 'Hamro API',
    metric: 'POST /orders',
    sub: 'Webhooks & REST SDKs',
    accent: '#a78bfa',
  },
];

const ARTICLES = [
  {
    tag: 'HamroPay Gateway',
    title: 'HamroPay Gateway: The Basics',
    body: 'The HamroPay gateway is a UPI payment gateway and digital store rolled into one dashboard. Instead of juggling a separate payment processor, storefront, and payout system, you create a payment link inside HamroPay, share it with your customer, and HamroPay handles the UPI charge, the receipt, and instant settlement — all from a single account, free to start.',
  },
  {
    tag: 'HamroPay UPI Gateway',
    title: 'How the HamroPay UPI Gateway Handles Payments',
    body: 'The HamroPay UPI gateway works with every major UPI app — Google Pay, PhonePe, Paytm, BHIM, Amazon Pay, and CRED — so your customer pays with whichever app they already have open. Behind the scenes, HamroPay verifies the payment in real time and updates your order status automatically.',
  },
  {
    tag: 'HamroPay Payment Gateway',
    title: 'HamroPay Payment Gateway for Digital Products',
    body: 'Selling an eBook, a course, a template pack, or software? HamroPay lets you attach a product with private delivery links to a payment link or storefront and pick from 5+ premium themes for the checkout page. Share one link on WhatsApp, Instagram, or your website and deliver access automatically.',
  },
  {
    tag: '0 Rupee Gateway',
    title: 'Best Payment Gateway at 0 Rupee',
    body: "Most payment gateways charge a monthly fee or ask for lengthy business paperwork before you can accept a single rupee. HamroPay flips that: it's usable at ₹0 a month, with no setup cost and no document requirement, making it effortless for creators and small businesses to get started.",
  },
  {
    tag: 'Getting Started',
    title: 'Getting Started with HamroPay',
    body: 'Getting started with HamroPay takes under five minutes — sign up, connect your cashier UPI, and your dashboard is ready to create payment links or product pages with zero waiting period before accepting your first payment.',
  },
  {
    tag: 'HamroPay Integration',
    title: 'HamroPay Integration Using the Hamro API',
    body: 'For developers who want HamroPay integration inside their own website or app, the Hamro API exposes endpoints to create an order, check its status, and receive webhook notifications when a payment completes, complete with ready-to-use guides for HTML, PHP, and Node.js.',
  },
  {
    tag: 'Free Gateway',
    title: 'HamroPay Free Gateway Plan, Explained',
    body: "The HamroPay free gateway plan includes payment links, all UPI apps support, and premium payment page themes — no forced upgrade. Run a real business from day one and scale smoothly as your transaction volume grows.",
  },
];

const FAQS = [
  {
    q: 'What is HamroPay?',
    a: 'HamroPay is a UPI payment gateway and digital product selling platform built for businesses and solo creators. You can create payment links, accept UPI payments from any app, and sell digital products online — all without writing a single line of code.',
  },
  {
    q: 'Is the HamroPay UPI gateway really free to start?',
    a: "Yes. You can start using the HamroPay UPI gateway for ₹0 per month. There's no setup fee and no hidden charges — you get payment links, all UPI apps support, and 5+ premium payment page themes right from the free plan.",
  },
  {
    q: 'Which UPI apps work with the HamroPay payment gateway?',
    a: 'The HamroPay payment gateway supports every major UPI app, including Google Pay, PhonePe, Paytm, BHIM UPI, Amazon Pay, and CRED. Customers pay using whichever app they already have installed.',
  },
  {
    q: 'Can I create a payment link for my digital product?',
    a: 'Yes. HamroPay lets you generate a payment link for any digital product — eBooks, courses, templates, or software — in seconds. Share the link on WhatsApp, Instagram, or your own website and get paid instantly.',
  },
  {
    q: 'Do I need documents to start collecting payments?',
    a: 'No. HamroPay is built for instant onboarding, so you can sign up and start collecting payments without submitting documents — ideal for creators and fast-moving merchants.',
  },
  {
    q: 'Can I use HamroPay as a digital store?',
    a: "Absolutely. HamroPay's Store Portal gives you a dedicated storefront link — add your products, customize your storefront layout and theme live, and let customers browse and pay seamlessly.",
  },
  {
    q: 'Does HamroPay have a Developer Portal or API?',
    a: 'Yes. The HamroPay Developer Portal gives you the Hamro API to create orders and check payment status directly from your own website or app — with ready-to-use guides for HTML, PHP, and Node.js.',
  },
  {
    q: 'How many businesses use HamroPay?',
    a: 'HamroPay is trusted by 1,000+ businesses across India, processing over ₹1,00,000 in transactions every month through its UPI payment gateway.',
  },
  {
    q: 'Is the HamroPay payment gateway safe and secure?',
    a: 'Yes. HamroPay uses secure, encrypted UPI transactions and monitors payment links and orders to prevent fraud. Funds settle directly into your connected UPI account with full history in your dashboard.',
  },
  {
    q: 'How can I contact HamroPay support?',
    a: 'You can reach HamroPay support anytime via email or the in-built Support Desk inside your HamroPay dashboard — our team replies quickly without long ticket queues.',
  },
  {
    q: 'What is the HamroPay gateway used for?',
    a: 'HamroPay is used to accept UPI payments and sell digital products online. Businesses and solo creators use it to generate payment links, share them anywhere, and get paid instantly without building a custom checkout.',
  },
  {
    q: 'How does the HamroPay UPI gateway work?',
    a: 'Sign up for free, connect your UPI cashier, create a payment link or store product, and share it with your customer. When they pay via any UPI app, HamroPay confirms the UTR automatically in real time.',
  },
  {
    q: 'Is there really a best payment gateway at 0 rupee?',
    a: 'Yes — HamroPay is built to be usable at ₹0 per month with no setup fee, letting new creators and businesses start accepting UPI payments with zero upfront cost.',
  },
  {
    q: 'How do I complete HamroPay integration on my website?',
    a: 'HamroPay integration uses the Hamro API from your Developer Portal. Generate an API key, call the create-order endpoint from your backend, and poll or listen via webhook for instant confirmation.',
  },
  {
    q: 'What makes HamroPay different from other UPI gateways?',
    a: 'HamroPay combines a direct UPI payment gateway with a customizable digital storefront, instant digital product delivery links, 5+ checkout themes, Hamro Credits, and a referral cashback program in one workspace.',
  },
  {
    q: 'Can I use HamroPay as a free gateway with no charges?',
    a: 'Yes. The HamroPay free plan has no monthly subscription charge and includes payment links, UPI acceptance, and custom checkout styling from day one.',
  },
];

const POPULAR_TAGS = [
  'HamroPay gateway',
  'HamroPay UPI gateway',
  'HamroPay payment gateway',
  'Best payment gateway at 0 rupee',
  'HamroPay',
  'HamroPay integration',
  'HamroPay free gateway',
  'HamroPay login',
  'HamroPay payment link',
  'HamroPay API',
  'Hamro Credits',
  'UPI payment gateway India',
  'Free UPI gateway for website',
  'HamroPay sign up',
  'Accept UPI payments online',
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

  // Hero payment loop state
  const [heroReady, setHeroReady] = useState(false);
  const [orderIdx, setOrderIdx] = useState(0);
  const [isPaid, setIsPaid] = useState(false);
  const [receivedToday, setReceivedToday] = useState(0);

  // Selected product dialog
  const [selectedProduct, setSelectedProduct] = useState<(typeof PRODUCTS)[number] | null>(null);

  // FAQ state
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // Deck scroll state
  const [deckProgress, setDeckProgress] = useState(0);
  const [stepsProgress, setStepsProgress] = useState(0);

  // Counters animation trigger
  const [statsVisible, setStatsVisible] = useState(false);
  const [refVisible, setRefVisible] = useState(false);
  const [statVals, setStatVals] = useState({ vol: 0, biz: 0, up: 0, ref: 0 });
  const [refCashVal, setRefCashVal] = useState(0);

  const heroRef = useRef<HTMLElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const deckWrapRef = useRef<HTMLElement>(null);
  const stepsRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLElement>(null);
  const referralCardRef = useRef<HTMLDivElement>(null);

  // Deterministic QR pattern matching reference
  const qrRects = useMemo(() => {
    let s = 7;
    const rects: Array<{ x: number; y: number }> = [];
    const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const inFinder = (x: number, y: number) =>
      (x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16);
    for (let y = 0; y < 25; y++) {
      for (let x = 0; x < 25; x++) {
        if (inFinder(x, y)) continue;
        if (rand() > 0.52) rects.push({ x, y });
      }
    }
    return rects;
  }, []);

  // Intro & live payment loop
  useEffect(() => {
    const enterTimer = window.setTimeout(() => setHeroReady(true), 80);
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      setIsPaid(true);
      setReceivedToday(1499);
      return () => window.clearTimeout(enterTimer);
    }

    let idx = 0;
    let total = 0;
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
          const p = Math.min(1, (t - t0) / 900);
          const v = Math.round(start + (target - start) * (1 - Math.pow(1 - p, 3)));
          setReceivedToday(v);
          if (p < 1) requestAnimationFrame(anim);
        };
        requestAnimationFrame(anim);
      }, 2700);

      loopTimer = window.setTimeout(runCycle, 5800);
    };

    const startTimer = window.setTimeout(runCycle, 850);

    return () => {
      window.clearTimeout(enterTimer);
      window.clearTimeout(startTimer);
      window.clearTimeout(paidTimer);
      window.clearTimeout(loopTimer);
    };
  }, []);

  // Scroll listeners (progress bar, back-to-top, sticky deck, steps progress)
  useEffect(() => {
    const onScroll = () => {
      const docHeight = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const p = Math.min(1, Math.max(0, window.scrollY / docHeight));
      setScrollProgress(p);
      setShowTopBtn(window.scrollY > 560);

      if (deckWrapRef.current) {
        const r = deckWrapRef.current.getBoundingClientRect();
        const denom = Math.max(1, r.height - window.innerHeight);
        const dp = Math.min(0.999, Math.max(0, -r.top / denom)) * DECK_CARDS.length;
        setDeckProgress(dp);
      }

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
              const p = Math.min(1, (t - t0) / 1400);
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
              const p = Math.min(1, (t - t0) / 1300);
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

  // Hero 3D tilt pointer tracking
  const handleHeroPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!heroRef.current || !tiltRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = heroRef.current.getBoundingClientRect();
    const ry = ((e.clientX - r.left) / r.width - 0.6) * 16;
    const rx = (0.5 - (e.clientY - r.top) / r.height) * 12;
    tiltRef.current.style.setProperty('--ry', `${ry}deg`);
    tiltRef.current.style.setProperty('--rx', `${rx}deg`);
  };

  const handleHeroPointerLeave = () => {
    if (!tiltRef.current) return;
    tiltRef.current.style.setProperty('--ry', '0deg');
    tiltRef.current.style.setProperty('--rx', '0deg');
  };

  // Bento spotlight
  const handleBentoPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--x', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--y', `${e.clientY - r.top}px`);
  };

  const currentOrder = HERO_ORDERS[orderIdx];
  const activeDeckIdx = Math.min(DECK_CARDS.length - 1, Math.floor(deckProgress));

  return (
    <div className={`hp-lp ${heroReady ? 'go' : ''}`}>
      <style>{`
        .hp-lp {
          --hp-crimson: #ff1e4b;
          --hp-crimson-2: #ff4d6d;
          --hp-crimson-deep: #b8002c;
          --hp-bg: #070102;
          --hp-bg-2: #0d0306;
          --hp-card: rgba(24, 6, 10, 0.82);
          --hp-card-solid: #140509;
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
        }
        .hp-lp h2 {
          font-size: clamp(2rem, 4.1vw, 3.15rem);
          max-width: 18ch;
        }
        .hp-w {
          width: min(1180px, 92vw);
          margin: auto;
        }
        .hp-s {
          padding: clamp(72px, 10vw, 122px) 0;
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
        .hp-tag {
          display: inline-flex;
          gap: 8px;
          align-items: center;
          font-weight: 700;
          font-size: 0.72rem;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #ff8ca3;
          background: rgba(255, 30, 75, 0.12);
          border: 1px solid rgba(255, 45, 85, 0.28);
          padding: 7px 14px;
          border-radius: 99px;
          margin-bottom: 16px;
        }
        .hp-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          padding: 14px 26px;
          border-radius: 99px;
          font-weight: 700;
          font-size: 0.94rem;
          cursor: pointer;
          transition: transform 0.3s var(--hp-ease), box-shadow 0.3s, background 0.25s;
          text-decoration: none;
          border: none;
          white-space: nowrap;
        }
        .hp-btn:hover {
          transform: translateY(-3px);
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
          backdrop-filter: blur(10px);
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
          right: 18px;
          bottom: 18px;
          z-index: 60;
          width: 52px;
          height: 52px;
          border-radius: 50%;
          display: grid;
          place-items: center;
          color: #fff;
          background: #19050a;
          border: 1px solid rgba(255, 45, 85, 0.3);
          box-shadow: 0 14px 30px -10px rgba(0, 0, 0, 0.8);
          opacity: 0;
          transform: translateY(20px) scale(0.75);
          pointer-events: none;
          cursor: pointer;
          transition: opacity 0.35s, transform 0.45s var(--hp-ease);
        }
        .hp-top-btn.on {
          opacity: 1;
          transform: none;
          pointer-events: auto;
        }
        .hp-top-btn svg {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          transform: rotate(-90deg);
        }
        .hp-top-btn circle {
          fill: none;
          stroke-width: 3;
        }
        .hp-top-btn .t { stroke: rgba(255, 255, 255, 0.14); }
        .hp-top-btn .p { stroke: #ff1e4b; stroke-linecap: round; stroke-dasharray: 151; }

        /* Reveal animation */
        .hp-r {
          opacity: 0;
          transform: translateY(24px);
          transition: opacity 0.75s var(--hp-ease), transform 0.75s var(--hp-ease);
          transition-delay: var(--d, 0s);
        }
        .hp-r.in {
          opacity: 1;
          transform: none;
        }

        /* Floating pill navbar */
        .hp-nav-pill {
          position: fixed;
          z-index: 70;
          top: 14px;
          left: 50%;
          transform: translateX(-50%);
          width: min(1140px, 94vw);
          display: flex;
          align-items: center;
          gap: 18px;
          padding: 8px 12px 8px 16px;
          border-radius: 99px;
          color: #fff;
          background: rgba(16, 4, 8, 0.82);
          border: 1px solid rgba(255, 45, 85, 0.25);
          backdrop-filter: blur(16px);
          box-shadow: 0 16px 40px -14px rgba(0, 0, 0, 0.75);
        }
        .hp-nav-logo {
          display: flex;
          align-items: center;
          gap: 10px;
          font-weight: 800;
          font-size: 1.15rem;
          color: #fff;
          text-decoration: none;
          flex-shrink: 0;
        }
        .hp-nav-logo img {
          width: 40px;
          height: 40px;
          border-radius: 10px;
          background: #000;
          object-fit: contain;
          border: 1px solid rgba(255, 45, 85, 0.35);
        }
        .hp-nav-links {
          display: flex;
          gap: 24px;
          margin: 0 auto;
          font-size: 0.9rem;
          font-weight: 600;
          list-style: none;
        }
        .hp-nav-links a {
          color: #dec8cd;
          transition: color 0.2s;
          text-decoration: none;
        }
        .hp-nav-links a:hover {
          color: #ff4d6d;
        }
        .hp-nav-right {
          display: flex;
          gap: 8px;
          align-items: center;
          flex-shrink: 0;
        }
        .hp-nav-right .hp-btn {
          padding: 10px 18px;
          font-size: 0.86rem;
        }
        .hp-login-btn {
          padding: 9px 14px;
          font-weight: 700;
          font-size: 0.88rem;
          color: #fff2f4;
          background: transparent;
          border: none;
          cursor: pointer;
          transition: color 0.2s;
        }
        .hp-login-btn:hover {
          color: #ff4d6d;
        }
        .hp-mb {
          display: none;
          width: 38px;
          height: 38px;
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
          padding: 118px 0 96px;
          color: #fff;
          overflow: hidden;
          background: var(--hp-bg);
        }
        .hp-aur i {
          position: absolute;
          border-radius: 50%;
          filter: blur(95px);
          opacity: 0.45;
          pointer-events: none;
          animation: hpDr 16s ease-in-out infinite alternate;
        }
        .hp-aur i:nth-child(1) { width: 540px; height: 540px; background: #ff1e4b; left: -10%; top: -14%; opacity: 0.34; }
        .hp-aur i:nth-child(2) { width: 480px; height: 480px; background: #8b0024; right: -8%; top: 8%; opacity: 0.48; animation-delay: -5s; }
        .hp-aur i:nth-child(3) { width: 400px; height: 400px; background: #ffb834; opacity: 0.14; left: 36%; bottom: -22%; animation-delay: -9s; }
        @keyframes hpDr {
          to { transform: translate(55px, 35px) scale(1.12); }
        }
        .hp-gr {
          position: absolute;
          inset: 0;
          pointer-events: none;
          background: linear-gradient(rgba(255, 45, 85, 0.06) 1px, transparent 1px),
                      linear-gradient(90deg, rgba(255, 45, 85, 0.06) 1px, transparent 1px);
          background-size: 56px 56px;
          -webkit-mask: radial-gradient(70% 70% at 50% 42%, #000, transparent);
          mask: radial-gradient(70% 70% at 50% 42%, #000, transparent);
        }
        .hp-hg {
          position: relative;
          display: grid;
          grid-template-columns: 1.08fr 0.92fr;
          gap: 32px;
          align-items: center;
        }
        .hp-hero h1 {
          color: #fff2f4;
          font-size: clamp(2.55rem, 5.1vw, 4.45rem);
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
          transition: transform 0.95s var(--hp-ease);
        }
        .go .hp-hero h1 b {
          transform: none;
        }
        .go .hp-hero h1 span + span b {
          transition-delay: 0.14s;
        }
        .hp-hero h1 span + span b {
          background: linear-gradient(90deg, #fff2f4 0%, #ff4d6d 55%, #ffb834 100%);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }
        .hp-ia {
          opacity: 0;
          transform: translateY(16px);
          transition: opacity 0.85s var(--hp-ease), transform 0.85s var(--hp-ease);
          transition-delay: var(--d, 0s);
        }
        .go .hp-ia {
          opacity: 1;
          transform: none;
        }
        .hp-lead {
          max-width: 34em;
          margin: 22px 0 30px;
          font-size: 1.08rem;
          color: rgba(255, 232, 236, 0.82);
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
          gap: 10px 22px;
          margin-top: 26px;
          font-weight: 600;
          font-size: 0.9rem;
          color: #f3dce0;
        }
        .hp-ticks svg {
          color: #2bf29a;
          margin-right: 7px;
        }

        /* 3D Hero Payment Card Stage */
        .hp-stage {
          position: relative;
          width: min(470px, 92vw);
          aspect-ratio: 1;
          margin: 0 auto;
          perspective: 1200px;
        }
        .hp-tilt {
          position: absolute;
          inset: 0;
          transform-style: preserve-3d;
          transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg));
          transition: transform 0.25s ease-out;
        }
        .hp-pay-card {
          position: absolute;
          left: 50%;
          top: 50%;
          width: min(275px, 62%);
          padding: 18px;
          border-radius: 26px;
          background: linear-gradient(160deg, #1b060b 0%, #0e0205 100%);
          color: #fff2f4;
          border: 1px solid rgba(255, 45, 85, 0.35);
          transform: translate(-50%, -50%) translateZ(50px);
          box-shadow: 0 46px 90px -18px rgba(0, 0, 0, 0.88), 0 0 42px rgba(255, 30, 75, 0.22);
          overflow: hidden;
        }
        .hp-ct {
          display: flex;
          justify-content: space-between;
          font-size: 0.8rem;
          font-weight: 700;
          color: #d9bfc4;
        }
        .hp-live {
          display: flex;
          align-items: center;
          gap: 6px;
          color: #2bf29a;
          font-size: 0.74rem;
        }
        .hp-live i, .hp-tk em i {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #2bf29a;
          display: inline-block;
          animation: hpPing 1.8s infinite;
        }
        @keyframes hpPing {
          to { box-shadow: 0 0 0 10px rgba(43, 242, 154, 0); }
        }
        .hp-amt {
          font-weight: 800;
          font-size: 1.95rem;
          margin-top: 8px;
          line-height: 1.1;
          color: #fff;
          font-variant-numeric: tabular-nums;
        }
        .hp-oid {
          font-size: 0.75rem;
          color: #a3888e;
          font-family: 'JetBrains Mono', monospace;
          margin-top: 2px;
        }
        .hp-qr {
          position: relative;
          width: 68%;
          margin: 12px auto;
          padding: 8px;
          background: #fff;
          border-radius: 14px;
          overflow: hidden;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
        }
        .hp-qr svg {
          width: 100%;
          display: block;
        }
        .hp-scan {
          position: absolute;
          left: 0;
          right: 0;
          height: 3px;
          background: linear-gradient(90deg, transparent, #ff1e4b, transparent);
          box-shadow: 0 0 14px #ff1e4b;
          animation: hpSc 2.4s ease-in-out infinite;
        }
        @keyframes hpSc {
          0%, 100% { top: 6%; }
          50% { top: 92%; }
        }
        .hp-apps-mini {
          display: flex;
          gap: 6px;
          justify-content: center;
          flex-wrap: wrap;
        }
        .hp-apps-mini b {
          padding: 4px 9px;
          border-radius: 99px;
          background: rgba(255, 30, 75, 0.14);
          border: 1px solid rgba(255, 45, 85, 0.28);
          font-size: 0.68rem;
          color: #ff9eb1;
        }
        .hp-ok {
          position: absolute;
          inset: 0;
          background: linear-gradient(160deg, #16b874, #0a7d4d);
          color: #fff;
          display: grid;
          place-content: center;
          text-align: center;
          gap: 4px;
          clip-path: circle(0% at 50% 62%);
          transition: clip-path 0.75s var(--hp-ease);
        }
        .paid .hp-ok {
          clip-path: circle(150% at 50% 62%);
        }
        .hp-ok svg {
          width: 58px;
          margin: 0 auto 4px;
        }
        .hp-ok path {
          stroke-dasharray: 40;
          stroke-dashoffset: 40;
          transition: stroke-dashoffset 0.55s ease 0.35s;
        }
        .paid .hp-ok path {
          stroke-dashoffset: 0;
        }
        .hp-ok b {
          font-weight: 800;
          font-size: 1.18rem;
        }
        .hp-ok span {
          font-size: 0.84rem;
        }
        .hp-pill {
          position: absolute;
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 10px 15px;
          border-radius: 16px;
          font-weight: 700;
          font-size: 0.82rem;
          white-space: nowrap;
          transform: translateZ(105px);
          animation: hpBob 6s ease-in-out infinite;
          box-shadow: 0 18px 36px rgba(0, 0, 0, 0.6);
        }
        @keyframes hpBob {
          50% { transform: translateZ(105px) translateY(-10px); }
        }
        .hp-p1 {
          top: 9%;
          left: -2%;
          background: linear-gradient(135deg, #ff1e4b, #c8002c);
          color: #fff;
        }
        .hp-p2 {
          bottom: 10%;
          right: -2%;
          background: #1a060b;
          color: #fff2f4;
          border: 1px solid rgba(255, 45, 85, 0.4);
          animation-delay: -2s;
          font-variant-numeric: tabular-nums;
        }
        .hp-p2 b {
          color: #2bf29a;
        }
        .hp-p3 {
          bottom: 24%;
          left: -5%;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 45, 85, 0.3);
          backdrop-filter: blur(10px);
          color: #fff2f4;
          animation-delay: -4s;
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
          background: rgba(12, 3, 6, 0.88);
          backdrop-filter: blur(10px);
        }
        .hp-tk em {
          flex: none;
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 13px 20px;
          font-weight: 700;
          font-size: 0.8rem;
          font-style: normal;
          background: #1b050b;
          border-right: 1px solid rgba(255, 45, 85, 0.2);
          color: #fff;
          position: relative;
          z-index: 1;
        }
        .hp-tm {
          display: flex;
          gap: 44px;
          padding-left: 44px;
          width: max-content;
          white-space: nowrap;
          font-size: 0.88rem;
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
          gap: clamp(28px, 5vw, 70px);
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
          border-radius: 34px;
          background: radial-gradient(120% 90% at 20% 0, #ff4d6d, #d8002f 55%, #4d0012);
          box-shadow: 0 40px 80px -28px rgba(255, 30, 75, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.32);
          opacity: 0;
          transform: translateY(44px) scale(0.93);
          transition: opacity 0.75s var(--hp-ease), transform 0.9s var(--hp-ease);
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
          border-radius: 22px;
          background: rgba(14, 2, 6, 0.45);
          border: 1px solid rgba(255, 255, 255, 0.22);
          backdrop-filter: blur(10px);
          color: #fff;
          font-weight: 700;
          font-size: clamp(0.7rem, 2.4vw, 0.82rem);
          text-align: center;
          transition: transform 0.45s var(--hp-ease), background 0.3s, box-shadow 0.4s;
        }
        .hp-fold .hp-ic:hover {
          background: rgba(14, 2, 6, 0.72);
          transform: translateY(-6px);
          box-shadow: 0 22px 32px -16px rgba(0, 0, 0, 0.75);
        }
        .hp-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 22px;
        }
        .hp-chips i {
          font-style: normal;
          padding: 6px 13px;
          border-radius: 99px;
          background: rgba(255, 30, 75, 0.12);
          border: 1px solid rgba(255, 45, 85, 0.25);
          font-size: 0.82rem;
          font-weight: 600;
          color: #ff9eb1;
        }

        /* Bento grid */
        .hp-bento {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 16px;
          margin-top: 46px;
        }
        .hp-bc {
          position: relative;
          padding: 28px;
          border-radius: 26px;
          background: rgba(24, 6, 10, 0.78);
          border: 1px solid var(--hp-border);
          overflow: hidden;
          min-height: 215px;
          transition: transform 0.45s var(--hp-ease), box-shadow 0.45s, border-color 0.3s;
        }
        .hp-bc:before {
          content: "";
          position: absolute;
          inset: 0;
          background: radial-gradient(260px circle at var(--x, 50%) var(--y, 0), rgba(255, 30, 75, 0.18), transparent 70%);
          opacity: 0;
          transition: opacity 0.35s;
        }
        .hp-bc:hover:before { opacity: 1; }
        .hp-bc:hover {
          transform: translateY(-6px);
          border-color: var(--hp-border-strong);
          box-shadow: 0 28px 50px -24px rgba(0, 0, 0, 0.85);
        }
        .hp-bc > * { position: relative; }
        .hp-bc.big {
          grid-column: span 2;
          background: linear-gradient(135deg, rgba(168, 8, 42, 0.42), rgba(20, 4, 9, 0.94));
        }
        .hp-bi {
          display: grid;
          place-items: center;
          width: 48px;
          height: 48px;
          border-radius: 15px;
          background: rgba(255, 30, 75, 0.16);
          border: 1px solid rgba(255, 45, 85, 0.35);
          color: #ff4d6d;
          font-size: 1.1rem;
          margin-bottom: 18px;
        }
        .hp-bc.big .hp-bi {
          background: linear-gradient(135deg, #ff1e4b, #c8002c);
          color: #fff;
          border: none;
        }
        .hp-bc h3 { font-size: 1.32rem; margin-bottom: 8px; }
        .hp-bc p { font-size: 0.95rem; max-width: 36ch; color: var(--hp-muted); }
        .hp-bc pre {
          margin-top: 16px;
          padding: 14px 16px;
          border-radius: 14px;
          background: #080103;
          border: 1px solid rgba(255, 45, 85, 0.22);
          color: #ffd6de;
          font: 0.78rem/1.6 'JetBrains Mono', ui-monospace, monospace;
          overflow: auto;
        }
        .hp-bc pre b { color: #ff4d6d; font-weight: 700; }

        /* Product Rail */
        .hp-rail {
          overflow: hidden;
          margin-top: 52px;
          -webkit-mask: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
          mask: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
        }
        .hp-belt {
          display: flex;
          gap: 22px;
          width: max-content;
          animation: hpMq 44s linear infinite;
        }
        .hp-rail:hover .hp-belt {
          animation-play-state: paused;
        }
        .hp-pl {
          width: 220px;
          padding: 20px 18px;
          border-radius: 26px;
          background: rgba(26, 6, 11, 0.85);
          border: 1px solid rgba(255, 45, 85, 0.2);
          text-align: center;
          cursor: pointer;
          transition: transform 0.45s var(--hp-ease), background 0.3s, border-color 0.3s;
        }
        .hp-pl:hover {
          transform: translateY(-8px);
          background: rgba(42, 9, 17, 0.95);
          border-color: rgba(255, 77, 109, 0.48);
        }
        .hp-pm {
          position: relative;
          display: grid;
          place-items: center;
          width: 128px;
          height: 128px;
          margin: 0 auto 14px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(255, 255, 255, 0.08), transparent 70%);
          border: 4px solid var(--c);
          font-size: 2.35rem;
          color: var(--c);
        }
        .hp-pl b {
          display: block;
          color: #fff2f4;
          font-size: 0.98rem;
          font-weight: 700;
        }
        .hp-pl em {
          font-style: normal;
          font-weight: 800;
          color: var(--c);
          font-size: 0.92rem;
          margin-top: 4px;
          display: inline-block;
        }

        /* Sticky Deck */
        .hp-dw { height: 340vh; padding: 0; }
        .hp-sk {
          position: sticky;
          top: 0;
          height: 100svh;
          display: grid;
          align-items: center;
          overflow: hidden;
        }
        .hp-deck {
          position: relative;
          width: min(540px, 90vw);
          aspect-ratio: 1.48;
          margin: auto;
          perspective: 1400px;
        }
        .hp-dc {
          position: absolute;
          inset: 0;
          border-radius: 24px;
          transform-origin: 50% 100%;
          overflow: hidden;
          background: linear-gradient(155deg, #24070e, #0d0205);
          border: 1px solid rgba(255, 45, 85, 0.32);
          box-shadow: 0 40px 80px -26px #000;
          padding: 24px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          will-change: transform;
        }
        .hp-cap {
          font-weight: 800;
          font-size: 1.15rem;
          color: #ff4d6d;
          margin-top: 22px;
          min-height: 1.6em;
        }

        /* Steps */
        .hp-steps {
          position: relative;
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 30px;
          margin-top: 62px;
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
          margin: 0 auto 18px;
          border-radius: 50%;
          font-weight: 800;
          font-size: 1rem;
          background: #140509;
          border: 2px solid rgba(255, 45, 85, 0.25);
          color: #a3888e;
          transition: 0.45s var(--hp-ease);
        }
        .hp-step.on .n {
          background: linear-gradient(135deg, #ff1e4b, #c8002c);
          border-color: #ff4d6d;
          color: #fff;
          transform: scale(1.12);
          box-shadow: 0 0 22px rgba(255, 30, 75, 0.55);
        }
        .hp-step h3 { font-size: 1.2rem; margin-bottom: 6px; }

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
          gap: 30px;
        }
        .hp-sg b {
          display: block;
          font-weight: 800;
          font-size: clamp(2.2rem, 5vw, 4rem);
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
          padding: 38px;
          border-radius: 32px;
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
          background: conic-gradient(from 0deg, transparent, rgba(255, 30, 75, 0.65), transparent 30%);
          animation: hpSpin 8s linear infinite;
          z-index: -2;
        }
        .hp-rc:after {
          content: "";
          position: absolute;
          inset: 2px;
          border-radius: 30px;
          background: linear-gradient(160deg, #1d050b, #0a0204);
          z-index: -1;
        }
        .hp-rn {
          display: block;
          font-weight: 800;
          font-size: clamp(3.8rem, 9vw, 6.4rem);
          line-height: 1;
          color: #ffb834;
          font-variant-numeric: tabular-nums;
        }
        .hp-rd {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          opacity: 0.4;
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
          gap: 0 clamp(24px, 5vw, 70px);
          margin-top: 44px;
        }
        .hp-ar article {
          position: relative;
          padding: 28px 0;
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
          transition: transform 0.55s var(--hp-ease);
        }
        .hp-ar article:hover:before {
          transform: scaleX(1);
        }
        .hp-ar small {
          font-weight: 700;
          color: #ff4d6d;
          font-size: 0.82rem;
        }
        .hp-ar h3 {
          font-size: 1.28rem;
          margin: 6px 0 10px;
        }
        .hp-ar p {
          font-size: 0.95rem;
          max-width: 62ch;
          color: var(--hp-muted);
          line-height: 1.65;
        }
        .hp-fq {
          columns: 2;
          column-gap: clamp(24px, 5vw, 70px);
          margin-top: 44px;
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
          gap: 20px;
          padding: 20px 0;
          font-weight: 700;
          font-size: 1.04rem;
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
          transition: transform 0.45s var(--hp-ease), background 0.3s, color 0.3s;
        }
        .hp-q.open .hp-qi {
          transform: rotate(45deg);
          background: #ff1e4b;
          color: #fff;
        }
        .hp-q .hp-qa {
          display: grid;
          grid-template-rows: 0fr;
          transition: grid-template-rows 0.45s var(--hp-ease);
        }
        .hp-q.open .hp-qa {
          grid-template-rows: 1fr;
        }
        .hp-q .hp-qa p {
          min-height: 0;
          overflow: hidden;
          font-size: 0.95rem;
          color: var(--hp-muted);
          line-height: 1.65;
        }
        .hp-q.open .hp-qa p {
          padding-bottom: 20px;
        }
        .hp-qs {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          justify-content: center;
          padding: 46px 0 0;
        }
        .hp-qs span {
          padding: 7px 14px;
          border-radius: 99px;
          border: 1px solid rgba(255, 45, 85, 0.22);
          background: rgba(255, 30, 75, 0.06);
          font-size: 0.8rem;
          color: #cfaab2;
        }

        /* CTA Band */
        .hp-cta {
          position: relative;
          overflow: hidden;
          text-align: center;
          color: #fff;
          padding: clamp(88px, 12vw, 150px) 0;
          background: radial-gradient(60% 90% at 50% 0, #c8002c, #4f0315 52%, #0a0104);
        }
        .hp-cta h2 {
          color: #fff;
          margin: 0 auto 16px;
          max-width: 15ch;
        }
        .hp-cta p {
          max-width: 36em;
          margin: 0 auto 30px;
          font-size: 1.08rem;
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
          padding: 68px 0 32px;
        }
        .hp-fg {
          display: grid;
          grid-template-columns: 1.6fr 1fr 1fr 1fr;
          gap: 38px;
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
          margin-top: 44px;
          padding-top: 22px;
          border-top: 1px solid rgba(255, 45, 85, 0.16);
          font-size: 0.86rem;
        }

        @media (max-width: 900px) {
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
          .hp-nav-links a { padding: 13px 16px; display: block; }
          .hp-mb { display: flex; }
          .hp-login-btn { display: none; }
          .hp-nav-right { margin-left: auto; }
          .hp-hg, .hp-two { grid-template-columns: 1fr; }
          .hp-bento { grid-template-columns: 1fr; }
          .hp-bc.big { grid-column: auto; }
          .hp-ar { grid-template-columns: 1fr; }
          .hp-fq { columns: 1; }
          .hp-sg, .hp-fg { grid-template-columns: 1fr 1fr; }
          .hp-p3 { display: none; }
        }
        @media (max-width: 760px) {
          .hp-steps { grid-template-columns: 1fr; gap: 32px; }
          .hp-tr { top: 22px; bottom: 22px; left: 21px; right: auto; width: 3px; height: auto; }
          .hp-tr i { transform: scaleY(var(--p, 0)); transform-origin: top; }
          .hp-step { text-align: left; padding-left: 68px; }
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
        <svg viewBox="0 0 54 54">
          <circle className="t" cx="27" cy="27" r="24" />
          <circle
            className="p"
            cx="27"
            cy="27"
            r="24"
            style={{ strokeDashoffset: 151 * (1 - Math.min(1, scrollProgress)) }}
          />
        </svg>
        <FontAwesomeIcon icon={faArrowUp} className="relative z-10 text-sm" />
      </button>

      {/* Floating Pill Navigation */}
      <nav className="hp-nav-pill">
        <a href="#home" className="hp-nav-logo">
          <img src={LOGO_SRC} alt="HamroPay logo" />
          <span>
            Hamro<span className="text-[#ff4d6d]">Pay</span>
          </span>
        </a>

        <ul className={`hp-nav-links ${mobileMenuOpen ? 'open' : ''}`}>
          <li><a href="#features" onClick={() => setMobileMenuOpen(false)}>Features</a></li>
          <li><a href="#products" onClick={() => setMobileMenuOpen(false)}>Products</a></li>
          <li><a href="#dashboard" onClick={() => setMobileMenuOpen(false)}>Dashboard</a></li>
          <li><a href="#how" onClick={() => setMobileMenuOpen(false)}>How it works</a></li>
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

      {/* HERO SECTION */}
      <header
        id="home"
        ref={heroRef}
        className="hp-hero"
        onPointerMove={handleHeroPointerMove}
        onPointerLeave={handleHeroPointerLeave}
      >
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

            <p className="hp-lead hp-ia" style={{ '--d': '.28s' } as React.CSSProperties}>
              HamroPay is India&apos;s fastest UPI payment gateway and digital store. Create a
              payment link, open a storefront and settle instantly — free to start, no documents.
            </p>

            <div className="hp-cb hp-ia" style={{ '--d': '.42s' } as React.CSSProperties}>
              <button
                type="button"
                className="hp-btn hp-btn-primary"
                onClick={() => onOpenAuth('signup')}
              >
                <FontAwesomeIcon icon={faPaperPlane} />
                <span>Start free</span>
              </button>
              <a className="hp-btn hp-btn-glass" href="#features">
                <FontAwesomeIcon icon={faRocket} />
                <span>Explore features</span>
              </a>
            </div>

            <div className="hp-ticks hp-ia" style={{ '--d': '.55s' } as React.CSSProperties}>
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

          {/* 3D Interactive Stage */}
          <div className="hp-stage">
            <div ref={tiltRef} className="hp-tilt">
              <div className={`hp-pay-card ${isPaid ? 'paid' : ''}`}>
                <div className="hp-ct">
                  <span>Payment request</span>
                  <span className="hp-live">
                    <i />
                    Live
                  </span>
                </div>
                <div className="hp-amt">
                  ₹{currentOrder.amount.toLocaleString('en-IN')}.00
                </div>
                <div className="hp-oid">Order ID: {currentOrder.oid}</div>

                <div className="hp-qr">
                  <svg viewBox="0 0 25 25" shapeRendering="crispEdges" role="img" aria-label="UPI QR code">
                    <rect width="25" height="25" fill="#fff" />
                    <g fill="#0e0205">
                      {qrRects.map((pt, i) => (
                        <rect key={i} x={pt.x} y={pt.y} width="1" height="1" />
                      ))}
                      {[
                        [0, 0],
                        [18, 0],
                        [0, 18],
                      ].map(([fx, fy], idx) => (
                        <path
                          key={idx}
                          fillRule="evenodd"
                          d={`M${fx} ${fy}h7v7h-7zM${fx + 1} ${fy + 1}v5h5v-5zM${fx + 2} ${fy + 2}h3v3h-3z`}
                        />
                      ))}
                    </g>
                  </svg>
                  <span className="hp-scan" />
                </div>

                <div className="hp-apps-mini">
                  <b>GPay</b>
                  <b>PhonePe</b>
                  <b>Paytm</b>
                  <b>BHIM</b>
                </div>

                <div className="hp-ok">
                  <svg
                    viewBox="0 0 64 64"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="32" cy="32" r="28" opacity=".35" />
                    <path d="M19 33l9 9 17-19" />
                  </svg>
                  <b>Payment successful</b>
                  <span>₹{currentOrder.amount.toLocaleString('en-IN')} received</span>
                  <span>Settled in 2 sec</span>
                </div>
              </div>

              <div className="hp-pill hp-p1">
                <FontAwesomeIcon icon={faBolt} />
                <span>Settled in 2 sec</span>
              </div>
              <div className="hp-pill hp-p2">
                <span>Received today</span>
                <b>₹{receivedToday.toLocaleString('en-IN')}</b>
              </div>
              <div className="hp-pill hp-p3">
                <FontAwesomeIcon icon={faShieldHalved} className="text-[#ff4d6d]" />
                <span>No documents needed</span>
              </div>
            </div>
          </div>
        </div>

        {/* Live Payments Marquee Ticker */}
        <div className="hp-tk" aria-label="Live recent payments">
          <em>
            <i />
            Live payments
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
            <span className="hp-tag hp-r">
              <FontAwesomeIcon icon={faMobileScreen} />
              <span>UPI apps</span>
            </span>
            <h2 className="hp-r">
              Every UPI app, <span className="hp-se">one link</span>
            </h2>
            <p className="hp-sub hp-r">
              Your customer pays with the app already on their phone. Nothing to install, nothing to
              set up on your side.
            </p>
            <div className="hp-chips hp-r">
              <i>Google Pay</i>
              <i>PhonePe</i>
              <i>Paytm</i>
              <i>BHIM</i>
              <i>Amazon Pay</i>
              <i>CRED</i>
            </div>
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
          <span className="hp-tag hp-r">
            <FontAwesomeIcon icon={faBolt} />
            <span>Features</span>
          </span>
          <h2 className="hp-r">
            Everything a payment gateway <span className="hp-se">should do</span>
          </h2>

          <div className="hp-bento">
            <div className="hp-bc big hp-r" onPointerMove={handleBentoPointerMove}>
              <div className="hp-bi">
                <FontAwesomeIcon icon={faBolt} />
              </div>
              <h3>Instant UPI settlements</h3>
              <p>
                Money lands directly in your UPI account in seconds. No T+1 or T+2 delays — full
                control anytime.
              </p>
              <div className="mt-5 inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-black/40 border border-[rgba(255,45,85,0.28)] text-xs font-bold text-[#fff2f4]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2bf29a] shadow-[0_0_8px_#2bf29a]" />
                <span>T+0 Direct Settlement · 0% Wait</span>
              </div>
            </div>

            <div
              className="hp-bc hp-r"
              style={{ '--d': '.08s' } as React.CSSProperties}
              onPointerMove={handleBentoPointerMove}
            >
              <div className="hp-bi">
                <FontAwesomeIcon icon={faPalette} />
              </div>
              <h3>Beautiful checkout</h3>
              <p>5+ premium payment page themes that match your brand, included free.</p>
            </div>

            <div className="hp-bc hp-r" onPointerMove={handleBentoPointerMove}>
              <div className="hp-bi">
                <FontAwesomeIcon icon={faStore} />
              </div>
              <h3>Built-in storefront</h3>
              <p>Open a customizable store on your own link with instant digital delivery.</p>
            </div>

            <div
              className="hp-bc big hp-r"
              style={{ '--d': '.08s' } as React.CSSProperties}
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

            <div className="hp-bc hp-r" onPointerMove={handleBentoPointerMove}>
              <div className="hp-bi">
                <FontAwesomeIcon icon={faShieldHalved} />
              </div>
              <h3>Secure and reliable</h3>
              <p>Encrypted UPI transactions, automated UTR checks and a 99.9% uptime SLA.</p>
            </div>

            <div
              className="hp-bc hp-r"
              style={{ '--d': '.08s' } as React.CSSProperties}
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

            <div className="flex flex-wrap gap-2">
              {selectedProduct.chips.map((chip) => (
                <span
                  key={chip}
                  className="px-3 py-1 rounded-full bg-[rgba(255,30,75,0.14)] border border-[rgba(255,45,85,0.25)] text-xs font-semibold text-[#ff9eb1]"
                >
                  {chip}
                </span>
              ))}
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

      {/* STICKY DASHBOARD DECK */}
      <section ref={deckWrapRef} className="hp-s hp-s-alt hp-dw" id="dashboard">
        <div className="hp-sk">
          <div className="hp-w hp-two">
            <div>
              <span className="hp-tag hp-r">
                <FontAwesomeIcon icon={faChartLine} />
                <span>Dashboard</span>
              </span>
              <h2 className="hp-r">
                Your whole business in <span className="hp-se">one dashboard</span>
              </h2>
              <p className="hp-sub hp-r">
                Scroll to flip through checkout themes, storefronts and the developer portal.
              </p>
              <div className="hp-cap">{DECK_CARDS[activeDeckIdx]?.title}</div>
            </div>

            <div className="hp-deck">
              {DECK_CARDS.map((card, i) => {
                const d = i - deckProgress;
                let transform = '';
                let opacity = 1;
                if (d < 0) {
                  const t = Math.min(1, -d);
                  transform = `translate3d(0, ${t * 18}%, ${t * 120}px) rotateX(${-t * 78}deg)`;
                  opacity = 1 - t;
                } else {
                  transform = `translate3d(0, ${-d * 7}%, ${-d * 90}px) scale(${1 - d * 0.03})`;
                  opacity = Math.max(0, 1 - d * 0.22);
                }

                return (
                  <div
                    key={card.title}
                    className="hp-dc"
                    style={{
                      transform,
                      opacity,
                      zIndex: 99 - i,
                    }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-white text-xs font-bold">
                        {card.title}
                      </span>
                      <span
                        className="px-2.5 py-1 rounded-full text-[11px] font-bold"
                        style={{
                          background: `${card.accent}22`,
                          color: card.accent,
                          border: `1px solid ${card.accent}55`,
                        }}
                      >
                        {card.badge}
                      </span>
                    </div>

                    <div className="my-auto rounded-2xl bg-black/45 border border-white/10 p-5 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-xs uppercase tracking-wider font-bold text-[#b89fa5]">
                          {card.sub}
                        </div>
                        <div className="text-2xl sm:text-3xl font-extrabold text-white mt-1 tabular-nums">
                          {card.metric}
                        </div>
                      </div>
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl shrink-0"
                        style={{
                          background: `${card.accent}24`,
                          color: card.accent,
                          border: `1px solid ${card.accent}55`,
                        }}
                      >
                        <FontAwesomeIcon icon={card.icon} />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-[#a3888e]">
                      <span>HamroPay Workspace</span>
                      <span className="text-[#2bf29a] font-semibold">● Synced Live</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="hp-s" id="how">
        <div className="hp-w">
          <span className="hp-tag hp-r">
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
            <div className="hp-cb hp-r" style={{ marginTop: '26px' }}>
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

      {/* FAQ + TAGS */}
      <section className="hp-s" id="faq">
        <div className="hp-w">
          <span className="hp-tag hp-r">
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

          <div className="hp-qs" aria-label="Popular searches">
            {POPULAR_TAGS.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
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
                <li><a href="#products">Products</a></li>
                <li><a href="#how">How it works</a></li>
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
