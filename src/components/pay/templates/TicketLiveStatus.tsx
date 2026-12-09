import React from 'react';
import type { PaymentFlowShellProps } from '../../PaymentFlowShell';
import { usePayFlow } from '../usePayFlow';
import {
  TemplateAvatar,
  TemplateNotices,
  TemplateQrGraphic,
  TemplateRoot,
  TemplateUtrSection,
} from './TemplatePrimitives';

const TEMPLATE_ID = 'ticket-live-status';
const FONT_URL =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap';

const S = `.tpl-${TEMPLATE_ID}`;
const CSS = `
${S}{--bg:#1c1c1c;--ink:#0b0b12;--muted:#5b5b66;--green:#12a150;--green-soft:#e8f6ee;--strip:#8f8f8f;--frame:#e6e6e6;min-height:100vh;width:100%;background:var(--bg);color:var(--ink);font-family:Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased;overflow-x:hidden;position:relative}
${S}.is-preview{min-height:100%}
${S}.is-blur .tpl-inner{filter:blur(5px)}
${S} *{box-sizing:border-box}
${S} .tpl-inner{min-height:inherit;display:flex;align-items:center;justify-content:center;padding:24px 16px}
${S} .wrap{width:100%;max-width:430px;display:flex;flex-direction:column;align-items:center;gap:40px}
${S} .ticket{width:100%;border-radius:0 0 22px 22px;overflow:hidden;background:#fff;box-shadow:0 20px 50px rgba(0,0,0,.45)}
${S} .head{position:relative;background:#000;color:#fff;padding:26px 22px 18px;display:flex;align-items:center;justify-content:space-between;gap:10px}
${S} .head::before{content:"";position:absolute;left:0;right:0;top:0;height:8px;background:radial-gradient(circle at 8px 0,var(--bg) 6px,transparent 6.5px) 0 0/16px 8px repeat-x}
${S} .pill{background:#2a2a2a;border-radius:999px;padding:9px 16px;font-weight:600;font-size:14px;display:flex;align-items:center;gap:8px;white-space:nowrap}
${S} .pill i{width:8px;height:8px;border-radius:50%;background:#fff;display:block}
${S} .hr{display:flex;align-items:center;gap:10px;min-width:0}
${S} .txn{font-family:"JetBrains Mono",monospace;font-size:13px;font-weight:700;color:#ddd;letter-spacing:.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:180px}
${S} .close{width:28px;height:28px;border-radius:50%;border:0;background:#2a2a2a;color:#ddd;cursor:pointer;flex:none;font-size:12px;display:grid;place-items:center}
${S} .body{padding:30px 22px 26px;text-align:center}
${S} .label{font-size:13px;letter-spacing:.22em;color:#333;font-weight:500}
${S} .amount{font-size:46px;font-weight:800;letter-spacing:-1px;margin:8px 0 14px;line-height:1.1}
${S} .amount .dec{font-size:.5em;opacity:.65;font-weight:700}
${S} .paying{display:flex;align-items:center;justify-content:center;gap:8px;font-size:14px;color:#333;flex-wrap:wrap}
${S} .paying .avatar{width:30px;height:30px;border-radius:8px;background:#111;color:#fff;display:grid;place-items:center;font-weight:800;font-size:14px;overflow:hidden;flex:none}
${S} .paying .avatar img{width:100%;height:100%;object-fit:cover}
${S} .paying b{color:#000}
${S} .qrframe{margin:22px auto 16px;width:254px;padding:15px;background:var(--frame);border-radius:22px}
${S} .qrbox{position:relative;background:#fff;border-radius:12px;padding:8px;width:224px;height:224px;display:grid;place-items:center}
${S} .qr-slot{width:208px;height:208px;display:grid;place-items:center}
${S} .qr-slot svg,${S} .qr-img{display:block;width:208px!important;height:208px!important;object-fit:contain}
${S} .qrlogo{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:38px;height:38px;border-radius:50%;background:#fff;display:grid;place-items:center;padding:3px}
${S} .qrlogo .avatar{width:100%;height:100%;border-radius:50%;background:#111;color:#fff;display:grid;place-items:center;font-weight:800;font-size:15px;overflow:hidden}
${S} .qrlogo .avatar img{width:100%;height:100%;object-fit:cover}
${S} .hint{display:inline-block;background:var(--green-soft);color:var(--green);font-weight:600;font-size:14px;padding:9px 22px;border-radius:12px}
${S} .apps{display:flex;gap:8px;justify-content:center;margin-top:16px;flex-wrap:wrap}
${S} .apps span{background:#f1f5f2;border-radius:999px;padding:6px 12px;font-size:12px;font-weight:600;color:#333;display:flex;align-items:center;gap:6px}
${S} .apps span::before{content:"";width:6px;height:6px;border-radius:50%;background:#22c55e}
${S} .nt{display:flex;flex-direction:column;align-items:center;gap:8px;margin-top:14px}
${S} .nt:empty{display:none}
${S} .uniq-pill,${S} .pleft-pill,${S} .test-pill{font-size:12px;font-weight:600;padding:7px 12px;border-radius:10px;background:#fff7e6;color:#8a5a00;display:inline-flex;align-items:center;gap:6px}
${S} .note-txt{font-size:12px;color:var(--muted)}
${S} .utr{margin-top:18px;text-align:left}
${S} .utrlabel{display:flex;align-items:center;justify-content:space-between;font-size:12px;font-weight:700;color:#333;letter-spacing:.04em;margin-bottom:8px}
${S} .utrrow{display:flex;gap:8px}
${S} .input{flex:1;min-width:0;background:#f4f4f4;border:1.5px solid #e2e2e2;border-radius:10px;padding:12px 13px;color:#111;font:500 14px "JetBrains Mono",monospace;outline:none}
${S} .input:focus{border-color:#111}
${S} .input.is-err{border-color:#ef4444}
${S} .btn{display:inline-flex;align-items:center;justify-content:center;border:0;background:#000;color:#fff;font:700 14px Inter,sans-serif;padding:0 18px;border-radius:10px;cursor:pointer;white-space:nowrap}
${S} .btn:disabled{opacity:.55;cursor:wait}
${S} .fill-test-btn{background:none;border:0;color:var(--green);font-weight:700;cursor:pointer;font-size:12px}
${S} .msg.err{margin-top:7px;font-size:12.5px;font-weight:600;color:#dc2626}
${S} .utr .hint{display:block;background:none;color:#6b6b76;font-weight:500;font-size:12px;padding:7px 0 0;border-radius:0}
${S} .strip{position:relative;background:var(--strip);color:#111;padding:16px 22px 12px;border-top:2px dotted #fff}
${S} .row{display:flex;align-items:center;justify-content:space-between;gap:10px}
${S} .status{font-family:"JetBrains Mono",monospace;font-size:14px;font-weight:500;display:flex;align-items:center;gap:10px}
${S} .dot{width:9px;height:9px;border-radius:50%;background:#22c55e;animation:tlsPulse 1.2s infinite;flex:none}
@keyframes tlsPulse{50%{opacity:.25}}
${S} .timer{background:#f4f4f4;border-radius:8px;padding:4px 10px;font-family:"JetBrains Mono",monospace;font-weight:700;font-size:15px;display:flex;align-items:center;gap:7px}
${S} .timer svg{width:15px;height:15px;stroke:var(--green)}
${S} .timer.is-low{color:#dc2626}
${S} .powered{text-align:center;font-size:12px;font-weight:700;color:#0f6d3a;margin-top:6px}
${S} .toast{background:#262626;color:#fff;border-radius:12px;padding:18px 26px;font-weight:600;font-size:15px;display:flex;align-items:center;gap:14px;box-shadow:0 8px 24px rgba(0,0,0,.4)}
${S} .toast i{width:12px;height:12px;border-radius:50%;border:2px solid #777;display:block}
`;

