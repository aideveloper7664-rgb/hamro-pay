import React, { useEffect, useMemo, useState } from 'react';
import type { PaymentFlowShellProps } from '../../PaymentFlowShell';
import type { PayFlowController } from '../usePayFlow';

export type LinkIntroStyle = 'i1' | 'i2' | 'i3' | 'i5';
export type LinkSuccessStyle = 's1' | 's2' | 's8' | 's9';
export type LinkOutroStyle = 'k1' | 'k8' | 'k9';

export interface LinkStageVariant {
  intro: LinkIntroStyle;
  success: LinkSuccessStyle;
  outro: LinkOutroStyle;
}

const TEMPLATE_STAGE_MAP: Record<string, LinkStageVariant> = {
  default: { intro: 'i1', success: 's1', outro: 'k1' },
  'ticket-stub-arctic-white': { intro: 'i1', success: 's1', outro: 'k1' },
  'ticket-stub-obsidian-gold': { intro: 'i2', success: 's9', outro: 'k8' },
  'split-panel-ocean-navy': { intro: 'i2', success: 's1', outro: 'k1' },
  'split-panel-mint-fresh': { intro: 'i1', success: 's2', outro: 'k1' },
  'terminal-cyber-neon': { intro: 'i5', success: 's2', outro: 'k9' },
  'terminal-forest-moss': { intro: 'i5', success: 's1', outro: 'k9' },
  'receipt-editorial-ink': { intro: 'i1', success: 's1', outro: 'k1' },
  'receipt-desert-sand': { intro: 'i2', success: 's9', outro: 'k1' },
  'island-aurora-glass': { intro: 'i2', success: 's2', outro: 'k8' },
  'island-lavender-cloud': { intro: 'i1', success: 's9', outro: 'k8' },
  'timeline-midnight-violet': { intro: 'i5', success: 's1', outro: 'k9' },
  'timeline-rose-quartz': { intro: 'i2', success: 's2', outro: 'k9' },
  'poster-neo-brutal': { intro: 'i3', success: 's8', outro: 'k8' },
  'poster-lime-punch': { intro: 'i3', success: 's8', outro: 'k8' },
  'dock-sunset-pop': { intro: 'i1', success: 's2', outro: 'k1' },
  'dock-plum-wine': { intro: 'i2', success: 's9', outro: 'k1' },
  'card-stack-candy-pop': { intro: 'i3', success: 's9', outro: 'k8' },
  'card-stack-coffee-cream': { intro: 'i1', success: 's1', outro: 'k8' },
  'ledger-slate-mono': { intro: 'i5', success: 's1', outro: 'k9' },
  'ledger-ice-blue': { intro: 'i5', success: 's2', outro: 'k9' },
};

export const getLinkStageVariant = (templateId: string): LinkStageVariant =>
  TEMPLATE_STAGE_MAP[templateId] || { intro: 'i1', success: 's1', outro: 'k1' };

const PROGRESS_STEPS = [0, 28, 56, 78, 92, 100];
const CONFETTI_FALLBACK = ['#2563eb', '#06b6d4', '#facc15', '#ffffff'];

