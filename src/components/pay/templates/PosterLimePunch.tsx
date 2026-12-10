import React from 'react';
import type { PaymentFlowShellProps } from '../../PaymentFlowShell';
import { usePayFlow } from '../usePayFlow';
import {
  TemplateActionRow,
  TemplateAvatar,
  TemplateMetaFooter,
  TemplateNotices,
  TemplateQrGraphic,
  TemplateRoot,
  TemplateTimerDigits,
  TemplateUpiCta,
  TemplateUtrSection,
} from './TemplatePrimitives';
import { buildCustomTemplateCss, GiCheck, GiClose, MockupAmount } from './newTemplateBase';

const TEMPLATE_ID = 'poster-lime-punch';
const FONT_URL =
  'https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap';

const VARS =
  "--bg:#0d0d0d;--surface:#181818;--surface2:#222222;--text:#ffffff;--muted:#a3a3a3;--accent:#c6ff00;--ink:#0d0d0d;--accent2:#ff5722;--line:#333333;--radius:16px;--rsm:12px;--bw:1px;--shadow:0 24px 60px rgba(0,0,0,.6);--btn:#c6ff00;--btnb:transparent;--font:'Archivo';--fh:'Archivo'";

const S = `.tpl-${TEMPLATE_ID}`;
const CSS = buildCustomTemplateCss(
  TEMPLATE_ID,
  VARS,
  `
${S} .ps{width:100%;max-width:440px;margin:0 auto;padding:12px 14px 30px;display:flex;flex-direction:column;gap:14px}
${S} .psmar{background:var(--accent);color:var(--ink);font:800 12px var(--fh),sans-serif;letter-spacing:.14em;padding:9px 0;overflow:hidden;border-radius:var(--rsm);border:var(--bw) solid var(--line)}
${S} .psm{display:flex;gap:28px;white-space:nowrap;animation:mq-${TEMPLATE_ID} 14s linear infinite;width:max-content}
@keyframes mq-${TEMPLATE_ID}{to{transform:translateX(-50%)}}
${S} .pshd{display:flex;align-items:center;justify-content:space-between;gap:10px}
${S} .pshero{text-align:center;padding:8px 0}
${S} .pshero .amt{font-size:88px;line-height:.92;letter-spacing:-.04em}
${S} .psqr{position:relative;display:flex;justify-content:center;padding:10px 0}
${S} .sticker{transform:rotate(-2.5deg);box-shadow:var(--shadow);border:var(--bw) solid var(--line);--qrs:212px}
${S} .psbadge{position:absolute;right:12px;top:-2px;background:var(--accent2);color:var(--ink);font:800 11px var(--fh),sans-serif;padding:6px 12px;border-radius:var(--rsm);transform:rotate(5deg);border:var(--bw) solid var(--line);z-index:2}
${S} .ps > .btn{width:100%}
`,
);

const PosterLimePunch: React.FC<PaymentFlowShellProps> = (props) => {
  const flow = usePayFlow(props);
  const { merchantName, txnId, isTestMode = false, status } = props;

  return (
    <TemplateRoot
      templateId={TEMPLATE_ID}
      fontUrl={FONT_URL}
      css={CSS}
      shellProps={props}
      flow={flow}
    >
      <div className="ps">
        <div className="psmar" aria-hidden="true">
          <div className="psm">
            <span>INSTANT UPI · ZERO FEES · 100% SECURE ·</span>
            <span>INSTANT UPI · ZERO FEES · 100% SECURE ·</span>
            <span>INSTANT UPI · ZERO FEES · 100% SECURE ·</span>
          </div>
        </div>

        <div className="pshd">
          <div className="mrow" style={{ flex: 1 }}>
            <TemplateAvatar shellProps={props} flow={flow} />
            <div className="who">
              <h1 className="h">{merchantName}</h1>
              {flow.resolvedHeading && <div className="tlabel">{flow.resolvedHeading}</div>}
              {!isTestMode && status !== 'error' && (
                <div className="vbadge">
                  <GiCheck />
                  Verified
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            className="close"
            onClick={flow.handleRequestClose}
            aria-label="Close"
          >
            <GiClose />
          </button>
        </div>

        <div className="pshero">
          <MockupAmount flow={flow} />
          <div className="txn">
            TXN <code>{txnId}</code>
          </div>
        </div>

        <div className="psqr">
          <div className="psbadge">SCAN TO PAY</div>
          <div className="qrframe qf4 sticker">
            <TemplateQrGraphic shellProps={props} flow={flow} fgColor="#0b0b13" size={212} />
          </div>
        </div>

        <TemplateActionRow shellProps={props} />

        <div className="nt-box">
          <TemplateNotices shellProps={props} flow={flow} />
        </div>

        <div className="card p">
          <TemplateTimerDigits flow={flow} label="Expires in" />
        </div>

        {props.enableUtrEntry && (
          <div className="card p">
            <TemplateUtrSection shellProps={props} flow={flow} />
          </div>
        )}

        <TemplateUpiCta shellProps={props} />
        <TemplateMetaFooter shellProps={props} flow={flow} />
      </div>
    </TemplateRoot>
  );
};

export default PosterLimePunch;
