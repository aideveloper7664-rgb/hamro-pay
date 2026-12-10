export type StyleThemeKey =
  | 'midnight-violet'
  | 'neo-brutal'
  | 'editorial-ink'
  | 'cyber-neon'
  | 'aurora-glass'
  | 'sunset-pop';

export type LayoutArchetypeKey = 'l1' | 'l3' | 'l5' | 'l6' | 'l7' | 'l9' | 'l10';

const STYLE_CSS: Record<StyleThemeKey, { vars: string; extra: string }> = {
  'midnight-violet': {
    vars: '--bg:#0b0b13;--surface:#14141f;--surface2:#1d1d2c;--text:#f2f2f7;--muted:#8b8ba5;--accent:#8b5cf6;--ink:#ffffff;--accent2:#2dd4bf;--line:#2a2a40;--radius:20px;--rsm:12px;--bw:1px;--shadow:0 20px 50px rgba(0,0,0,.5);--btn:linear-gradient(135deg,#6d28d9,#8b5cf6);--btnb:transparent;--font:"Poppins";--fh:"Poppins"',
    extra: '',
  },
  'neo-brutal': {
    vars: '--bg:#ffe14d;--surface:#ffffff;--surface2:#ffd3e8;--text:#000000;--muted:#333333;--accent:#ff4d8d;--ink:#000000;--accent2:#007a5a;--line:#000000;--radius:0px;--rsm:0px;--bw:3px;--shadow:6px 6px 0 #000;--btn:#ff4d8d;--btnb:#000;--font:"Space Grotesk";--fh:"Space Grotesk"',
    extra: `
      .btn{box-shadow:4px 4px 0 #000;font-weight:700}
      .btn:active{transform:translate(3px,3px);box-shadow:1px 1px 0 #000}
      .btn.ghost{box-shadow:none}
      .avatar,.close{border:3px solid #000}
    `,
  },
  'editorial-ink': {
    vars: '--bg:#f5f1ea;--surface:#fffdf9;--surface2:#eee8dc;--text:#111111;--muted:#6b6459;--accent:#111111;--ink:#ffffff;--accent2:#b4492d;--line:#d6cdbd;--radius:2px;--rsm:2px;--bw:1px;--shadow:0 1px 0 rgba(0,0,0,.06);--btn:#111111;--btnb:transparent;--font:"Inter";--fh:"Playfair Display"',
    extra: `
      .amt{font-weight:700}
      .btn{letter-spacing:.06em;text-transform:uppercase;font-size:12px}
    `,
  },
  'cyber-neon': {
    vars: '--bg:#07060d;--surface:#0e0c1a;--surface2:#171330;--text:#e8e6ff;--muted:#8d87bd;--accent:#ff2bd6;--ink:#16001c;--accent2:#00f0ff;--line:#3a2a66;--radius:6px;--rsm:4px;--bw:1px;--shadow:0 0 30px rgba(255,43,214,.22);--btn:linear-gradient(90deg,#ff2bd6,#8a2bff);--btnb:transparent;--font:"Rajdhani";--fh:"Orbitron"',
    extra: `
      .card,.sh,.paper,.win{box-shadow:0 0 0 1px #3a2a66,0 0 26px rgba(0,240,255,.14)}
      .amt{text-shadow:0 0 16px var(--accent)}
      .btn{text-transform:uppercase;letter-spacing:.08em;font-weight:700}
    `,
  },
  'aurora-glass': {
    vars: '--bg:radial-gradient(900px 520px at 8% 0%,rgba(124,58,237,.45),transparent),radial-gradient(800px 520px at 100% 100%,rgba(6,182,212,.4),transparent),#0a0f1f;--surface:rgba(255,255,255,.07);--surface2:rgba(255,255,255,.1);--text:#eef2ff;--muted:#a9b6d8;--accent:#67e8f9;--ink:#06222b;--accent2:#c4b5fd;--line:rgba(255,255,255,.18);--radius:26px;--rsm:14px;--bw:1px;--shadow:0 20px 60px rgba(0,0,0,.35);--btn:linear-gradient(135deg,#22d3ee,#a78bfa);--btnb:transparent;--font:"Outfit";--fh:"Outfit"',
    extra: `
      .card,.sh,.paper,.win{backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px)}
      &:not(.is-preview){background-attachment:fixed}
    `,
  },
  'sunset-pop': {
    vars: '--bg:linear-gradient(160deg,#fff1e6,#ffe0ec);--surface:#ffffff;--surface2:#fff1e8;--text:#3a1f2b;--muted:#9a6b7c;--accent:#f97316;--ink:#ffffff;--accent2:#db2777;--line:#ffd9c2;--radius:28px;--rsm:16px;--bw:1px;--shadow:0 18px 45px rgba(236,72,153,.2);--btn:linear-gradient(135deg,#f97316,#ec4899);--btnb:transparent;--font:"DM Sans";--fh:"DM Sans"',
    extra: '',
  },
};