export function buildLinkStagesCss(templateId: string): string {
  const s = `.tpl-${templateId}`;
  return `
${s}{
  --a:var(--accent);
  --a2:var(--accent2);
  --on-a:var(--ink);
  --soft:var(--surface2);
  --grad:linear-gradient(135deg,var(--accent),var(--accent2));
  --ok:#22c55e;
  --ok-soft:color-mix(in srgb,#22c55e 16%,transparent);
  --ok-ink:color-mix(in srgb,#22c55e 82%,var(--text));
}
${s}.has-stage-cover.is-preview{min-height:600px}
${s} .hp-zi,${s} .hp-zs,${s} .hp-zl{
  position:fixed;inset:0;font-family:var(--font),system-ui,sans-serif;
  background:var(--bg);color:var(--text);line-height:1.4;
}
${s}.is-preview .hp-zi,${s}.is-preview .hp-zs,${s}.is-preview .hp-zl{
  position:absolute;inset:0;height:100%;min-height:100%;width:100%;
}
${s} .hp-zi{
  z-index:50;display:grid;place-items:center;overflow:hidden;
  transition:opacity .55s ease,transform .55s cubic-bezier(.4,0,.2,1),visibility 0s .55s;
}
${s} .hp-zi.out{opacity:0;visibility:hidden;transform:scale(1.05);pointer-events:none}
${s} .hp-zi .logo,${s} .hp-zs .logo,${s} .hp-zl .logo{
  width:var(--ls,44px);height:var(--ls,44px);border-radius:32%;
  background:var(--grad);color:var(--on-a);display:grid;place-items:center;flex:none;
}
${s} .hp-zi .logo .ic{width:52%;height:52%}
${s} .hp-zi .i1 .lg,${s} .hp-zi .i2 .lg{display:flex;justify-content:center}
${s} .hp-zi .ic,${s} .hp-zs .ic,${s} .hp-zl .ic{
  width:1.15em;height:1.15em;flex:none;fill:none;stroke:currentColor;
  stroke-width:2;stroke-linecap:round;stroke-linejoin:round;
}
${s} .hp-zi .ic.fl,${s} .hp-zs .ic.fl{fill:currentColor;stroke:none}
${s} .hp-zi .icap{
  position:absolute;bottom:28px;left:16px;right:16px;text-align:center;
  font-size:13px;color:var(--muted);opacity:0;animation:hpZicap-${templateId} .7s .9s forwards;z-index:5;
}
${s} .hp-zi .icap b{color:var(--text)}
${s} .hp-zi.in2 .icap,${s} .hp-zi.in2 .icap b{color:var(--on-a)}
${s} .hp-zi .zpay{
  position:absolute;bottom:74px;left:50%;transform:translateX(-50%);
  display:flex;align-items:center;justify-content:center;gap:9px;
  min-width:210px;padding:15px 34px;border-radius:var(--rsm,14px);
  background:var(--btn,var(--accent));color:var(--ink);
  border:var(--bw,1px) solid var(--btnb,transparent);
  font:700 16px var(--font),sans-serif;letter-spacing:.2px;cursor:pointer;z-index:6;
  opacity:0;
  animation:hpZpin-${templateId} .6s var(--pd,1.1s) cubic-bezier(.2,.8,.2,1) forwards,hpZpglow-${templateId} 2.2s calc(var(--pd,1.1s) + .8s) ease-in-out infinite;
  box-shadow:0 16px 30px -10px var(--accent);
}
${s} .hp-zi .zpay .ic{width:18px;height:18px}
${s} .hp-zi .zpay:hover{filter:brightness(1.07)}
${s} .hp-zi .zpay:active{transform:translateX(-50%) scale(.97)}
${s} .hp-zi.in2 .zpay{background:var(--on-a);color:var(--a);box-shadow:0 16px 30px -10px rgba(0,0,0,.4)}
@media(max-height:640px){${s} .hp-zi .zpay{bottom:58px}${s} .hp-zi .icap{bottom:20px}}
${s}.is-preview .hp-zi .zpay{bottom:58px}
${s}.is-preview .hp-zi .icap{bottom:18px}
${s}.is-preview .hp-zi .i1,${s}.is-preview .hp-zi .i2,${s}.is-preview .hp-zi .i3,${s}.is-preview .hp-zi .i5{padding-bottom:112px}

${s} .hp-zi .i1{text-align:center;padding:0 20px 80px}
${s} .hp-zi .i1 .lg .logo{--ls:84px;animation:hpZpop-${templateId} .7s cubic-bezier(.34,1.56,.64,1) both;box-shadow:0 22px 40px -14px var(--a)}
${s} .hp-zi .i1 .wm{font-size:42px;font-weight:800;letter-spacing:-1.5px;margin-top:20px;display:flex;justify-content:center;font-family:var(--fh),var(--font),sans-serif}
${s} .hp-zi .i1 .wm span{display:inline-block;opacity:0;transform:translateY(24px);animation:hpZrise-${templateId} .55s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:calc(.45s + var(--n) * .07s)}
${s} .hp-zi .i1 .wm span:nth-child(n+6){color:var(--a)}
${s} .hp-zi .i1 .tg{margin-top:10px;font-size:12.5px;letter-spacing:.22em;text-transform:uppercase;color:var(--muted);font-weight:600;opacity:0;animation:hpZfade-${templateId} .6s 1.15s forwards}

${s} .hp-zi .disc{position:absolute;left:50%;top:50%;width:140px;height:140px;margin:-70px 0 0 -70px;border-radius:50%;background:var(--grad);transform:scale(0);animation:hpZiris-${templateId} 1.1s cubic-bezier(.7,0,.2,1) .1s forwards}
${s} .hp-zi .i2{position:relative;text-align:center;color:var(--on-a);padding:0 20px 80px;z-index:2}
${s} .hp-zi .i2 .logo{--ls:82px;background:rgba(255,255,255,.22);color:var(--on-a);box-shadow:inset 0 0 0 2px rgba(255,255,255,.4);opacity:0;animation:hpZpop-${templateId} .6s cubic-bezier(.34,1.56,.64,1) .65s both}
${s} .hp-zi .i2 h1{font-size:40px;font-weight:800;letter-spacing:-1.2px;margin-top:18px;opacity:0;animation:hpZfade-${templateId} .6s .95s forwards;font-family:var(--fh),var(--font),sans-serif}
${s} .hp-zi .i2 p{margin-top:6px;font-size:14px;opacity:0;animation:hpZfade-${templateId} .6s 1.15s forwards}

${s} .hp-zi .i3{text-align:center;position:relative;display:flex;flex-direction:column;align-items:center;padding:0 20px 80px}
${s} .hp-zi .i3 .gl{position:absolute;top:0;width:190px;height:190px;border-radius:50%;background:radial-gradient(closest-side,var(--a),transparent);opacity:0;animation:hpZglow-${templateId} 2.2s .4s ease-out forwards}
${s} .hp-zi .i3 svg{width:112px;height:112px;position:relative;stroke:var(--a);stroke-width:.8;stroke-linejoin:round;stroke-dasharray:62;stroke-dashoffset:62;fill:transparent;animation:hpZdraw-${templateId} 1s ease forwards,hpZfill-${templateId} .5s .95s forwards}
${s} .hp-zi .i3 h1{font-size:36px;font-weight:800;letter-spacing:5px;padding-left:5px;margin-top:14px;opacity:0;animation:hpZcond-${templateId} .8s 1.05s cubic-bezier(.2,.8,.2,1) forwards;position:relative;font-family:var(--fh),var(--font),sans-serif}
${s} .hp-zi .i3 h1 em{font-style:normal;color:var(--a)}

${s} .hp-zi .i5{text-align:center;padding:0 20px 80px}
${s} .hp-zi .i5 .rg{width:142px;height:142px;position:relative;display:grid;place-items:center;margin:0 auto}
${s} .hp-zi .i5 .rg>svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg);fill:none;stroke-linecap:round}
${s} .hp-zi .i5 .t{stroke:var(--soft);stroke-width:5}
${s} .hp-zi .i5 .r{stroke:var(--a);stroke-width:5;stroke-dasharray:327;stroke-dashoffset:327;animation:hpZdraw-${templateId} 1.4s .15s cubic-bezier(.5,0,.2,1) forwards}
${s} .hp-zi .i5 .logo{--ls:76px;animation:hpZpop-${templateId} .55s .1s both,hpZbeat-${templateId} 1.1s 1.45s ease-in-out}
${s} .hp-zi .i5 .st{position:relative;height:22px;margin-top:18px;font-size:13px;font-weight:700}
${s} .hp-zi .i5 .st span{position:absolute;left:0;right:0}
${s} .hp-zi .i5 .st .a{color:var(--muted);animation:hpZiout-${templateId} .3s 1.25s forwards}
${s} .hp-zi .i5 .st .b{color:var(--ok-ink);opacity:0;animation:hpZfade-${templateId} .4s 1.4s forwards}
${s} .hp-zi .i5 h1{font-size:28px;font-weight:800;margin-top:12px;letter-spacing:-.5px;opacity:0;animation:hpZfade-${templateId} .55s 1.45s forwards;font-family:var(--fh),var(--font),sans-serif}

${s} .hp-zs{
  z-index:51;display:grid;place-items:center;padding:24px 18px;text-align:center;overflow-y:auto;
  animation:hpZfade-${templateId} .35s both;
}
${s} .hp-zs .zst{display:flex;flex-direction:column;align-items:center;gap:6px;width:min(380px,100%)}
${s} .hp-zs .zbx{position:relative;display:grid;place-items:center;min-height:158px;width:100%}
${s} .hp-zs .zb{position:absolute;inset:0;pointer-events:none;overflow:visible}
${s} .hp-zs .cp-piece{position:absolute;left:50%;top:50%;border-radius:2px;opacity:0;animation:hpZburst-${templateId} 1.1s cubic-bezier(.2,.8,.3,1) both}
${s} .hp-zs h2{font:800 24px var(--fh),var(--font),sans-serif;letter-spacing:-.4px;margin-top:4px;opacity:0;transform:translateY(8px);animation:hpZin-${templateId} .5s .75s forwards}
${s} .hp-zs .zamt{font:800 44px var(--fh),var(--font),sans-serif;letter-spacing:-1px;color:var(--accent);opacity:0;transform:translateY(8px);animation:hpZin-${templateId} .5s .9s forwards}
${s} .hp-zs .zmer{font-size:14px;color:var(--muted);opacity:0;transform:translateY(8px);animation:hpZin-${templateId} .5s 1.05s forwards}
${s} .hp-zs .zmer b{color:var(--text)}
${s} .hp-zs .zsub{font-size:12px;color:var(--muted);word-break:break-word;max-width:320px;opacity:0;transform:translateY(8px);animation:hpZin-${templateId} .5s 1.15s forwards}
${s} .hp-zs .zprog{width:min(300px,100%);margin-top:16px;opacity:0;animation:hpZin-${templateId} .5s 1.2s forwards}
${s} .hp-zs .ztrk{height:8px;border-radius:8px;background:color-mix(in srgb,var(--text) 14%,transparent);overflow:hidden}
${s} .hp-zs .ztrk i{display:block;height:100%;border-radius:8px;background:var(--grad);transition:width .34s linear}
${s} .hp-zs .zlab{display:flex;justify-content:space-between;margin-top:8px;font-size:12px;font-weight:700;color:var(--accent)}

${s} .hp-zs .s1{width:124px;height:124px;fill:none;stroke-linecap:round;stroke-linejoin:round;stroke-width:6}
${s} .hp-zs .s1 .bg{fill:var(--soft);stroke:none;animation:hpZpop-${templateId} .5s both}
${s} .hp-zs .s1 .c{stroke:var(--a);stroke-dasharray:290;stroke-dashoffset:290;transform:rotate(-90deg);transform-box:fill-box;transform-origin:center;animation:hpZdraw-${templateId} .85s .1s cubic-bezier(.6,0,.3,1) forwards}
${s} .hp-zs .s1 .k{stroke:var(--a);stroke-dasharray:80;stroke-dashoffset:80;animation:hpZdraw-${templateId} .45s .75s ease forwards}

${s} .hp-zs .s2{width:130px;height:130px;position:relative;display:grid;place-items:center}
${s} .hp-zs .s2 i{position:absolute;inset:22px;border-radius:50%;border:2px solid var(--a);opacity:0;animation:hpZring-${templateId} 2.2s ease-out infinite}
${s} .hp-zs .s2 i:nth-child(2){animation-delay:.7s}
${s} .hp-zs .s2 i:nth-child(3){animation-delay:1.4s}
${s} .hp-zs .s2 .d{width:80px;height:80px;border-radius:50%;background:var(--grad);color:var(--on-a);display:grid;place-items:center;box-shadow:0 14px 28px -8px var(--a);animation:hpZpop-${templateId} .6s cubic-bezier(.34,1.56,.64,1) both;position:relative}
${s} .hp-zs .s2 .d .ic{width:38px;height:38px;stroke-width:3}

${s} .hp-zs .s8{width:138px;height:138px;position:relative;display:grid;place-items:center}
${s} .hp-zs .s8 .rays{position:absolute;inset:0;animation:hpZspin-${templateId} 16s linear infinite}
${s} .hp-zs .s8 .rays i{position:absolute;left:50%;top:50%;width:3px;height:14px;margin:-7px 0 0 -1.5px;border-radius:3px;background:var(--a);opacity:0;animation:hpZray-${templateId} 1.8s ease-out infinite}
${s} .hp-zs .s8 .rays i:nth-child(even){background:var(--a2);animation-delay:.9s}
${s} .hp-zs .s8 .d{width:76px;height:76px;border-radius:50%;background:var(--grad);color:var(--on-a);display:grid;place-items:center;animation:hpZpop-${templateId} .6s cubic-bezier(.34,1.56,.64,1) both;box-shadow:0 14px 28px -8px var(--a);position:relative}
${s} .hp-zs .s8 .d .ic{width:38px;height:38px;stroke-width:3}

${s} .hp-zs .s9{width:130px;height:130px;position:relative;display:grid;place-items:center}
${s} .hp-zs .s9 .tile{width:92px;height:92px;border-radius:26px;background:var(--grad);color:var(--on-a);display:grid;place-items:center;position:relative;overflow:hidden;z-index:1;animation:hpZpop-${templateId} .6s cubic-bezier(.34,1.56,.64,1) both;box-shadow:0 16px 30px -10px var(--a)}
${s} .hp-zs .s9 .tile .ic{width:44px;height:44px;stroke-width:3}
${s} .hp-zs .s9 .tile::after{content:'';position:absolute;top:-20%;bottom:-20%;width:34px;left:-60px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);transform:skewX(-20deg);animation:hpZshine-${templateId} 2.4s .7s ease-in-out infinite}
${s} .hp-zs .s9 b{position:absolute;bottom:18px;border-radius:50%;background:var(--a);opacity:0;animation:hpZbub-${templateId} 2.4s ease-in infinite}

${s} .hp-zl{
  --zl-ink:var(--text);--r:var(--radius);--rb:var(--rsm,12px);
  --btn-bg:var(--btn,var(--accent));--btn-fg:var(--on-a);
  z-index:52;display:flex;align-items:center;justify-content:center;
  overflow:auto;padding:24px 16px;text-align:left;
  animation:hpZfade-${templateId} .45s both;
}
${s} .hp-zl .zlw{width:100%;max-width:400px;margin:auto}
${s} .hp-zl .lk{padding:26px 22px 24px;text-align:center}
${s} .hp-zl h2{font-size:20px;font-weight:800;letter-spacing:-.2px;font-family:var(--fh),var(--font),sans-serif;margin:0}
${s} .hp-zl .sub{color:var(--muted);font-size:13.5px;margin:4px 0 18px}
${s} .hp-zl .oid{font-size:11.5px;color:var(--muted)}
${s} .hp-zl .oid b{color:var(--zl-ink);font-family:'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace;font-weight:600;word-break:break-all}
${s} .hp-zl .okrow{display:flex;align-items:center;gap:11px;background:var(--ok-soft);color:var(--ok-ink);border-radius:14px;padding:12px 14px;font-size:13px;font-weight:600;text-align:left;margin-bottom:14px}
${s} .hp-zl .okrow .ic{background:var(--ok);color:#fff;border-radius:50%;padding:4px;width:24px;height:24px;stroke-width:3}
${s} .hp-zl button{font:inherit;color:inherit;cursor:pointer;border:0;background:none}

${s} .hp-zl .k1 .badge{width:66px;height:66px;border-radius:50%;background:var(--grad);color:var(--on-a);display:grid;place-items:center;margin:0 auto 14px;box-shadow:0 0 0 9px var(--soft);animation:hpZpop-${templateId} .55s cubic-bezier(.34,1.56,.64,1) both}
${s} .hp-zl .k1 .badge .ic{width:30px;height:30px;stroke-width:3}
${s} .hp-zl .k1 .linkbox{background:var(--soft);border:1px solid var(--line);border-radius:14px;padding:13px 14px;font-family:'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;word-break:break-all;margin-bottom:20px;color:var(--a)}
${s} .hp-zl .k1 .acts{display:flex;justify-content:center;gap:22px;margin-bottom:18px}
${s} .hp-zl .k1 .ab{display:flex;flex-direction:column;align-items:center;gap:7px;font-size:12px;font-weight:600;color:var(--muted)}
${s} .hp-zl .k1 .ab i{width:54px;height:54px;border-radius:50%;display:grid;place-items:center;background:var(--soft);color:var(--a);transition:.15s;font-style:normal}
${s} .hp-zl .k1 .ab:first-child i{background:var(--grad);color:var(--on-a);box-shadow:0 12px 22px -8px var(--a)}
${s} .hp-zl .k1 .ab:hover i{transform:translateY(-2px)}
${s} .hp-zl .k1 .ab .ic{width:21px;height:21px}
${s} .hp-zl .k1 .ab.copied i{background:var(--ok-soft);color:var(--ok-ink)}

${s} .hp-zl .k8 .gc{background:var(--grad);color:var(--on-a);border-radius:calc(var(--r) - 6px);padding:18px 16px 14px;text-align:left;position:relative;overflow:hidden;margin-bottom:14px;box-shadow:0 18px 30px -14px var(--a)}
${s} .hp-zl .k8 .gc::after{content:'';position:absolute;right:-44px;top:-44px;width:150px;height:150px;border-radius:50%;background:rgba(255,255,255,.15);pointer-events:none}
${s} .hp-zl .k8 .gt{font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;opacity:.85;display:flex;gap:6px;align-items:center;position:relative}
${s} .hp-zl .k8 .gl{font-family:'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace;font-size:13px;word-break:break-all;margin:10px 0 16px;position:relative;z-index:1}
${s} .hp-zl .k8 .seg{display:grid;grid-template-columns:repeat(3,1fr);background:rgba(255,255,255,.2);border-radius:12px;overflow:hidden;position:relative;z-index:1}
${s} .hp-zl .k8 .seg button{padding:11px 4px;font-weight:700;font-size:12.5px;display:flex;justify-content:center;gap:5px;align-items:center;color:inherit}
${s} .hp-zl .k8 .seg button+button{border-left:1px solid rgba(255,255,255,.28)}
${s} .hp-zl .k8 .seg button:hover{background:rgba(255,255,255,.2)}
${s} .hp-zl .k8 .seg button.copied{background:var(--ok-soft);color:#fff}
${s} .hp-zl .k8 .oidw{margin-top:4px}

${s} .hp-zl .k9{text-align:left;padding:24px 22px 20px}
${s} .hp-zl .k9 h2{margin-bottom:18px}
${s} .hp-zl .k9 .tl{list-style:none;position:relative;margin:0;padding:0}
${s} .hp-zl .k9 .tl::before{content:'';position:absolute;left:11px;top:8px;bottom:18px;width:2px;background:var(--line)}
${s} .hp-zl .k9 .tl li{position:relative;padding:0 0 20px 40px;animation:hpZin-${templateId} .45s both}
${s} .hp-zl .k9 .tl li:last-child{padding-bottom:4px}
${s} .hp-zl .k9 .tl li:nth-child(2){animation-delay:.18s}
${s} .hp-zl .k9 .tl li:nth-child(3){animation-delay:.35s}
${s} .hp-zl .k9 .tl li::before{content:'';position:absolute;left:3px;top:2px;width:18px;height:18px;border-radius:50%;background:var(--ok);box-shadow:0 0 0 4px var(--ok-soft)}
${s} .hp-zl .k9 .tl li.cur::before{background:var(--a);box-shadow:0 0 0 4px var(--soft);animation:hpZpulse-${templateId} 1.8s ease-in-out infinite}
${s} .hp-zl .k9 b{display:block;font-size:14.5px}
${s} .hp-zl .k9 li>span{font-size:12.5px;color:var(--muted);word-break:break-all}
${s} .hp-zl .k9 .ln{margin:9px 0 12px;padding:11px 12px;border-radius:12px;background:var(--soft);border:1px solid var(--line);font-family:'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;color:var(--a);word-break:break-all}
${s} .hp-zl .k9 .pl{display:flex;gap:8px;flex-wrap:wrap}
${s} .hp-zl .k9 .pl button{padding:9px 14px;border-radius:99px;border:1.5px solid var(--line);font-weight:700;font-size:12.5px;display:inline-flex;gap:6px;align-items:center}
${s} .hp-zl .k9 .pl button:first-child{background:var(--btn-bg);color:var(--btn-fg);border-color:transparent}
${s} .hp-zl .k9 .pl button.copied{background:var(--ok-soft);color:var(--ok-ink);border-color:var(--ok)}

@keyframes hpZpop-${templateId}{0%{transform:scale(0);opacity:0}60%{transform:scale(1.14);opacity:1}100%{transform:scale(1);opacity:1}}
@keyframes hpZspin-${templateId}{to{transform:rotate(360deg)}}
@keyframes hpZdraw-${templateId}{to{stroke-dashoffset:0}}
@keyframes hpZburst-${templateId}{0%{transform:translate(-50%,-50%) translate(0,0) rotate(0);opacity:1}100%{transform:translate(-50%,-50%) translate(var(--tx),var(--ty)) rotate(var(--tr)) scale(.4);opacity:0}}
@keyframes hpZfade-${templateId}{from{opacity:0}to{opacity:1}}
@keyframes hpZin-${templateId}{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes hpZicap-${templateId}{from{opacity:0}to{opacity:1}}
@keyframes hpZpin-${templateId}{from{opacity:0;transform:translateX(-50%) translateY(16px)}to{opacity:1;transform:translateX(-50%)}}
@keyframes hpZpglow-${templateId}{50%{box-shadow:0 16px 30px -10px var(--accent),0 0 0 8px color-mix(in srgb,var(--accent) 22%,transparent)}}
@keyframes hpZrise-${templateId}{to{opacity:1;transform:none}}
@keyframes hpZiris-${templateId}{to{transform:scale(22)}}
@keyframes hpZglow-${templateId}{40%{opacity:.35}100%{opacity:.18;transform:scale(1.3)}}
@keyframes hpZfill-${templateId}{to{fill:var(--a);filter:drop-shadow(0 0 14px var(--a))}}
@keyframes hpZcond-${templateId}{from{opacity:0;letter-spacing:18px}to{opacity:1;letter-spacing:5px}}
@keyframes hpZbeat-${templateId}{50%{transform:scale(1.12)}}
@keyframes hpZiout-${templateId}{to{opacity:0}}
@keyframes hpZring-${templateId}{0%{transform:scale(.8);opacity:.75}100%{transform:scale(1.55);opacity:0}}
@keyframes hpZray-${templateId}{0%{opacity:0;transform:rotate(var(--r)) translateY(-42px) scaleY(.4)}40%{opacity:1}100%{opacity:0;transform:rotate(var(--r)) translateY(-64px) scaleY(1)}}
@keyframes hpZshine-${templateId}{0%{left:-60px}60%,100%{left:130px}}
@keyframes hpZbub-${templateId}{0%{transform:translateY(0) scale(.6);opacity:0}20%{opacity:.75}100%{transform:translateY(-90px) scale(1);opacity:0}}
@keyframes hpZpulse-${templateId}{50%{box-shadow:0 0 0 8px var(--soft)}}
`;
}