const TicketLiveStatus: React.FC<PaymentFlowShellProps> = (props) => {
  const flow = usePayFlow(props);
  const { merchantName, txnId, brandPoweredBy = 'HamroPay', autoDetect } = props;
  const { whole, dec } = flow.amountParts;

  return (
    <TemplateRoot
      templateId={TEMPLATE_ID}
      fontUrl={FONT_URL}
      css={CSS}
      shellProps={props}
      flow={flow}
    >
      <div className="wrap">
        <div className="ticket">
          <div className="head">
            <div className="pill">
              <i />
              Live Status
            </div>
            <div className="hr">
              <div className="txn">{txnId}</div>
              <button
                type="button"
                className="close"
                onClick={flow.handleRequestClose}
                aria-label="Close"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="body">
            <div className="label">TO RECEIVE PAYMENT</div>
            <div className="amount">
              ₹{whole}
              {dec && <span className="dec">{dec}</span>}
            </div>
            <div className="paying">
              <TemplateAvatar shellProps={props} flow={flow} />
              <span>
                Paying <b>{merchantName}</b> • 100% Safe &amp; Secure ⚡
              </span>
            </div>

            <div className="qrframe">
              <div className="qrbox">
                <TemplateQrGraphic shellProps={props} flow={flow} fgColor="#0b0b12" size={208} />
                <div className="qrlogo">
                  <TemplateAvatar shellProps={props} flow={flow} />
                </div>
              </div>
            </div>

            <div className="hint">QR scan karke payment karein</div>
            <div className="apps">
              <span>GPay</span>
              <span>PhonePe</span>
              <span>Paytm</span>
              <span>BHIM</span>
            </div>

            <div className="nt">
              <TemplateNotices shellProps={props} flow={flow} />
            </div>

            {props.enableUtrEntry && <TemplateUtrSection shellProps={props} flow={flow} />}
          </div>

          <div className="strip">
            <div className="row">
              <div className="status">
                <span className="dot" />
                <span>{autoDetect === false ? 'Waiting for payment…' : 'Autodetecting payment…'}</span>
              </div>
              <div className={`timer ${flow.isLowTime ? 'is-low' : ''}`}>
                <svg viewBox="0 0 24 24" fill="none" strokeWidth="2.4" strokeLinecap="round">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
                <span>{flow.formattedTime}</span>
              </div>
            </div>
            {!flow.shouldHideBranding && <div className="powered">Powered by {brandPoweredBy}</div>}
          </div>
        </div>

        {!flow.shouldHideBranding && (
          <div className="toast">
            <i />
            <span>Selected: {brandPoweredBy}</span>
          </div>
        )}
      </div>
    </TemplateRoot>
  );
};

export default TicketLiveStatus;
