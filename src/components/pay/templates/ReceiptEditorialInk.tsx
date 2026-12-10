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
  TemplateTimerBar,
  TemplateUpiCta,
  TemplateUtrSection,
} from './TemplatePrimitives';
import { buildCustomTemplateCss, GiCheck, GiClose, MockupAmount } from './newTemplateBase';

const TEMPLATE_ID = 'receipt-editorial-ink';
const FONT_URL =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&family=Playfair+Display:wght@600;700;800&display=swap';

const VARS =
  "--bg:#f6f1e7;--surface:#fffdf7;--surface2:#f0e9d9;--text:#1a1713;--muted:#7a705f;--accent:#1a1713;--ink:#f6f1e7;--accent2:#b4412b;--line:#d9cfba;--radius:6px;--rsm:4px;--bw:1px;--shadow:0 14px 34px rgba(60,40,10,.13);--btn:#1a1713;--btnb:transparent;--font:'Inter';--fh:'Playfair Display'";

const S = `.tpl-${TEMPLATE_ID}`;
const CSS = buildCustomTemplateCss(
  TEMPLATE_ID,
  VARS,
  `
${S} .rc{width:100%;max-width:410px;margin:0 auto;padding:18px 14px 28px;display:flex;flex-direction:column;gap:14px}
${S} .rcpaper{background:var(--surface);color:var(--text);padding:26px 20px;position:relative;box-shadow:var(--shadow);border-radius:var(--radius)}
${S} .rcpaper::before,${S} .rcpaper::after{content:"";position:absolute;left:0;right:0;height:8px;background:repeating-linear-gradient(-45deg,var(--bg) 0 6px,transparent 6px 12px)}
${S} .rcpaper::before{top:0}
${S} .rcpaper::after{bottom:0}
${S} .rcx{display:flex;justify-content:flex-end}
${S} .rchd{text-align:center;padding:4px 0 14px;display:flex;flex-direction:column;align-items:center;gap:6px}
${S} .rchd h1{font-size:22px;margin:0}
${S} .rcsep{border:0;border-top:2px dashed var(--line);margin:14px 0}
${S} .rcrow{display:flex;justify-content:space-between;align-items:center;font-size:13px;padding:4px 0;gap:12px}
${S} .rcrow span:first-child{color:var(--muted)}
${S} .rcrow code{font-family:'JetBrains Mono',monospace;font-size:12px;word-break:break-all;text-align:right}
${S} .rctot{display:flex;justify-content:space-between;align-items:baseline;padding:6px 0}
${S} .rctot span{font-weight:700;letter-spacing:.1em;font-size:12px}
${S} .rctot .amt{font-size:38px}
${S} .rcqr{display:flex;flex-direction:column;align-items:center;gap:12px;padding:10px 0;--qrs:198px}
${S} .rcbar{display:flex;justify-content:center;gap:2px;height:28px;margin-top:12px}
${S} .rcbar i{display:block;width:2px;background:var(--text);opacity:.35}
${S} .rcbar i:nth-child(3n){width:4px;opacity:.5}
${S} .rcbar i:nth-child(5n){width:1px}
${S} .rcthx{text-align:center;font-size:11px;letter-spacing:.2em;color:var(--muted);margin-top:8px}
${S} .rc > .btn{width:100%}
`,
);

const ReceiptEditorialInk: React.FC<PaymentFlowShellProps> = (props) => {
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
      <div className="rc">
        <div className="rcpaper">
          <div className="rcx">
            <button
              type="button"
              className="close"
              onClick={flow.handleRequestClose}
              aria-label="Close"
            >
              <GiClose />
            </button>
          </div>

          <div className="rchd">
            <TemplateAvatar shellProps={props} flow={flow} />
            <h1 className="h">{merchantName}</h1>
            {flow.resolvedHeading && <div className="tlabel">{flow.resolvedHeading}</div>}
            {!isTestMode && status !== 'error' && (
              <div className="vbadge">
                <GiCheck />
                Verified Merchant
              </div>
            )}
          </div>

          <hr className="rcsep" />

          <div className="rcrow">
            <span>RECEIPT #</span>
            <code>{txnId}</code>
          </div>
          <div className="rcrow">
            <span>METHOD</span>
            <span>UPI QR</span>
          </div>

          <hr className="rcsep" />

          <div className="rctot">
            <span>AMOUNT DUE</span>
            <MockupAmount flow={flow} />
          </div>

          <hr className="rcsep" />

          <div className="rcqr">
            <div className="qrframe">
              <TemplateQrGraphic shellProps={props} flow={flow} fgColor="#0b0b13" size={198} />
            </div>
            <TemplateActionRow shellProps={props} />
            <div className="nt-box">
              <TemplateNotices shellProps={props} flow={flow} />
            </div>
          </div>

          <hr className="rcsep" />

          <TemplateTimerBar flow={flow} label="Expires in" />

          <div className="rcbar" aria-hidden="true">
            {Array.from({ length: 48 }).map((_, idx) => (
              <i key={idx} />
            ))}
          </div>
          <div className="rcthx">THANK YOU · SCAN TO PAY</div>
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

export default ReceiptEditorialInk;
