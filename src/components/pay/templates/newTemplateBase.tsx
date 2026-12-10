import React from 'react';
import type { PaymentFlowShellProps } from '../../PaymentFlowShell';
import { usePayFlow, type PayFlowController } from '../usePayFlow';
import { TemplateRoot } from './TemplatePrimitives';
import { buildLinkStagesCss, LinkTemplateStages } from './LinkTemplateStages';

export const buildCustomTemplateCss = (
  templateId: string,
  varsCss: string,
  customCss: string,
): string => {
  const s = `.tpl-${templateId}`;
  return `
${s}{${varsCss};min-height:100vh;width:100%;font-family:var(--font),system-ui,sans-serif;background:var(--bg);color:var(--text);-webkit-font-smoothing:antialiased;line-height:1.35;overflow-x:hidden;position:relative;display:flex;flex-direction:column}
${s} .tpl-inner{flex:1;width:100%}
${s}.is-preview{min-height:100%;flex:1}
${s}.is-preview-sheet,${s}.has-stage-cover.is-preview{height:100%;max-height:100%;overflow:hidden}
${s}.is-blur .tpl-inner{filter:blur(5px)}
${s}.has-stage-cover.is-preview .tpl-inner{display:none}
${s} *{box-sizing:border-box}
${s} [hidden]{display:none!important}
${s} .h{font-family:var(--fh),var(--font),sans-serif}
${s} .mut{color:var(--muted);font-size:11px;letter-spacing:.1em;text-transform:uppercase;font-weight:600}
${s} .card{background:var(--surface);border:var(--bw) solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow)}
${s} .p{padding:18px}
${s} .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;border:var(--bw) solid var(--btnb);background:var(--btn);color:var(--ink);font:600 14px var(--font),sans-serif;padding:12px 18px;border-radius:var(--rsm);text-decoration:none;transition:.15s;white-space:nowrap;line-height:1.2}
${s} .btn:hover{filter:brightness(1.07)}
${s} .btn:disabled{opacity:.6;cursor:wait}
${s} .btn.ghost{background:transparent;color:var(--text);border:var(--bw) solid var(--line)}
${s} .btn .gi{width:1.1em;height:1.1em}
${s} .input{background:var(--surface2);border:var(--bw) solid var(--line);border-radius:var(--rsm);padding:13px 14px;color:var(--text);font:500 14px var(--font),sans-serif;outline:none;width:100%}
${s} .input:focus{border-color:var(--accent)}
${s} .input.is-err{border-color:#ef4444;animation:tshake-${templateId} .4s}
${s} .input::placeholder{color:var(--muted);opacity:.75}
${s} .avatar{width:46px;height:46px;border-radius:50%;background:var(--accent);color:var(--ink);display:grid;place-items:center;font:800 19px var(--fh),sans-serif;overflow:hidden;flex:none}
${s} .avatar img{width:100%;height:100%;object-fit:cover}
${s} .vbadge{display:inline-flex;align-items:center;gap:5px;line-height:1.1;font-size:10.5px;font-weight:700;color:var(--accent2);letter-spacing:.07em;margin-top:2px}
${s} .vbadge .gi{width:12px;height:12px;stroke-width:3.2}
${s} .tlabel{font-size:12px;color:var(--muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${s} .close{width:36px;height:36px;border-radius:50%;border:var(--bw) solid var(--line);background:var(--surface2);color:var(--text);cursor:pointer;flex:none;font-size:14px;display:inline-grid;place-items:center;padding:0;line-height:0}
${s} .close .gi{width:15px;height:15px;stroke-width:2.4}
${s} .amt{font-size:46px;font-weight:800;line-height:1;letter-spacing:-.02em}
${s} .amt .cur{font-size:.5em;margin-right:4px;opacity:.7;font-weight:600}
${s} .amt .dec{font-size:.5em;opacity:.6;font-weight:600}
${s} .txn{font-size:11px;color:var(--muted);margin-top:8px}
${s} .txn code{font-family:'JetBrains Mono',monospace;letter-spacing:.04em;color:var(--text);opacity:.85;word-break:break-all}
${s} .acts{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
${s} .mrow{display:flex;align-items:center;gap:12px;min-width:0}
${s} .mrow .who{flex:1;min-width:0}
${s} .mrow h1{font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0}
${s} .qrframe{position:relative;background:#fff;padding:14px;border-radius:calc(var(--rsm) + 2px);display:inline-block;line-height:0;flex:none}
${s} .qrframe .qr-slot{width:var(--qrs,200px);height:var(--qrs,200px);display:grid;place-items:center}
${s} .qrframe .qr-slot svg,${s} .qr-img{display:block;width:100%!important;height:100%!important;object-fit:contain}
${s} .qf1{border-radius:4px;padding:16px}
${s} .qf1::before{content:"";position:absolute;inset:-7px;pointer-events:none;background:linear-gradient(var(--accent),var(--accent)) 0 0/24px 4px no-repeat,linear-gradient(var(--accent),var(--accent)) 0 0/4px 24px no-repeat,linear-gradient(var(--accent),var(--accent)) 100% 0/24px 4px no-repeat,linear-gradient(var(--accent),var(--accent)) 100% 0/4px 24px no-repeat,linear-gradient(var(--accent),var(--accent)) 0 100%/24px 4px no-repeat,linear-gradient(var(--accent),var(--accent)) 0 100%/4px 24px no-repeat,linear-gradient(var(--accent),var(--accent)) 100% 100%/24px 4px no-repeat,linear-gradient(var(--accent),var(--accent)) 100% 100%/4px 24px no-repeat}
${s} .qf2{outline:2px dashed var(--accent);outline-offset:5px}
${s} .qf3{box-shadow:0 0 0 4px var(--surface),0 0 0 7px var(--accent),0 0 32px color-mix(in srgb,var(--accent) 55%,transparent)}
${s} .qf4{border-top:10px solid var(--accent);border-radius:8px;padding-top:12px}
${s} .tm small{display:block;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);font-weight:600}
${s} .tm.is-low b,.is-low{color:#ef4444!important;animation:tlow-${templateId} 1s infinite}
${s} .ringwrap{display:flex;align-items:center;gap:16px}
${s} .tmtxt span{font-size:13px;color:var(--muted);display:block;margin-top:4px}
${s} .ringt{position:relative;width:var(--rs,78px);height:var(--rs,78px);flex:none}
${s} .ringt svg{width:100%;height:100%;transform:rotate(-90deg)}
${s} .rb{fill:none;stroke:color-mix(in srgb,var(--text) 13%,transparent);stroke-width:6}
${s} .rf{fill:none;stroke:var(--accent);stroke-width:6;stroke-linecap:round;transition:stroke-dashoffset 1s linear}
${s} .tm.is-low .rf{stroke:#ef4444}
${s} .ringt b{position:absolute;inset:0;display:grid;place-items:center;font:700 15px var(--fh),sans-serif;font-variant-numeric:tabular-nums}
${s} .barrow{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:9px}
${s} .barrow b{font:800 20px var(--fh),sans-serif;font-variant-numeric:tabular-nums}
${s} .track{height:9px;background:color-mix(in srgb,var(--text) 11%,transparent);border-radius:99px;overflow:hidden}
${s} .track i{display:block;height:100%;width:100%;background:linear-gradient(90deg,var(--accent),var(--accent2));transition:width 1s linear;border-radius:99px}
${s} .tm.is-low .track i,${s} .track.is-low i{background:#ef4444}
${s} .digwrap{display:flex;align-items:center;justify-content:space-between;gap:14px}
${s} .dg{display:flex;align-items:center;gap:6px}
${s} .dg b{background:var(--surface2);border:var(--bw) solid var(--line);border-radius:var(--rsm);padding:8px 12px;font:800 24px var(--fh),sans-serif;min-width:54px;text-align:center;font-variant-numeric:tabular-nums}
${s} .dg em{font-style:normal;font-weight:800;color:var(--accent);font-size:22px}
${s} .utrlabel{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--accent2);margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
${s} .utrrow{display:flex;gap:10px}
${s} .utrrow .input{flex:1;min-width:0}
${s} .msg{font-size:12.5px;min-height:16px;margin-top:8px}
${s} .msg.err{color:#ef4444}
${s} .msg.ok{color:#22c55e}
${s} .hint{font-size:12px;color:var(--muted);margin-top:6px}
${s} .fill-test-btn{font:700 11px var(--font),sans-serif;padding:4px 9px;border-radius:6px;background:var(--surface2);border:1px solid var(--line);color:var(--text);cursor:pointer}
${s} .nt-box{display:flex;flex-direction:column;align-items:center;gap:6px}
${s} .nt-box:empty{display:none}
${s} .uniq-pill{margin-top:4px;padding:7px 12px;border-radius:var(--rsm);background:color-mix(in srgb,var(--accent) 12%,transparent);border:1px solid color-mix(in srgb,var(--accent) 35%,transparent);font-size:11.5px;font-weight:600;color:var(--text);display:inline-block}
${s} .pleft-pill{margin-top:4px;padding:3px 10px;border-radius:99px;background:var(--surface2);border:1px solid var(--line);font-size:10.5px;font-weight:700;color:var(--muted);display:inline-block}
${s} .test-pill{margin-top:4px;padding:5px 11px;border-radius:8px;background:rgba(245,158,11,.16);border:1px solid rgba(245,158,11,.4);color:#f59e0b;font-size:11px;font-weight:700;display:inline-flex;align-items:center;gap:6px}
${s} .note-txt{font-size:12px;color:var(--muted);margin-top:4px;line-height:1.45;text-align:center}
${s} .meta-foot{text-align:center;font-size:11.5px;color:var(--muted);line-height:1.65;margin-top:6px;padding:0 8px}
${s} .meta-foot button{background:none;border:0;padding:0;color:var(--accent2);font:700 11.5px var(--font),sans-serif;cursor:pointer;text-decoration:underline}
${s} .gi{width:1.15em;height:1.15em;flex:none;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;display:block}
${s} .gi.f{fill:currentColor;stroke:none}
${customCss}
${buildLinkStagesCss(templateId)}
@keyframes tshake-${templateId}{20%,60%{transform:translateX(-5px)}40%,80%{transform:translateX(5px)}}
@keyframes tlow-${templateId}{50%{opacity:.48}}
@media(prefers-reduced-motion:reduce){${s} *{animation:none!important;transition-duration:.001ms!important}}
`;
};