function scopeSelectors(scope: string, css: string): string {
  // Replaces top-level selectors inside blocks cleanly for explicit scoping under `.tpl-<id>`
  return css
    .replace(/@keyframes\s+([a-zA-Z0-9_-]+)/g, `@keyframes ${scope}-$1`)
    .replace(/animation:\s*([a-zA-Z0-9_-]+)/g, `animation:${scope}-$1`)
    .replace(/animation-name:\s*([a-zA-Z0-9_-]+)/g, `animation-name:${scope}-$1`);
}

function prefixCss(scope: string, block: string): string {
  const s = `.${scope}`;
  // Process line-by-line / rule blocks for deterministic non-nested CSS
  return block
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n')
    .replace(/(^|\})\s*([^@{}][^{]*)\{/g, (_m, brace, selectorList: string) => {
      const prefixed = selectorList
        .split(',')
        .map((sel) => {
          const t = sel.trim();
          if (!t) return '';
          if (t.startsWith('&')) return t.replace('&', s);
          if (t === '.tpl-root') return s;
          if (t.startsWith('from') || t.startsWith('to') || /^\d+%$/.test(t)) return t;
          return `${s} ${t}`;
        })
        .filter(Boolean)
        .join(',');
      return `${brace ? brace + '\n' : ''}${prefixed}{`;
    });
}

const LAYOUT_CSS: Record<LayoutArchetypeKey, string> = {
  l1: `
    .l1{max-width:430px;margin:0 auto;padding:18px 16px 56px;display:flex;flex-direction:column;gap:14px}
    .l1 .hd{display:flex;align-items:center;gap:12px}
    .l1 .hd .mrow{flex:1}
    .l1 .qc{display:flex;flex-direction:column;align-items:center;gap:18px;padding:28px 20px}
    .l1 .amtc{text-align:center;padding:4px 0}
  `,
  l3: `
    .l3{min-height:100vh;display:flex;align-items:flex-end;justify-content:center;background:linear-gradient(rgba(0,0,0,.5),rgba(0,0,0,.5)),var(--bg)}
    &.is-preview .l3{min-height:100%;padding-top:24px}
    .l3 .sh{width:100%;max-width:480px;background:var(--surface);border:var(--bw) solid var(--line);border-bottom:0;border-radius:calc(var(--radius) + 10px) calc(var(--radius) + 10px) 0 0;padding:10px 20px 54px;box-shadow:var(--shadow);animation:hpUp .5s cubic-bezier(.2,.9,.3,1)}
    .l3 .grab{width:46px;height:5px;border-radius:9px;background:var(--line);margin:4px auto 16px}
    .l3 .mid{display:flex;gap:18px;align-items:center;margin:20px 0 16px;--qrs:150px}
    .l3 .info{flex:1;min-width:0;display:flex;flex-direction:column;gap:12px}
    .l3 .info .amt{font-size:38px}
    .l3 .info .txn{margin:0}
    .l3 .acts{justify-content:flex-start;margin-bottom:16px}
    @media(max-width:390px){.l3 .mid{flex-direction:column;text-align:center;--qrs:175px}.l3 .acts{justify-content:center}}
  `,
  l5: `
    .l5{max-width:440px;margin:0 auto;padding:16px 16px 56px;display:flex;flex-direction:column;gap:14px}
    .l5 .top{display:flex;align-items:center;gap:12px}
    .l5 .top .mrow{flex:1}
    .l5 .sum{display:flex;justify-content:space-between;align-items:center;padding:18px 20px;gap:12px}
    .l5 .sum .sname{font-size:18px;font-weight:700;margin-top:4px}
    .l5 .sum .amt{font-size:32px}
    .l5 .tabs{display:grid;grid-template-columns:1fr 1fr;background:var(--surface2);border:var(--bw) solid var(--line);border-radius:var(--rsm);padding:4px;gap:4px}
    .l5 .tabs button{border:0;background:transparent;color:var(--muted);padding:12px;border-radius:calc(var(--rsm) - 2px);font:700 13px var(--font),sans-serif;cursor:pointer}
    .l5 .tabs button.on{background:var(--btn);color:var(--ink)}
    .l5 .pane{display:none;padding:22px 20px}
    .l5 .pane.on{display:flex;flex-direction:column;align-items:center;gap:18px}
    .l5 .pane .tm{width:100%}
    .l5 ol{align-self:stretch;padding-left:20px;font-size:13px;color:var(--muted);display:flex;flex-direction:column;gap:6px}
    .l5 .pane .utr{width:100%}
  `,
  l6: `
    .l6{max-width:440px;margin:0 auto;min-height:100vh}
    &.is-preview .l6{min-height:100%}
    .l6 .hero{background:linear-gradient(150deg,var(--accent),var(--accent2));color:var(--ink);padding:22px 22px 120px;border-radius:0 0 40px 40px;position:relative;overflow:hidden}
    .l6 .hero::after{content:"";position:absolute;right:-70px;top:-60px;width:230px;height:230px;border-radius:50%;background:rgba(255,255,255,.15)}
    .l6 .hero::before{content:"";position:absolute;left:-50px;bottom:-70px;width:180px;height:180px;border-radius:50%;background:rgba(255,255,255,.1)}
    .l6 .hero .mrow,.l6 .hero .amt,.l6 .hero .lbl{position:relative;z-index:1}
    .l6 .hero .avatar{background:rgba(0,0,0,.35);color:#fff}
    .l6 .hero .close{background:rgba(255,255,255,.25);color:var(--ink);border-color:transparent}
    .l6 .hero .vbadge{color:var(--ink);opacity:.85}
    .l6 .hero .lbl{font-size:12px;letter-spacing:.18em;text-transform:uppercase;opacity:.8;margin:30px 0 8px}
    .l6 .hero .amt{font-size:56px}
    .l6 .float{margin:-92px 16px 0;position:relative;z-index:2;padding:24px;display:flex;flex-direction:column;align-items:center;gap:16px}
    .l6 .below{padding:16px 16px 60px;display:flex;flex-direction:column;gap:14px}
  `,
  l7: `
    .l7{max-width:920px;margin:0 auto;padding:20px 14px 60px;display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
    .l7 .t{padding:20px;min-width:0}
    .l7 .t-m{grid-column:1/3}
    .l7 .t-a{grid-column:3/5}
    .l7 .t-q{grid-column:1/3;grid-row:2/5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;--qrs:230px}
    .l7 .t-t,.l7 .t-i,.l7 .t-u{grid-column:3/5}
    .l7 .t-m .mrow{height:100%}
    .l7 .t-a .amt{margin-top:8px;font-size:40px}
    .l7 .chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
    .l7 .chips span{background:var(--surface2);border:var(--bw) solid var(--line);border-radius:99px;padding:6px 14px;font-size:12.5px;font-weight:600}
    &.is-preview-mobile .l7{grid-template-columns:1fr}
    &.is-preview-mobile .l7 .t{grid-column:auto!important;grid-row:auto!important}
    &.is-preview-mobile .l7 .t-q{--qrs:200px}
    @media(max-width:700px){
      .l7{grid-template-columns:1fr}
      .l7 .t{grid-column:auto!important;grid-row:auto!important}
      .l7 .t-q{--qrs:200px}
    }
  `,
  l9: `
    .l9{max-width:440px;margin:0 auto;padding:22px 16px 70px;display:flex;flex-direction:column;align-items:center;gap:18px;text-align:center}
    .l9 .head{display:flex;align-items:center;gap:12px;width:100%}
    .l9 .head .mrow{flex:1;text-align:left}
    .l9 .orb{position:relative;width:min(320px,82vw);height:min(320px,82vw);display:grid;place-items:center;margin:8px 0 14px;--qrs:min(168px,44vw)}
    .l9 .orb svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}
    .l9 .orb .rb{stroke-width:5}
    .l9 .orb .rf{stroke-width:5;filter:drop-shadow(0 0 6px var(--accent))}
    .l9 .orb .tl{position:absolute;bottom:-12px;background:var(--surface);border:var(--bw) solid var(--line);padding:6px 18px;border-radius:99px;font:700 15px var(--fh),sans-serif;box-shadow:var(--shadow)}
    .l9 details{width:100%;padding:16px 18px;text-align:left}
    .l9 summary{cursor:pointer;font-weight:700;font-size:14px;list-style:none;display:flex;justify-content:space-between;align-items:center}
    .l9 summary::-webkit-details-marker{display:none}
    .l9 summary::after{content:"＋";color:var(--accent)}
    .l9 details[open] summary::after{content:"－"}
    .l9 details .utr{margin-top:16px}
  `,
  l10: `
    .l10{max-width:430px;margin:0 auto;padding:18px 16px 60px;display:flex;flex-direction:column;gap:16px}
    .l10 .wc{border-radius:calc(var(--radius) + 4px);padding:22px;color:var(--ink);background:linear-gradient(135deg,var(--accent),var(--accent2));position:relative;overflow:hidden;min-height:200px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:var(--shadow)}
    .l10 .wc::before{content:"";position:absolute;right:-40px;top:-50px;width:190px;height:190px;border-radius:50%;background:rgba(255,255,255,.16)}
    .l10 .wc::after{content:"";position:absolute;right:30px;bottom:-80px;width:170px;height:170px;border-radius:50%;background:rgba(255,255,255,.1)}
    .l10 .wc>*{position:relative;z-index:1}
    .l10 .wtop{display:flex;justify-content:space-between;align-items:center}
    .l10 .wtop b{letter-spacing:.2em;font-size:13px}
    .l10 .wc .avatar{background:rgba(0,0,0,.35);color:#fff;width:40px;height:40px}
    .l10 .chip{width:42px;height:31px;border-radius:7px;background:linear-gradient(135deg,#f6e3a1,#c9a54b)}
    .l10 .num{font-family:'JetBrains Mono',monospace;letter-spacing:.12em;font-size:13px;margin-top:10px;opacity:.9;word-break:break-all}
    .l10 .wbot{display:flex;justify-content:space-between;align-items:flex-end;gap:10px}
    .l10 .wbot .amt{font-size:34px}
    .l10 .wbot .nm{font-weight:700;font-size:15px}
    .l10 .wc .vbadge{color:var(--ink);opacity:.85}
    .l10 .qrrow{display:grid;grid-template-columns:auto 1fr;gap:18px;align-items:center;padding:18px;--qrs:140px}
    .l10 .qrrow .digwrap{flex-direction:column;align-items:flex-start;gap:8px}
    .l10 .qrrow .ringwrap{flex-wrap:wrap}
    .l10 .quick{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
    .l10 .quick.single{grid-template-columns:1fr}
    .l10 .quick .btn{flex-direction:column;padding:13px 6px;font-size:12px;gap:4px}
    @media(max-width:360px){.l10 .qrrow{grid-template-columns:1fr;justify-items:center;text-align:center}.l10 .qrrow .digwrap{align-items:center}}
  `,
};

export function buildScopedTemplateCss(
  templateId: string,
  styleKey: StyleThemeKey,
  layoutKey: LayoutArchetypeKey
): string {
  const scope = `tpl-${templateId}`;
  const style = STYLE_CSS[styleKey];
  const baseBlock = `
    .tpl-root{${style.vars};min-height:100vh;width:100%;font-family:var(--font),system-ui,sans-serif;background:var(--bg);color:var(--text);-webkit-font-smoothing:antialiased;line-height:1.35;overflow-x:hidden;position:relative;display:flex;flex-direction:column}
    .tpl-root .tpl-inner{flex:1;width:100%}
    &.is-preview{min-height:100%;flex:1}
    &.is-preview-sheet{height:100%;max-height:100%;overflow:hidden}
    &.is-blur .tpl-inner{filter:blur(5px)}
    *{box-sizing:border-box}
    [hidden]{display:none!important}
    .h{font-family:var(--fh),var(--font),sans-serif}
    .mut{color:var(--muted);font-size:11px;letter-spacing:.1em;text-transform:uppercase;font-weight:600}
    .card{background:var(--surface);border:var(--bw) solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow)}
    .p{padding:18px}
    .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;border:var(--bw) solid var(--btnb);background:var(--btn);color:var(--ink);font:600 14px var(--font),sans-serif;padding:12px 18px;border-radius:var(--rsm);text-decoration:none;transition:.15s;white-space:nowrap}
    .btn:hover{filter:brightness(1.07)}
    .btn:disabled{opacity:.6;cursor:wait}
    .btn.ghost{background:transparent;color:var(--text);border:var(--bw) solid var(--line)}
    .input{background:var(--surface2);border:var(--bw) solid var(--line);border-radius:var(--rsm);padding:13px 14px;color:var(--text);font:500 14px var(--font),sans-serif;outline:none;width:100%}
    .input:focus{border-color:var(--accent)}
    .input.is-err{border-color:#ef4444;animation:hpShake .4s}
    .input::placeholder{color:var(--muted);opacity:.75}
    .avatar{width:46px;height:46px;border-radius:50%;background:var(--accent);color:var(--ink);display:grid;place-items:center;font:800 19px var(--fh),sans-serif;overflow:hidden;flex:none}
    .avatar img{width:100%;height:100%;object-fit:cover}
    .vbadge{display:block;font-size:10.5px;font-weight:700;color:var(--accent2);letter-spacing:.07em;margin-top:2px}
    .tlabel{font-size:12px;color:var(--muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .close{width:36px;height:36px;border-radius:50%;border:var(--bw) solid var(--line);background:var(--surface2);color:var(--text);cursor:pointer;flex:none;font-size:14px;display:grid;place-items:center}
    .amt{font-size:46px;font-weight:800;line-height:1;letter-spacing:-.02em}
    .amt .dec{font-size:.5em;opacity:.65;font-weight:600}
    .txn{font-size:11px;color:var(--muted);margin-top:8px}
    .txn code{font-family:'JetBrains Mono',monospace;letter-spacing:.04em;color:var(--text);opacity:.85;word-break:break-all}
    .acts{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
    .mrow{display:flex;align-items:center;gap:12px;min-width:0}
    .mrow .who{flex:1;min-width:0}
    .mrow h1{font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0}
    .qr-img{display:block;width:100%;height:100%;object-fit:contain}
    .qrframe{position:relative;background:#fff;padding:14px;border-radius:calc(var(--rsm) + 2px);display:inline-block;line-height:0;flex:none}
    .qrframe .qr-slot{width:var(--qrs,200px);height:var(--qrs,200px);display:grid;place-items:center}
    .qrframe .qr-slot svg{width:100%!important;height:100%!important;display:block}
    .qf1{border-radius:4px;padding:16px}
    .qf1::before{content:"";position:absolute;inset:-7px;pointer-events:none;background:linear-gradient(var(--accent),var(--accent)) 0 0/24px 4px no-repeat,linear-gradient(var(--accent),var(--accent)) 0 0/4px 24px no-repeat,linear-gradient(var(--accent),var(--accent)) 100% 0/24px 4px no-repeat,linear-gradient(var(--accent),var(--accent)) 100% 0/4px 24px no-repeat,linear-gradient(var(--accent),var(--accent)) 0 100%/24px 4px no-repeat,linear-gradient(var(--accent),var(--accent)) 0 100%/4px 24px no-repeat,linear-gradient(var(--accent),var(--accent)) 100% 100%/24px 4px no-repeat,linear-gradient(var(--accent),var(--accent)) 100% 100%/4px 24px no-repeat}
    .qf2{outline:2px dashed var(--accent);outline-offset:5px}
    .qf3{box-shadow:0 0 0 4px var(--surface),0 0 0 7px var(--accent),0 0 32px color-mix(in srgb,var(--accent) 55%,transparent)}
    .qf4{border-top:10px solid var(--accent);border-radius:8px;padding-top:12px}
    .tm small{display:block;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);font-weight:600}
    .tm.is-low b,.tm.is-low .tl,.tl.is-low{color:#ef4444!important;animation:hpTimerLow 1s infinite}
    .ringwrap{display:flex;align-items:center;gap:16px}
    .tmtxt span{font-size:13px;color:var(--muted);display:block;margin-top:4px}
    .ringt{position:relative;width:var(--rs,78px);height:var(--rs,78px);flex:none}
    .ringt svg{width:100%;height:100%;transform:rotate(-90deg)}
    .rb{fill:none;stroke:color-mix(in srgb,var(--text) 13%,transparent);stroke-width:6}
    .rf{fill:none;stroke:var(--accent);stroke-width:6;stroke-linecap:round;transition:stroke-dashoffset 1s linear}
    .tm.is-low .rf{stroke:#ef4444}
    .ringt b{position:absolute;inset:0;display:grid;place-items:center;font:700 15px var(--fh),sans-serif;font-variant-numeric:tabular-nums}
    .barrow{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:9px}
    .barrow b{font:800 20px var(--fh),sans-serif;font-variant-numeric:tabular-nums}
    .track{height:9px;background:color-mix(in srgb,var(--text) 11%,transparent);border-radius:99px;overflow:hidden}
    .track i{display:block;height:100%;width:100%;background:linear-gradient(90deg,var(--accent),var(--accent2));transition:width 1s linear;border-radius:99px}
    .tm.is-low .track i{background:#ef4444}
    .digwrap{display:flex;align-items:center;justify-content:space-between;gap:14px}
    .dg{display:flex;align-items:center;gap:6px}
    .dg b{background:var(--surface2);border:var(--bw) solid var(--line);border-radius:var(--rsm);padding:8px 12px;font:800 24px var(--fh),sans-serif;min-width:54px;text-align:center;font-variant-numeric:tabular-nums}
    .dg em{font-style:normal;font-weight:800;color:var(--accent);font-size:22px}
    .utrlabel{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--accent2);margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
    .utrrow{display:flex;gap:10px}
    .utrrow .input{flex:1;min-width:0}
    .msg{font-size:12.5px;min-height:16px;margin-top:8px}
    .msg.err{color:#ef4444}
    .msg.ok{color:#22c55e}
    .hint{font-size:12px;color:var(--muted);margin-top:6px}
    .uniq-pill{margin-top:8px;padding:7px 12px;border-radius:var(--rsm);background:color-mix(in srgb,var(--accent) 12%,transparent);border:1px solid color-mix(in srgb,var(--accent) 35%,transparent);font-size:11.5px;font-weight:600;color:var(--text);display:inline-block}
    .pleft-pill{margin-top:6px;padding:3px 10px;border-radius:99px;background:var(--surface2);border:1px solid var(--line);font-size:10.5px;font-weight:700;color:var(--muted);display:inline-block}
    .test-pill{margin-top:8px;padding:5px 11px;border-radius:8px;background:rgba(245,158,11,.16);border:1px solid rgba(245,158,11,.4);color:#f59e0b;font-size:11px;font-weight:700;display:inline-flex;align-items:center;gap:6px}
    .meta-foot{text-align:center;font-size:11.5px;color:var(--muted);line-height:1.65;margin-top:6px;padding:0 8px}
    .meta-foot button{background:none;border:0;padding:0;color:var(--accent2);font:700 11.5px var(--font),sans-serif;cursor:pointer;text-decoration:underline}
    .fill-test-btn{font:700 11px var(--font),sans-serif;padding:4px 9px;border-radius:6px;background:var(--surface2);border:1px solid var(--line);color:var(--text);cursor:pointer}
    .sim-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}
    .sim-btn{padding:10px 8px;border-radius:var(--rsm);border:var(--bw) solid var(--line);font:700 12px var(--font),sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px}
    .sim-btn:disabled{opacity:.55;cursor:not-allowed}
    .sim-ok{background:#059669;color:#fff;border-color:#059669}
    .sim-fail{background:#e11d48;color:#fff;border-color:#e11d48}
    .sim-cancel{background:var(--surface2);color:var(--text)}
    .note-txt{font-size:12px;color:var(--muted);margin-top:6px;line-height:1.45}
  `;

  const prefixed = prefixCss(scope, `${baseBlock}\n${LAYOUT_CSS[layoutKey]}\n${style.extra}`);
  const keyframes = `
    @keyframes hpUp{from{transform:translateY(60%);opacity:0}}
    @keyframes hpShake{20%,60%{transform:translateX(-5px)}40%,80%{transform:translateX(5px)}}
    @keyframes hpTimerLow{50%{opacity:.48}}
    @media(prefers-reduced-motion:reduce){.${scope} *{animation:none!important;transition-duration:.001ms!important}}
  `;
  return scopeSelectors(scope, `${prefixed}\n${keyframes}`);
}
