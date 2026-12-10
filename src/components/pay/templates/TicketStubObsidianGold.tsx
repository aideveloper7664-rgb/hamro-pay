import React from 'react';
import type { PaymentFlowShellProps } from '../../PaymentFlowShell';
import {
  TemplateActionRow,
  TemplateAvatar,
  TemplateMetaFooter,
  TemplateNotices,
  TemplateQrGraphic,
  TemplateUpiCta,
  TemplateUtrSection,
} from './TemplatePrimitives';
import { buildCustomTemplateCss,
  LinkTemplateRoot,
  useLinkPayFlow, GiBolt, GiCheck, GiClose, MockupAmount } from './newTemplateBase';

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
${S} .tk{width:100%;max-width:430px;margin:0 auto;padding:22px 16px 36px;display:flex;flex-direction:column;gap:14px}
${S} .tkcard{background:var(--surface);border:var(--bw) solid var(--line);border-top:0;border-radius:0 0 var(--radius) var(--radius);overflow:hidden;box-shadow:var(--shadow)}
${S} .tkhead{position:relative;background:var(--accent);color:var(--ink);padding:26px 16px 16px;display:flex;align-items:center;gap:10px}
${S} .tkhead::before{content:"";position:absolute;left:0;right:0;top:0;height:8px;background:radial-gradient(circle at 8px 0,var(--bg) 6px,transparent 6.5px) 0 0/16px 8px repeat-x}
${S} .tkhead .pill{background:color-mix(in srgb,var(--ink) 16%,transparent);color:var(--ink);border-radius:99px;padding:8px 14px;font-size:13px;font-weight:700;display:inline-flex;align-items:center;gap:8px;white-space:nowrap}
${S} .tkhead .pill i{width:8px;height:8px;border-radius:50%;background:var(--ink);display:block;animation:pl-${TEMPLATE_ID} 1.2s infinite}
${S} .tktxn{margin-left:auto;font-size:11px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${S} .tktxn code{font-family:'JetBrains Mono',monospace;font-weight:700;opacity:.88}
${S} .tkhead .close{background:color-mix(in srgb,var(--ink) 14%,transparent);border-color:transparent;color:var(--ink);width:32px;height:32px}
${S} .tkbody{padding:26px 20px 22px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:14px;--qrs:200px}
${S} .tkbody .amt{font-size:46px}
${S} .paying{display:flex;align-items:center;justify-content:center;gap:8px;font-size:13.5px;color:var(--muted);flex-wrap:wrap}
${S} .paying b{color:var(--text)}
${S} .paying .avatar{width:28px;height:28px;font-size:13px;border-radius:50%}
${S} .paying .gi{width:1em;height:1em;color:var(--accent2);display:inline-block;vertical-align:-2px;margin-left:4px}
${S} .scanhint{font-size:12.5px;font-weight:600;color:var(--accent2);background:color-mix(in srgb,var(--accent2) 14%,transparent);padding:8px 18px;border-radius:99px;white-space:nowrap}
${S} .apps{display:flex;gap:7px;flex-wrap:wrap;justify-content:center}
${S} .apps span{background:var(--surface2);border:var(--bw) solid var(--line);border-radius:99px;padding:5px 12px;font-size:11.5px;font-weight:600;display:flex;align-items:center;gap:6px;white-space:nowrap}
${S} .apps span::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--accent2)}
${S} .tkstrip{background:var(--surface2);border-top:2px dotted var(--line);padding:14px 18px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
${S} .tkstrip .status{display:flex;align-items:center;gap:9px;font:500 13px 'JetBrains Mono',monospace;white-space:nowrap}
${S} .tkstrip .dot{width:9px;height:9px;border-radius:50%;background:var(--accent2);animation:pl-${TEMPLATE_ID} 1.2s infinite;flex:none}
${S} .tkstrip .dg b{font-size:18px;padding:5px 9px;min-width:42px}
${S} .tk > .btn{width:100%}
@keyframes pl-${TEMPLATE_ID}{50%{opacity:.25}}
`,
);

const TicketStubObsidianGold: React.FC<PaymentFlowShellProps> = (props) => {
  const flow = useLinkPayFlow(props);
  const { merchantName, txnId, autoDetect, isTestMode = false, status } = props;

  return (
    <LinkTemplateRoot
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
            <div className="tktxn">
              <code>{txnId}</code>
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

          <div className="tkbody">
            <div className="mut">TO RECEIVE PAYMENT</div>
            <MockupAmount flow={flow} />
            <div className="paying">
              <TemplateAvatar shellProps={props} flow={flow} />
              <span>
                Paying <b>{merchantName}</b> • 100% Safe &amp; Secure <GiBolt />
              </span>
            </div>
            {!isTestMode && status !== 'error' && (
              <span className="vbadge">
                <GiCheck />
                VERIFIED MERCHANT
              </span>
            )}

            {flow.resolvedHeading && <div className="tlabel">{flow.resolvedHeading}</div>}

            <div className="qrframe qf1">
              <TemplateQrGraphic shellProps={props} flow={flow} fgColor="#0b0b13" size={200} />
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
    </LinkTemplateRoot>
  );
};

export default TicketStubObsidianGold;
