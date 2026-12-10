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

const TEMPLATE_ID = 'card-stack-coffee-cream';
const FONT_URL =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&family=Lora:wght@500;600;700&display=swap';

const VARS =
  "--bg:#2a1d15;--surface:#3a2a1f;--surface2:#46342a;--text:#f6e9d9;--muted:#b99c82;--accent:#e0a96d;--ink:#2a1d15;--accent2:#f5d0a9;--line:#5a4333;--radius:18px;--rsm:12px;--bw:1px;--shadow:0 24px 60px rgba(0,0,0,.5);--btn:linear-gradient(135deg,#c98a4b,#e8be8c);--btnb:transparent;--font:'Inter';--fh:'Lora'";

const S = `.tpl-${TEMPLATE_ID}`;
const CSS = buildCustomTemplateCss(
  TEMPLATE_ID,
  VARS,
  `
${S} .sk{width:100%;max-width:420px;margin:0 auto;padding:18px 14px 30px;display:flex;flex-direction:column;gap:16px}
${S} .skh{display:flex;align-items:center;justify-content:space-between;gap:10px}
${S} .skstack{position:relative;padding:6px 0 12px}
${S} .skstack::before,${S} .skstack::after{content:"";position:absolute;inset:8px 6px 0;background:var(--surface2);border:var(--bw) solid var(--line);border-radius:var(--radius)}
${S} .skstack::before{transform:rotate(-3deg);z-index:0}
${S} .skstack::after{transform:rotate(2deg);z-index:0}
${S} .skc{position:relative;z-index:1;padding:22px 18px;display:flex;flex-direction:column;align-items:center;gap:14px;--qrs:206px}
${S} .skamt{text-align:center}
${S} .skamt .amt{font-size:48px}
${S} .skt{width:100%}
${S} .sk > .btn{width:100%}
`,
);

const CardStackCoffeeCream: React.FC<PaymentFlowShellProps> = (props) => {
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
      <div className="sk">
        <div className="skh">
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

        <div className="skstack">
          <div className="card skc">
            <div className="skamt">
              <div className="mut">PAY NOW</div>
              <MockupAmount flow={flow} />
              <div className="txn">
                TXN <code>{txnId}</code>
              </div>
            </div>

            <div className="qrframe qf2">
              <TemplateQrGraphic shellProps={props} flow={flow} fgColor="#0b0b13" size={206} />
            </div>

            <TemplateActionRow shellProps={props} />

            <div className="nt-box">
              <TemplateNotices shellProps={props} flow={flow} />
            </div>

            <div className="skt">
              <TemplateTimerBar flow={flow} label="Expires in" />
            </div>
          </div>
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

export default CardStackCoffeeCream;
