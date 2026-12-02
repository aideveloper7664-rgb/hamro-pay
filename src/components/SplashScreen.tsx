import { useEffect, useState } from 'react';
import {
  FontAwesomeIcon,
  faShieldHalved,
  faBolt,
  faHandshake,
} from '../lib/fontawesome';

const LOGO_SRC = '/assets/aistudio/HamroPay_logo_4K_704df172.png';
const TOTAL_DURATION_MS = 5000;
const FADE_START_MS = 4700;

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
      onComplete?.();
    }, FADE_START_MS);

    const hideTimer = window.setTimeout(() => {
      setVisible(false);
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

      {/* Desktop Bottom Left Detailed Himalayan Mountain Range */}
      <svg
        className="pointer-events-none hidden md:block absolute bottom-6 left-0 w-[480px] lg:w-[600px] h-auto opacity-95"
        viewBox="0 0 600 240"
        fill="none"
      >
        <defs>
          <linearGradient id="hpMtnFar" x1="180" y1="30" x2="220" y2="230" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4c030e" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#0b0103" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="hpMtnLit" x1="120" y1="20" x2="290" y2="220" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#bd0a24" />
            <stop offset="45%" stopColor="#5e0412" />
            <stop offset="100%" stopColor="#140104" />
          </linearGradient>
          <linearGradient id="hpMtnShade" x1="280" y1="25" x2="420" y2="230" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#260208" />
            <stop offset="65%" stopColor="#100103" />
            <stop offset="100%" stopColor="#060001" />
          </linearGradient>
          <linearGradient id="hpMtnRidgeGlow" x1="40" y1="150" x2="480" y2="180" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ff3b5c" stopOpacity="0.2" />
            <stop offset="42%" stopColor="#ff2e52" stopOpacity="0.85" />
            <stop offset="75%" stopColor="#ff1e42" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#ff1e42" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Distant Misty Himalayan Ridge */}
        <path
          d="M0 210 L42 152 L88 164 L138 110 L176 134 L218 76 L262 114 L322 52 L374 102 L426 122 L488 158 L560 198 L600 220 L600 240 L0 240 Z"
          fill="url(#hpMtnFar)"
        />

        {/* Primary Jagged Himalayan Massif - Left Sunlit Crimson Facets */}
        <path
          d="M0 222 L52 156 L84 168 L138 102 L166 124 L208 62 L238 96 L284 26 L268 92 L286 128 L254 176 L276 226 L0 240 Z"
          fill="url(#hpMtnLit)"
        />
        {/* Secondary Left Lit Sub-Faces */}
        <path d="M138 102 L122 146 L142 174 L110 218 L156 218 L166 124 Z" fill="#820619" opacity="0.62" />
        <path d="M208 62 L188 118 L206 146 L184 198 L224 198 L238 96 Z" fill="#9c081e" opacity="0.58" />
        <path d="M284 26 L264 78 L280 112 L248 168 L272 195 L286 128 L268 92 Z" fill="#c90c28" opacity="0.52" />

        {/* Right Deep Obsidian Shadow Facets */}
        <path
          d="M284 26 L334 94 L358 84 L406 138 L442 132 L498 182 L578 220 L600 240 L274 240 L254 176 L286 128 L268 92 Z"
          fill="url(#hpMtnShade)"
        />
        {/* Crisp Shadow Catch & Crag Ribs */}
        <path d="M284 26 L312 108 L294 148 L328 205 L274 218 L254 176 L286 128 L268 92 Z" fill="#180105" opacity="0.88" />
        <path d="M358 84 L374 136 L354 172 L388 214 L340 214 Z" fill="#2b0209" opacity="0.65" />

        {/* Glowing Ridge Crests & Couloir Etchings */}
        <path
          d="M12 206 L52 156 L84 168 L138 102 L166 124 L208 62 L238 96 L284 26 L334 94 L358 84 L406 138 L442 132 L498 182 L568 216"
          stroke="url(#hpMtnRidgeGlow)"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <g stroke="rgba(255, 72, 102, 0.42)" strokeWidth="1" strokeLinecap="round">
          <path d="M284 26 L268 92 L286 128 L254 176" />
          <path d="M284 26 L296 76 L282 102" />
          <path d="M208 62 L196 106 L212 136 L192 178" />
          <path d="M138 102 L128 144 L144 168" />
          <path d="M358 84 L344 128 L362 158" />
          <path d="M442 132 L426 168" />
        </g>

        {/* Subtle Foothill Ridge & Alpine Pine Silhouettes */}
        <path
          d="M0 226 Q110 198 220 212 Q345 224 475 208 L555 232 L0 240 Z"
          fill="#0c0103"
        />
        <g fill="#1d0206" stroke="rgba(255, 36, 68, 0.35)" strokeWidth="0.7">
          <path d="M38 222 L44 202 L50 222 Z" />
          <path d="M54 220 L61 196 L68 220 Z" />
          <path d="M72 224 L78 205 L84 224 Z" />
          <path d="M116 218 L122 198 L128 218 Z" />
          <path d="M132 220 L139 194 L146 220 Z" />
          <path d="M312 222 L318 202 L324 222 Z" />
          <path d="M328 220 L335 196 L342 220 Z" />
        </g>
      </svg>

      {/* Desktop Bottom Right Intricate Nepali Pagoda Temple Complex */}
      <svg
        className="pointer-events-none hidden md:block absolute bottom-6 right-2 w-[400px] lg:w-[490px] h-auto opacity-95"
        viewBox="0 0 490 260"
        fill="none"
      >
        <defs>
          <linearGradient id="hpPagodaRoof" x1="315" y1="30" x2="315" y2="230" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8e071b" />
            <stop offset="55%" stopColor="#42030d" />
            <stop offset="100%" stopColor="#140104" />
          </linearGradient>
          <linearGradient id="hpPagodaWall" x1="315" y1="60" x2="315" y2="245" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#320209" />
            <stop offset="100%" stopColor="#090102" />
          </linearGradient>
          <linearGradient id="hpShrineWall" x1="110" y1="120" x2="110" y2="245" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4a030f" />
            <stop offset="100%" stopColor="#0a0102" />
          </linearGradient>
          <radialGradient id="hpTempleAura" cx="50%" cy="55%" r="50%">
            <stop offset="0%" stopColor="#ff1e45" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#ff1e45" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Soft Crimson Temple Halo */}
        <ellipse cx="315" cy="148" rx="145" ry="105" fill="url(#hpTempleAura)" />

        {/* Distant Hill & Tree Line Behind Complex */}
        <path
          d="M18 242 Q115 194 215 218 Q330 185 475 232 L490 260 L0 260 Z"
          fill="#110104"
        />

        {/* LEFT COMPANION 2-TIER SHRINE + STUPA CHAITYA */}
        <g stroke="rgba(255, 52, 82, 0.55)" strokeWidth="1.15" strokeLinejoin="round">
          {/* Small Stupa Dome on Far Left */}
          <path d="M50 228 H76 L73 216 H53 Z" fill="#180105" />
          <path d="M55 216 C55 202 71 202 71 216 Z" fill="#3a030c" />
          <rect x="60" y="200" width="6" height="4" fill="#6b0616" />
          <path d="M61 200 L63 191 L65 200 Z" fill="#ff3b5c" />

          {/* Companion 2-Tier Shrine */}
          <line x1="126" y1="120" x2="126" y2="136" stroke="rgba(255, 92, 118, 0.85)" strokeWidth="1.5" />
          <circle cx="126" cy="133" r="2.2" fill="#ff4766" />
          <path d="M120 144 L126 135 L132 144 Z" fill="url(#hpPagodaRoof)" />
          {/* Shrine Roof 1 */}
          <path d="M88 158 Q126 146 164 158 L170 155 Q154 164 148 166 H104 Q98 164 82 155 Z" fill="url(#hpPagodaRoof)" />
          <rect x="106" y="166" width="40" height="14" fill="url(#hpShrineWall)" />
          <rect x="120" y="169" width="12" height="8" fill="#070001" strokeWidth="0.9" />
          {/* Shrine Roof 2 */}
          <path d="M74 188 Q126 174 178 188 L185 184 Q166 195 160 197 H92 Q86 195 67 184 Z" fill="url(#hpPagodaRoof)" />
          {/* Roof Tile Ribs */}
          <path d="M98 182 L94 196 M112 180 L110 196 M126 179 L126 196 M140 180 L142 196 M154 182 L158 196" stroke="rgba(255, 90, 115, 0.3)" strokeWidth="0.8" />
          {/* Shrine Base & Plinth */}
          <rect x="96" y="197" width="60" height="33" fill="url(#hpShrineWall)" />
          <rect x="117" y="206" width="18" height="24" fill="#060001" />
          <rect x="88" y="230" width="76" height="8" fill="#180105" />
        </g>

        {/* MAIN GRAND 4-TIER NEPALI PAGODA TEMPLE */}
        <g stroke="rgba(255, 58, 88, 0.72)" strokeWidth="1.25" strokeLinejoin="round">
          {/* Ornate Gajur Spire Finial */}
          <line x1="315" y1="14" x2="315" y2="38" stroke="#ff5c77" strokeWidth="1.8" />
          <circle cx="315" cy="20" r="2.2" fill="#ff6680" />
          <ellipse cx="315" cy="28" rx="4.2" ry="2.6" fill="#9c0820" />
          <path d="M304 42 Q315 35 326 42 L322 47 H308 Z" fill="url(#hpPagodaRoof)" />

          {/* TIER 1 (Top Roof & Lattice Sanctuary) */}
          <path
            d="M256 64 Q315 48 374 64 L382 59 Q362 72 354 74 H276 Q268 72 248 59 Z"
            fill="url(#hpPagodaRoof)"
          />
          {/* Tier 1 Roof Tile Ribs */}
          <path
            d="M276 58 L272 73 M292 55 L290 73 M315 53 L315 73 M338 55 L340 73 M354 58 L358 73"
            stroke="rgba(255, 110, 130, 0.35)"
            strokeWidth="0.8"
          />
          <rect x="278" y="74" width="74" height="17" fill="url(#hpPagodaWall)" />
          {/* Carved Windows Tier 1 */}
          <rect x="292" y="78" width="12" height="9" fill="#070001" strokeWidth="0.9" />
          <rect x="309" y="77" width="12" height="10" fill="#070001" strokeWidth="0.9" />
          <rect x="326" y="78" width="12" height="9" fill="#070001" strokeWidth="0.9" />

          {/* TIER 2 Roof & Carved Struts */}
          <path
            d="M232 100 Q315 80 398 100 L407 94 Q385 110 376 112 H254 Q245 110 223 94 Z"
            fill="url(#hpPagodaRoof)"
          />
          <path
            d="M252 94 L247 111 M272 90 L269 111 M294 87 L292 111 M315 86 L315 111 M336 87 L338 111 M358 90 L361 111 M378 94 L383 111"
            stroke="rgba(255, 110, 130, 0.32)"
            strokeWidth="0.85"
          />
          {/* Diagonal Wooden Tundal Struts */}
          <path d="M248 112 L259 124 M382 112 L371 124" stroke="rgba(255, 85, 110, 0.65)" strokeWidth="1.2" />
          <rect x="259" y="112" width="112" height="21" fill="url(#hpPagodaWall)" />
          {/* Lattice Ankhi Jhyal Windows Tier 2 */}
          <rect x="273" y="117" width="16" height="11" fill="#070001" />
          <rect x="304" y="116" width="22" height="13" fill="#070001" />
          <rect x="341" y="117" width="16" height="11" fill="#070001" />
          <line x1="315" y1="116" x2="315" y2="129" strokeWidth="0.8" />

          {/* TIER 3 Roof & Struts */}
          <path
            d="M206 144 Q315 121 424 144 L434 137 Q408 155 398 157 H232 Q222 155 196 137 Z"
            fill="url(#hpPagodaRoof)"
          />
          <path
            d="M230 137 L224 156 M256 132 L252 156 M284 128 L282 156 M315 127 L315 156 M346 128 L348 156 M374 132 L378 156 M400 137 L406 156"
            stroke="rgba(255, 110, 130, 0.3)"
            strokeWidth="0.85"
          />
          <path d="M224 157 L238 172 M406 157 L392 172" stroke="rgba(255, 85, 110, 0.65)" strokeWidth="1.2" />
          <rect x="238" y="157" width="154" height="23" fill="url(#hpPagodaWall)" />
          {/* Decorative Gallery Windows Tier 3 */}
          <rect x="254" y="162" width="18" height="13" fill="#070001" />
          <rect x="284" y="162" width="18" height="13" fill="#070001" />
          <rect x="310" y="161" width="10" height="14" fill="#1b0206" />
          <rect x="328" y="162" width="18" height="13" fill="#070001" />
          <rect x="358" y="162" width="18" height="13" fill="#070001" />

          {/* TIER 4 Grand Sweeping Base Roof */}
          <path
            d="M178 192 Q315 167 452 192 L463 184 Q434 205 422 207 H208 Q196 205 167 184 Z"
            fill="url(#hpPagodaRoof)"
          />
          <path
            d="M204 185 L198 206 M230 180 L226 206 M258 176 L255 206 M286 173 L284 206 M315 172 L315 206 M344 173 L346 206 M372 176 L375 206 M400 180 L404 206 M426 185 L432 206"
            stroke="rgba(255, 110, 130, 0.32)"
            strokeWidth="0.9"
          />
          {/* Corner Hanging Temple Bells */}
          <path d="M174 189 V198 M456 189 V198" stroke="#ff5c77" strokeWidth="1" />
          <circle cx="174" cy="199" r="2" fill="#ff5c77" />
          <circle cx="456" cy="199" r="2" fill="#ff5c77" />

          {/* Carved Timber Colonade & Sanctum Entrance */}
          <rect x="218" y="207" width="194" height="31" fill="url(#hpPagodaWall)" />
          {/* Wooden Pillars */}
          <line x1="234" y1="207" x2="234" y2="238" />
          <line x1="254" y1="207" x2="254" y2="238" />
          <line x1="274" y1="207" x2="274" y2="238" />
          <line x1="356" y1="207" x2="356" y2="238" />
          <line x1="376" y1="207" x2="376" y2="238" />
          <line x1="396" y1="207" x2="396" y2="238" />
          {/* Ornate Torana Arch & Inner Sanctum Door */}
          <path d="M294 214 Q315 203 336 214 L331 219 H299 Z" fill="#630515" />
          <rect x="299" y="219" width="32" height="19" fill="#050001" />

          {/* Multi-Stepped Stone Plinth (Peeth) */}
          <rect x="206" y="238" width="218" height="7" fill="#240208" />
          <rect x="192" y="245" width="246" height="8" fill="#160104" />
        </g>
      </svg>

      {/* Mobile Bottom Detailed Himalayan Peaks & Nepali Pagoda Silhouette */}
      <svg
        className="pointer-events-none md:hidden absolute bottom-8 inset-x-0 w-full h-auto opacity-95"
        viewBox="0 0 430 195"
        fill="none"
        preserveAspectRatio="xMidYMax slice"
      >
        <defs>
          <linearGradient id="hpMobMtnLit" x1="120" y1="45" x2="240" y2="195" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#9c081e" />
            <stop offset="60%" stopColor="#35020a" />
            <stop offset="100%" stopColor="#0a0102" />
          </linearGradient>
          <linearGradient id="hpMobTempleRoof" x1="175" y1="25" x2="175" y2="180" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#91071c" />
            <stop offset="100%" stopColor="#260208" />
          </linearGradient>
          <linearGradient id="hpMobTempleWall" x1="175" y1="60" x2="175" y2="180" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#320209" />
            <stop offset="100%" stopColor="#090102" />
          </linearGradient>
        </defs>

        {/* Distant Himalayan Peaks Behind Temple */}
        <path
          d="M0 164 L44 114 L82 132 L134 86 L186 118 L242 94 L302 122 L358 58 L398 96 L430 116 L430 195 L0 195 Z"
          fill="#1a0206"
        />
        {/* Sunlit Mountain Facets */}
        <path d="M0 164 L44 114 L62 146 L38 175 L0 175 Z" fill="url(#hpMobMtnLit)" opacity="0.7" />
        <path d="M358 58 L334 108 L352 134 L322 172 L366 172 L374 112 L358 58 Z" fill="url(#hpMobMtnLit)" opacity="0.88" />
        <path
          d="M0 164 L44 114 L82 132 L134 86 L186 118 L242 94 L302 122 L358 58 L398 96 L430 116"
          stroke="rgba(255, 58, 86, 0.55)"
          strokeWidth="1.25"
        />
        <path d="M358 58 L345 104 L360 132" stroke="rgba(255, 85, 110, 0.4)" strokeWidth="0.9" />

        {/* Small Companion Shrine Right */}
        <g stroke="rgba(255, 52, 82, 0.55)" strokeWidth="1" fill="url(#hpMobTempleWall)">
          <line x1="292" y1="108" x2="292" y2="119" stroke="#ff5c77" />
          <path d="M266 132 Q292 122 318 132 L310 138 H274 Z" fill="url(#hpMobTempleRoof)" />
          <rect x="278" y="138" width="28" height="12" />
          <path d="M256 154 Q292 142 328 154 L318 161 H266 Z" fill="url(#hpMobTempleRoof)" />
          <rect x="271" y="161" width="42" height="24" />
          <rect x="286" y="168" width="12" height="17" fill="#060001" />
        </g>

        {/* Detailed Foreground 3-Tier Nepali Pagoda */}
        <g stroke="rgba(255, 58, 88, 0.72)" strokeWidth="1.2" strokeLinejoin="round">
          <line x1="175" y1="26" x2="175" y2="44" stroke="#ff5c77" strokeWidth="1.6" />
          <circle cx="175" cy="31" r="1.8" fill="#ff6680" />
          <path d="M167 48 Q175 42 183 48 L180 52 H170 Z" fill="url(#hpMobTempleRoof)" />

          {/* Tier 1 */}
          <path d="M136 65 Q175 53 214 65 L220 62 Q204 71 198 73 H152 Q146 71 130 62 Z" fill="url(#hpMobTempleRoof)" />
          <path d="M156 61 L154 73 M175 58 L175 73 M194 61 L196 73" stroke="rgba(255,110,130,0.35)" strokeWidth="0.7" />
          <rect x="154" y="73" width="42" height="13" fill="url(#hpMobTempleWall)" />
          <rect x="169" y="76" width="12" height="7" fill="#060001" />

          {/* Tier 2 */}
          <path d="M116 93 Q175 79 234 93 L241 89 Q222 101 214 103 H136 Q128 101 109 89 Z" fill="url(#hpMobTempleRoof)" />
          <path d="M138 89 L135 103 M156 85 L154 103 M175 84 L175 103 M194 85 L196 103 M212 89 L215 103" stroke="rgba(255,110,130,0.3)" strokeWidth="0.75" />
          <rect x="139" y="103" width="72" height="17" fill="url(#hpMobTempleWall)" />
          <rect x="150" y="107" width="12" height="9" fill="#060001" />
          <rect x="169" y="107" width="12" height="9" fill="#060001" />
          <rect x="188" y="107" width="12" height="9" fill="#060001" />

          {/* Tier 3 Base Roof */}
          <path d="M96 127 Q175 110 254 127 L262 122 Q240 136 230 138 H120 Q110 136 88 122 Z" fill="url(#hpMobTempleRoof)" />
          <path d="M122 122 L118 138 M148 117 L145 138 M175 115 L175 138 M202 117 L205 138 M228 122 L232 138" stroke="rgba(255,110,130,0.3)" strokeWidth="0.8" />

          {/* Base Colonade & Plinth */}
          <rect x="125" y="138" width="100" height="32" fill="url(#hpMobTempleWall)" />
          <line x1="140" y1="138" x2="140" y2="170" />
          <line x1="154" y1="138" x2="154" y2="170" />
          <line x1="196" y1="138" x2="196" y2="170" />
          <line x1="210" y1="138" x2="210" y2="170" />
          <path d="M162 144 Q175 137 188 144 L185 148 H165 Z" fill="#630515" />
          <rect x="165" y="148" width="20" height="22" fill="#050001" />
          <rect x="116" y="170" width="118" height="7" fill="#1c0206" />
          <rect x="108" y="177" width="134" height="8" fill="#100103" />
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