const BoltIcon: React.FC<{ wire?: boolean }> = ({ wire }) =>
  wire ? (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M13 2 3 14h9l-1 8 10-12h-9z" />
    </svg>
  ) : (
    <svg className="ic fl" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M13 2 3 14h9l-1 8 10-12h-9z" />
    </svg>
  );

const CheckIcon: React.FC = () => (
  <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

const OpenIcon: React.FC = () => (
  <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M15 3h6v6" />
    <path d="M10 14 21 3" />
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
  </svg>
);

const CopyIcon: React.FC = () => (
  <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
    <rect x="9" y="9" width="12" height="12" rx="2" />
    <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
  </svg>
);

const ShareIcon: React.FC = () => (
  <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" />
    <path d="m16 6-4-4-4 4" />
    <path d="M12 2v13" />
  </svg>
);

const LinkChainIcon: React.FC = () => (
  <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.7 1.7" />
    <path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.7-1.7" />
  </svg>
);

interface LinkTemplateStagesProps {
  templateId: string;
  shellProps: PaymentFlowShellProps;
  flow: PayFlowController;
}

export const useLinkIntroSkippedQuery = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('intro') === '0';
  } catch {
    return false;
  }
};

export const LinkTemplateStages: React.FC<LinkTemplateStagesProps> = ({
  templateId,
  shellProps,
  flow,
}) => {
  const {
    merchantName,
    txnId,
    redirectUrl,
    resultInfo,
    successSubtitle,
    isPreview = false,
    previewStep,
    brandPoweredBy = 'HamroPay',
    onContinueRedirect,
  } = shellProps;

  const variant = getLinkStageVariant(templateId);
  const skipIntroByQuery = useMemo(useLinkIntroSkippedQuery, []);

  // Intro dismissal for live mode (and click feedback if clicked in intro preview)
  const [introDismissed, setIntroDismissed] = useState<boolean>(() => skipIntroByQuery);
  const [introFadingOut, setIntroFadingOut] = useState(false);

  // Success -> Link progress state
  const [progressIdx, setProgressIdx] = useState(0);
  const [liveOutroReady, setLiveOutroReady] = useState(false);
  const [copied, setCopied] = useState(false);

  // Determine which link stage should be shown right now
  const activeStage: 'intro' | 'success' | 'link' | null = (() => {
    if (previewStep) {
      if (previewStep === 'intro') return 'intro';
      if (previewStep === 'success') return 'success';
      if (previewStep === 'link') return 'link';
      return null;
    }
    if (isPreview) {
      return null;
    }
    if (shellProps.isLoading) {
      return null;
    }
    if (flow.effectiveStatus === 'paid') {
      return liveOutroReady ? 'link' : 'success';
    }
    if (flow.effectiveStatus !== 'active') {
      return null;
    }
    if (!introDismissed) {
      return 'intro';
    }
    return null;
  })();

  // Reset intro fade when previewStep switches back to 'intro'
  useEffect(() => {
    if (previewStep === 'intro') {
      setIntroFadingOut(false);
    }
  }, [previewStep]);

  // Run progress bar + transition to link outro when entering 'success' stage
  useEffect(() => {
    if (activeStage !== 'success') {
      setProgressIdx(0);
      return;
    }

    const initialDelay = previewStep === 'success' ? 650 : 950;
    const stepDelay = previewStep === 'success' ? 280 : 350;

    let stepTimer: ReturnType<typeof setInterval> | null = null;
    let doneTimer: ReturnType<typeof setTimeout> | null = null;

    const startTimer = setTimeout(() => {
      let idx = 0;
      stepTimer = setInterval(() => {
        idx += 1;
        setProgressIdx(Math.min(idx, PROGRESS_STEPS.length - 1));
        if (idx >= PROGRESS_STEPS.length - 1) {
          if (stepTimer) clearInterval(stepTimer);
          if (!previewStep && !isPreview) {
            doneTimer = setTimeout(() => {
              setLiveOutroReady(true);
            }, 600);
          }
        }
      }, stepDelay);
    }, initialDelay);

    return () => {
      clearTimeout(startTimer);
      if (stepTimer) clearInterval(stepTimer);
      if (doneTimer) clearTimeout(doneTimer);
    };
  }, [activeStage, previewStep, isPreview]);

  // Precompute 34 confetti pieces for #zs burst
  const confettiPieces = useMemo(() => {
    const colors = [
      'var(--accent, #2563eb)',
      'var(--accent2, #06b6d4)',
      CONFETTI_FALLBACK[2],
      CONFETTI_FALLBACK[3],
    ];
    return Array.from({ length: 34 }, (_, k) => {
      const angle = (Math.PI * 2 * k) / 34 + ((k * 17) % 10) * 0.04;
      const dist = 76 + ((k * 31) % 86);
      const size = 5 + ((k * 13) % 6);
      const rot = ((k * 97) % 720) - 360;
      return {
        id: k,
        tx: `${(Math.cos(angle) * dist).toFixed(1)}px`,
        ty: `${(Math.sin(angle) * dist).toFixed(1)}px`,
        tr: `${rot}deg`,
        w: size,
        h: k % 2 === 0 ? size : Math.round(size * 1.6),
        bg: colors[k % colors.length],
        delay: `${(0.32 + ((k % 6) * 0.03)).toFixed(2)}s`,
      };
    });
  }, []);

  if (!activeStage) return null;

  const brandName = flow.shouldHideBranding ? merchantName : brandPoweredBy || 'HamroPay';
  const brandLetters = brandName.split('');
  const resolvedOrderId = resultInfo?.orderId || resultInfo?.txnId || txnId || 'CHECKOUT';
  const subMsg =
    successSubtitle ||
    flow.resolvedSuccessMsg ||
    (resultInfo?.utr ? `UTR ${resultInfo.utr}` : '');
  const trimmedLink = redirectUrl?.trim() || '';

  const handlePayNowClick = () => {
    if (previewStep === 'intro' || introFadingOut) return;
    setIntroFadingOut(true);
    setTimeout(() => {
      setIntroDismissed(true);
    }, 550);
  };

  const handleOpenLink = () => {
    if (!trimmedLink) return;
    if (isPreview) return;
    if (onContinueRedirect) {
      onContinueRedirect();
    } else {
      window.open(trimmedLink, '_blank', 'noopener,noreferrer');
    }
  };

  const handleCopyLink = () => {
    if (!trimmedLink) return;
    const markCopied = () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(trimmedLink).then(markCopied, markCopied);
    } else {
      markCopied();
    }
  };

  const handleShareLink = () => {
    if (!trimmedLink) return;
    if (typeof navigator.share === 'function' && !isPreview) {
      navigator.share({ url: trimmedLink }).catch(() => {
        handleCopyLink();
      });
    } else {
      handleCopyLink();
    }
  };

  if (activeStage === 'intro') {
    const isIn2 = variant.intro === 'i2';
    return (
      <div className={`hp-zi ${isIn2 ? 'in2' : ''} ${introFadingOut ? 'out' : ''}`}>
        {variant.intro === 'i2' && <div className="disc" />}

        {variant.intro === 'i1' && (
          <div className="i1">
            <div className="lg">
              <span className="logo">
                <BoltIcon />
              </span>
            </div>
            <h1 className="wm">
              {brandLetters.map((ch, idx) => (
                <span key={idx} style={{ '--n': idx } as React.CSSProperties}>
                  {ch === ' ' ? '\u00A0' : ch}
                </span>
              ))}
            </h1>
            <p className="tg">Fast · Secure · UPI</p>
          </div>
        )}

        {variant.intro === 'i2' && (
          <div className="i2">
            <div className="lg">
              <span className="logo">
                <BoltIcon />
              </span>
            </div>
            <h1>{brandName}</h1>
            <p>Instant UPI payments</p>
          </div>
        )}

        {variant.intro === 'i3' && (
          <div className="i3">
            <div className="gl" />
            <BoltIcon wire />
            <h1>
              {brandName === 'HamroPay' ? (
                <>
                  Hamro<em>Pay</em>
                </>
              ) : (
                brandName
              )}
            </h1>
          </div>
        )}

        {variant.intro === 'i5' && (
          <div className="i5">
            <div className="rg">
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle className="t" cx="60" cy="60" r="52" />
                <circle className="r" cx="60" cy="60" r="52" />
              </svg>
              <span className="logo">
                <BoltIcon />
              </span>
            </div>
            <div className="st">
              <span className="a">Connecting securely…</span>
              <span className="b">Encrypted &amp; ready ✓</span>
            </div>
            <h1>{brandName}</h1>
          </div>
        )}

        <div className="icap">
          Paying <b>{merchantName}</b> · ₹<span>{flow.displayAmountClean}</span>
        </div>

        <button
          type="button"
          className="zpay"
          onClick={handlePayNowClick}
          style={{ '--pd': isPreview ? '0.6s' : '1.1s' } as React.CSSProperties}
        >
          <BoltIcon />
          <span>Pay Now</span>
        </button>
      </div>
    );
  }

  if (activeStage === 'success') {
    const pct = PROGRESS_STEPS[progressIdx] ?? 0;
    return (
      <div className="hp-zs">
        <div className="zst">
          <div className="zbx">
            <div className="zb">
              {confettiPieces.map((c) => (
                <span
                  key={c.id}
                  className="cp-piece"
                  style={
                    {
                      '--tx': c.tx,
                      '--ty': c.ty,
                      '--tr': c.tr,
                      width: `${c.w}px`,
                      height: `${c.h}px`,
                      background: c.bg,
                      animationDelay: c.delay,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>

            {variant.success === 's1' && (
              <svg className="s1" viewBox="0 0 120 120" aria-hidden="true">
                <circle className="bg" cx="60" cy="60" r="56" />
                <circle className="c" cx="60" cy="60" r="46" />
                <path className="k" d="M38 62l15 15 30-32" />
              </svg>
            )}

            {variant.success === 's2' && (
              <div className="s2">
                <i />
                <i />
                <i />
                <div className="d">
                  <CheckIcon />
                </div>
              </div>
            )}

            {variant.success === 's8' && (
              <div className="s8">
                <div className="rays">
                  {Array.from({ length: 12 }, (_, idx) => (
                    <i
                      key={idx}
                      style={{ '--r': `${idx * 30}deg` } as React.CSSProperties}
                    />
                  ))}
                </div>
                <div className="d">
                  <CheckIcon />
                </div>
              </div>
            )}

            {variant.success === 's9' && (
              <div className="s9">
                <div className="tile">
                  <CheckIcon />
                </div>
                <b style={{ left: '18%', width: 8, height: 8, animationDelay: '0.1s' }} />
                <b style={{ left: '34%', width: 6, height: 6, animationDelay: '0.9s' }} />
                <b style={{ left: '52%', width: 9, height: 9, animationDelay: '0.4s' }} />
                <b style={{ left: '68%', width: 6, height: 6, animationDelay: '1.3s' }} />
                <b style={{ left: '80%', width: 5, height: 5, animationDelay: '0.7s' }} />
              </div>
            )}
          </div>

          <h2>Payment Successful</h2>
          <div className="zamt">
            ₹<span>{flow.displayAmountClean}</span>
          </div>
          <div className="zmer">
            paid to <b>{merchantName}</b>
          </div>
          {subMsg && <div className="zsub">{subMsg}</div>}

          <div className="zprog">
            <div className="ztrk">
              <i style={{ width: `${pct}%` }} />
            </div>
            <div className="zlab">
              <span>Redirecting…</span>
              <b>{pct}%</b>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // activeStage === 'link'
  return (
    <div className="hp-zl">
      <div className="zlw">
        {variant.outro === 'k1' && (
          <div className="card lk k1">
            <div className="badge">
              <CheckIcon />
            </div>
            <h2>Payment Successful!</h2>
            {trimmedLink ? (
              <>
                <p className="sub">Here&apos;s your link</p>
                <div className="linkbox">{trimmedLink}</div>
                <div className="acts">
                  <button type="button" className="ab" onClick={handleOpenLink}>
                    <i>
                      <OpenIcon />
                    </i>
                    <span>Open</span>
                  </button>
                  <button
                    type="button"
                    className={`ab ${copied ? 'copied' : ''}`}
                    onClick={handleCopyLink}
                  >
                    <i>
                      <CopyIcon />
                    </i>
                    <span>{copied ? 'Copied!' : 'Copy'}</span>
                  </button>
                  <button type="button" className="ab" onClick={handleShareLink}>
                    <i>
                      <ShareIcon />
                    </i>
                    <span>Share</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="okrow" style={{ marginTop: 14 }}>
                <CheckIcon />
                <span>Payment completed successfully. Thank you!</span>
              </div>
            )}
            <div className="oid">
              Order ID: <b>{resolvedOrderId}</b>
            </div>
          </div>
        )}

        {variant.outro === 'k8' && (
          <div className="card lk k8">
            <h2>Payment Successful!</h2>
            {trimmedLink ? (
              <>
                <p className="sub">Here&apos;s your link</p>
                <div className="gc">
                  <div className="gt">
                    <LinkChainIcon />
                    <span>Your Link</span>
                  </div>
                  <div className="gl">{trimmedLink}</div>
                  <div className="seg">
                    <button type="button" onClick={handleOpenLink}>
                      <OpenIcon />
                      <span>Open</span>
                    </button>
                    <button
                      type="button"
                      className={copied ? 'copied' : ''}
                      onClick={handleCopyLink}
                    >
                      <CopyIcon />
                      <span>{copied ? 'Copied!' : 'Copy'}</span>
                    </button>
                    <button type="button" onClick={handleShareLink}>
                      <ShareIcon />
                      <span>Share</span>
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div style={{ height: 14 }} />
            )}
            <div className="okrow">
              <CheckIcon />
              <span>Payment completed successfully. Thank you!</span>
            </div>
            <div className="oidw">
              <div className="oid">
                Order ID: <b>{resolvedOrderId}</b>
              </div>
            </div>
          </div>
        )}

        {variant.outro === 'k9' && (
          <div className="card lk k9">
            <h2>Payment Successful!</h2>
            <ol className="tl">
              <li>
                <b>Payment received</b>
                <span>₹{flow.displayAmountClean} via UPI</span>
              </li>
              <li>
                <b>Verified securely</b>
                <span>Order {resolvedOrderId}</span>
              </li>
              {trimmedLink && (
                <li className="cur">
                  <b>Link ready</b>
                  <div className="ln">{trimmedLink}</div>
                  <div className="pl">
                    <button type="button" onClick={handleOpenLink}>
                      <OpenIcon />
                      <span>Open</span>
                    </button>
                    <button
                      type="button"
                      className={copied ? 'copied' : ''}
                      onClick={handleCopyLink}
                    >
                      <CopyIcon />
                      <span>{copied ? 'Copied!' : 'Copy'}</span>
                    </button>
                    <button type="button" onClick={handleShareLink}>
                      <ShareIcon />
                      <span>Share</span>
                    </button>
                  </div>
                </li>
              )}
            </ol>
          </div>
        )}
      </div>
    </div>
  );
};
