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
  TemplateUpiCta,
  TemplateUtrSection,
} from './TemplatePrimitives';
import { buildCustomTemplateCss, GiBolt, GiCheck, GiClose, MockupAmount } from './newTemplateBase';

const TEMPLATE_ID = 'ticket-stub-obsidian-gold';
const FONT_URL =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&family=Playfair+Display:wght@600;700;800&display=swap';

const VARS =
  "--bg:#0a0a0a;--surface:#141414;--surface2:#1c1c1c;--text:#f5efe0;--muted:#9b937f;--accent:#e9c46a;--ink:#1a1204;--accent2:#c99a2e;--line:#2e2a1f;--radius:16px;--rsm:12px;--bw:1px;--shadow:0 24px 60px rgba(0,0,0,.65);--btn:linear-gradient(135deg,#c99a2e,#f6dc8b);--btnb:transparent;--font:'Inter';--fh:'Playfair Display'";

const S = `.tpl-${TEMPLATE_ID}`;
const CSS = buildCustomTemplateCss(
  TEMPLATE_ID,
  VARS,
  `
${S} .tk{width:100%;max-width:430px;margin:0 auto;padding:18px 14px 30px;display:flex;flex-direction:column;gap:14px}
${S} .tkcard{background:var(--surface);border:var(--bw) solid var(--line);border-radius:var(--radius);overflow:hidden;box-shadow:var(--shadow)}
${S} .tkhead{position:relative;background:#0a0a0f;color:#fff;padding:18px 18px 22px;display:flex;align-items:center;justify-content:space-between;gap:10px}
${S} .tkhead::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:8px;background:radial-gradient(circle at 8px 8px,var(--surface) 6px,transparent 6.5px) 0 0/16px 8px repeat-x}
${S} .tkhead .pill{background:#1b1b24;border-radius:99px;padding:6px 12px;font-size:12px;font-weight:700;display:inline-flex;align-items:center;gap:7px;white-space:nowrap}
${S} .tkhead .pill i{width:7px;height:7px;border-radius:50%;background:var(--accent2);display:block;animation:pl-${TEMPLATE_ID} 1.4s infinite}
${S} .tkhead .hr{display:flex;align-items:center;gap:8px;min-width:0}
${S} .tktxn{font-family:'JetBrains Mono',monospace;font-size:11.5px;color:#b8b8c8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:155px}
${S} .tkhead .close{background:#1b1b24;border-color:#2c2c38;color:#fff}
${S} .tkbody{padding:24px 20px 20px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;--qrs:206px}
${S} .tkbody .amt{font-size:48px}
${S} .paying{display:flex;align-items:center;justify-content:center;gap:8px;font-size:13px;color:var(--muted);flex-wrap:wrap}
${S} .paying b{color:var(--text)}
${S} .paying .avatar{width:28px;height:28px;font-size:12px;border-radius:8px}
${S} .scanhint{background:color-mix(in srgb,var(--accent2) 16%,transparent);color:var(--accent2);padding:7px 14px;border-radius:10px;font-size:12.5px;font-weight:700;border:1px solid color-mix(in srgb,var(--accent2) 32%,transparent)}
${S} .apps{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
${S} .apps span{background:var(--surface2);border:1px solid var(--line);border-radius:99px;padding:5px 10px;font-size:11px;font-weight:600;display:inline-flex;align-items:center;gap:5px}
${S} .apps span::before{content:"";width:6px;height:6px;border-radius:50%;background:#22c55e}
${S} .tkstrip{background:var(--surface2);border-top:2px dashed var(--line);padding:13px 18px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
${S} .tkstrip .status{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600}
${S} .tkstrip .dot{width:8px;height:8px;border-radius:50%;background:#22c55e;animation:pl-${TEMPLATE_ID} 1.4s infinite}
${S} .tkstrip .dg b{font-size:18px;padding:5px 9px;min-width:42px}
${S} .tk > .btn{width:100%}
@keyframes pl-${TEMPLATE_ID}{50%{opacity:.25}}
`,
);

const TicketStubObsidianGold: React.FC<PaymentFlowShellProps> = (props) => {
  const flow = usePayFlow(props);
  const { merchantName, txnId, autoDetect, isTestMode = false, status } = props;

  return (
    <TemplateRoot
      templateId={TEMPLATE_ID}
      fontUrl={FONT_URL}
      css={CSS}
      shellProps={props}
      flow={flow}
    >
      <div className="tk">
        <div className="tkcard">
          <div className="tkhead">
            <div className="pill">
              <i />
              Live Status
            </div>
            <div className="hr">
              <div className="tktxn">{txnId}</div>
              <button
                type="button"
                className="close"
                onClick={flow.handleRequestClose}
                aria-label="Close"
              >
                <GiClose />
              </button>
            </div>
          </div>

          <div className="tkbody">
            <div className="mut">TO RECEIVE PAYMENT</div>
            <MockupAmount flow={flow} />
            <div className="paying">
              <TemplateAvatar shellProps={props} flow={flow} />
              <span>
                Paying <b>{merchantName}</b>
              </span>
              {!isTestMode && status !== 'error' && (
                <span className="vbadge">
                  <GiCheck />
                  Verified
                </span>
              )}
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <GiBolt />
                Safe
              </span>
            </div>

            {flow.resolvedHeading && <div className="tlabel">{flow.resolvedHeading}</div>}

            <div className="qrframe qf1">
              <TemplateQrGraphic shellProps={props} flow={flow} fgColor="#0b0b13" size={206} />
            </div>

            <TemplateActionRow shellProps={props} />

            <div className="scanhint">Scan the QR with any UPI app</div>
            <div className="apps">
              <span>GPay</span>
              <span>PhonePe</span>
              <span>Paytm</span>
              <span>BHIM</span>
            </div>

            <div className="nt-box">
              <TemplateNotices shellProps={props} flow={flow} />
            </div>
          </div>

          <div className="tkstrip">
            <div className="status">
              <span className="dot" />
              <span>{autoDetect === false ? 'Waiting for payment…' : 'Autodetecting payment…'}</span>
            </div>
            <div className={`dg ${flow.isLowTime ? 'is-low' : ''}`}>
              <b>{flow.timerMinutes}</b>
              <em>:</em>
              <b>{flow.timerSeconds}</b>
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

export default TicketStubObsidianGold;