export const useLinkPayFlow = (props: PaymentFlowShellProps): PayFlowController =>
  usePayFlow(props, { skipPaidOverlay: true });

export const LinkTemplateRoot: React.FC<{
  templateId: string;
  fontUrl: string;
  css: string;
  shellProps: PaymentFlowShellProps;
  flow: PayFlowController;
  children: React.ReactNode;
}> = ({ templateId, fontUrl, css, shellProps, flow, children }) => {
  const hasStageCover =
    Boolean(shellProps.isPreview) &&
    (shellProps.previewStep === 'intro' ||
      shellProps.previewStep === 'success' ||
      shellProps.previewStep === 'link');

  return (
    <TemplateRoot
      templateId={templateId}
      fontUrl={fontUrl}
      css={css}
      shellProps={shellProps}
      flow={flow}
      extraClassName={hasStageCover ? 'has-stage-cover' : ''}
      afterInner={
        <LinkTemplateStages
          templateId={templateId}
          shellProps={shellProps}
          flow={flow}
        />
      }
    >
      {children}
    </TemplateRoot>
  );
};

export const MockupAmount: React.FC<{
  flow: PayFlowController;
  className?: string;
}> = ({ flow, className = 'amt h' }) => {
  const whole = flow.amountParts.whole.replace(/^₹\s*/, '');
  const { dec } = flow.amountParts;
  return (
    <div className={className}>
      <span className="cur">₹</span>
      <span>{whole}</span>
      {dec && <span className="dec">{dec}</span>}
    </div>
  );
};

export const GiCheck: React.FC = () => (
  <svg className="gi" viewBox="0 0 24 24" aria-hidden="true">
    <path d="m5 12 5 5 9-10" />
  </svg>
);

export const GiClose: React.FC = () => (
  <svg className="gi" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

export const GiBolt: React.FC = () => (
  <svg className="gi f" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M13 2 3 14h9l-1 8 10-12h-9z" />
  </svg>
);

export const GiSave: React.FC = () => (
  <svg className="gi" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 3v12" />
    <path d="m7 11 5 5 5-5" />
    <path d="M5 21h14" />
  </svg>
);

export const GiOpenApp: React.FC = () => (
  <svg className="gi" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7 17 17 7" />
    <path d="M8 7h9v9" />
  </svg>
);

export const GiPlus: React.FC = () => (
  <svg className="gi" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const GiReturn: React.FC = () => (
  <svg className="gi" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M20 5v7a3 3 0 0 1-3 3H5" />
    <path d="m9 11-4 4 4 4" />
  </svg>
);
