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

const TEMPLATE_ID = 'timeline-midnight-violet';
const FONT_URL =
  'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Poppins:wght@400;500;600;700&display=swap';

const VARS =
  "--bg:#0b0b13;--surface:#14141f;--surface2:#1d1d2c;--text:#f2f2f7;--muted:#8b8ba5;--accent:#8b5cf6;--ink:#ffffff;--accent2:#2dd4bf;--line:#2a2a40;--radius:20px;--rsm:12px;--bw:1px;--shadow:0 20px 50px rgba(0,0,0,.5);--btn:linear-gradient(135deg,#6d28d9,#8b5cf6);--btnb:transparent;--font:'Poppins';--fh:'Poppins'";

const S = `.tpl-${TEMPLATE_ID}`;
const CSS = buildCustomTemplateCss(
  TEMPLATE_ID,
  VARS,
  `
${S} .tl{width:100%;max-width:440px;margin:0 auto;padding:18px 14px 30px;display:flex;flex-direction:column;gap:14px}
${S} .tlh{display:flex;align-items:center;justify-content:space-between;gap:10px}
${S} .tl .amt{font-size:46px;margin-top:4px}
${S} ol.steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
${S} ol.steps > li{display:grid;grid-template-columns:34px 1fr;gap:12px;position:relative;padding-bottom:18px}
${S} ol.steps > li::before{content:"";position:absolute;left:16px;top:34px;bottom:0;width:2px;background:var(--line)}
${S} ol.steps > li:last-child{padding-bottom:0}
${S} ol.steps > li:last-child::before{display:none}
${S} .nd{width:34px;height:34px;border-radius:50%;background:var(--accent);color:var(--ink);display:grid;place-items:center;font:800 14px var(--fh),sans-serif;position:relative;z-index:1;flex:none}
${S} .nd.wait{background:var(--surface2);color:var(--muted);border:2px dashed var(--line)}
${S} .stc{min-width:0}
${S} .stc h3{font:700 14px var(--fh),sans-serif;margin:5px 0 8px}
${S} .qcc{padding:16px;display:flex;flex-direction:column;align-items:center;gap:12px;--qrs:198px}
${S} .stc > .btn{width:100%;margin-top:10px}
`,
);

const TimelineMidnightViolet: React.FC<PaymentFlowShellProps> = (props) => {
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
      <div className="tl">
        <div className="tlh">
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

        <ol className="steps">
          <li>
            <div className="nd">1</div>
            <div className="stc">
              <h3>Confirm amount</h3>
              <div className="card p">
                <div className="mut">PAYABLE AMOUNT</div>
                <MockupAmount flow={flow} />
                <div className="txn">
                  TXN <code>{txnId}</code>
                </div>
              </div>
            </div>
          </li>

          <li>
            <div className="nd">2</div>
            <div className="stc">
              <h3>Scan QR with any UPI app</h3>
              <div className="card qcc">
                <div className="qrframe qf2">
                  <TemplateQrGraphic shellProps={props} flow={flow} fgColor="#0b0b13" size={198} />
                </div>
                <TemplateActionRow shellProps={props} />
                <div className="nt-box">
                  <TemplateNotices shellProps={props} flow={flow} />
                </div>
              </div>
              {props.upiPayUrl && (
                <div style={{ marginTop: 10 }}>
                  <TemplateUpiCta shellProps={props} />
                </div>
              )}
            </div>
          </li>

          {props.enableUtrEntry && (
            <li>
              <div className="nd wait">3</div>
              <div className="stc">
                <h3>Verify payment</h3>
                <div className="card p">
                  <TemplateUtrSection shellProps={props} flow={flow} />
                </div>
              </div>
            </li>
          )}

          <li>
            <div className="nd wait">{props.enableUtrEntry ? 4 : 3}</div>
            <div className="stc">
              <h3>Time remaining</h3>
              <div className="card p">
                <TemplateTimerBar flow={flow} label="Session expires in" />
              </div>
            </div>
          </li>
        </ol>

        <TemplateMetaFooter shellProps={props} flow={flow} />
      </div>
    </TemplateRoot>
  );
};

export default TimelineMidnightViolet;
