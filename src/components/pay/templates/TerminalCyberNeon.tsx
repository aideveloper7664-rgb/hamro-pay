import React from 'react';
import type { PaymentFlowShellProps } from '../../PaymentFlowShell';
import { usePayFlow } from '../usePayFlow';
import {
  TemplateActionRow,
  TemplateMetaFooter,
  TemplateNotices,
  TemplateQrGraphic,
  TemplateRoot,
  TemplateUpiCta,
} from './TemplatePrimitives';
import { buildCustomTemplateCss, GiCheck, GiClose, GiReturn, MockupAmount } from './newTemplateBase';

const TEMPLATE_ID = 'terminal-cyber-neon';
const FONT_URL =
  'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap';

const VARS =
  "--bg:#07070f;--surface:#0f0f1c;--surface2:#161628;--text:#eaffff;--muted:#7f8fb3;--accent:#00f0ff;--ink:#001317;--accent2:#ff2bd6;--line:#1f2a5a;--radius:8px;--rsm:6px;--bw:1px;--shadow:0 0 44px rgba(0,240,255,.16);--btn:linear-gradient(90deg,#00f0ff,#ff2bd6);--btnb:transparent;--font:'Space Grotesk';--fh:'Space Grotesk'";

const S = `.tpl-${TEMPLATE_ID}`;
const CSS = buildCustomTemplateCss(
  TEMPLATE_ID,
  VARS,
  `
${S}{font-family:'JetBrains Mono',monospace}
${S} .trm{width:100%;max-width:440px;margin:0 auto;padding:18px 12px 28px;display:flex;flex-direction:column;gap:14px}
${S} .trmwin{background:var(--surface);border:var(--bw) solid var(--line);border-radius:var(--radius);overflow:hidden;box-shadow:var(--shadow)}
${S} .trmbar{background:var(--surface2);border-bottom:var(--bw) solid var(--line);padding:10px 14px;display:flex;align-items:center;gap:8px;font-size:12px;color:var(--muted)}
${S} .trmbar i{width:10px;height:10px;border-radius:50%;display:block}
${S} .trmbar i:nth-child(1){background:#ef4444}
${S} .trmbar i:nth-child(2){background:#f59e0b}
${S} .trmbar i:nth-child(3){background:#22c55e}
${S} .trmbar span{flex:1;text-align:center;font-weight:700;letter-spacing:.05em}
${S} .trmbody{padding:18px 16px;display:flex;flex-direction:column;gap:12px;font-size:13px}
${S} .ln{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
${S} .ln .pr{color:var(--accent);font-weight:700}
${S} .ln.dim{color:var(--muted)}
${S} .trmamt .amt{font-size:46px;color:var(--accent)}
${S} .trmqr{display:flex;justify-content:center;padding:8px 0;--qrs:208px}
${S} .trmbody > .btn{width:100%}
`,
);

const TerminalCyberNeon: React.FC<PaymentFlowShellProps> = (props) => {
  const flow = usePayFlow(props);
  const {
    merchantName,
    txnId,
    isTestMode = false,
    status,
    enableUtrEntry = false,
    utr = '',
    onUtrChange,
    onFillTestUtr,
    onVerifyUtr,
    isVerifyingUtr = false,
    verifyError,
    utrHintText,
    isShaking = false,
    isPreview = false,
  } = props;

  return (
    <TemplateRoot
      templateId={TEMPLATE_ID}
      fontUrl={FONT_URL}
      css={CSS}
      shellProps={props}
      flow={flow}
    >
      <div className="trm">
        <div className="trmwin">
          <div className="trmbar">
            <i />
            <i />
            <i />
            <span>secure-pay — upi</span>
            <button
              type="button"
              className="close"
              onClick={flow.handleRequestClose}
              aria-label="Close"
            >
              <GiClose />
            </button>
          </div>

          <div className="trmbody">
            <div className="ln">
              <span className="pr">$</span> pay --to <b>{merchantName}</b>
              {!isTestMode && status !== 'error' && (
                <span className="vbadge">
                  <GiCheck />
                  verified
                </span>
              )}
            </div>
            {flow.resolvedHeading && <div className="ln dim"># {flow.resolvedHeading}</div>}

            <div className="trmamt">
              <MockupAmount flow={flow} />
            </div>

            <div className="ln dim">
              # txn <code>{txnId}</code>
            </div>

            <div className="ln">
              <span className="pr">$</span> qr --render
            </div>
            <div className="trmqr">
              <div className="qrframe qf1">
                <TemplateQrGraphic shellProps={props} flow={flow} fgColor="#0b0b13" size={208} />
              </div>
            </div>

            <TemplateActionRow shellProps={props} />

            <div className={`ln ${flow.isLowTime ? 'is-low' : ''}`}>
              <span className="pr">$</span> session --expires-in <b>{flow.formattedTime}</b>
            </div>
            <div className={`track ${flow.isLowTime ? 'is-low' : ''}`}>
              <i style={{ width: `${flow.progressFraction * 100}%` }} />
            </div>

            <div className="nt-box">
              <TemplateNotices shellProps={props} flow={flow} />
            </div>

            {enableUtrEntry && (
              <div>
                <div
                  className="utrlabel"
                  style={{ marginBottom: 6, textTransform: 'none', letterSpacing: 0 }}
                >
                  <div className="ln">
                    <span className="pr">$</span> {isTestMode ? 'verify --test-utr' : 'verify --utr'}
                  </div>
                  {isTestMode && onFillTestUtr && !isPreview && (
                    <button type="button" onClick={onFillTestUtr} className="fill-test-btn">
                      Fill Test UTR
                    </button>
                  )}
                </div>
                <div className="utrrow">
                  <input
                    ref={flow.utrInputRef}
                    type="text"
                    className={`input ${isShaking || verifyError ? 'is-err' : ''}`}
                    inputMode={isTestMode ? 'numeric' : 'text'}
                    maxLength={30}
                    placeholder={isTestMode ? '000000000000' : '12-digit UTR'}
                    autoComplete="off"
                    value={utr}
                    readOnly={isPreview}
                    disabled={!isPreview && (isVerifyingUtr || status !== 'active')}
                    onChange={isPreview ? undefined : onUtrChange}
                    onKeyDown={(e) => {
                      if (!isPreview && e.key === 'Enter' && onVerifyUtr) {
                        onVerifyUtr();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn"
                    onClick={isPreview ? undefined : onVerifyUtr}
                    disabled={!isPreview && (isVerifyingUtr || status !== 'active')}
                  >
                    {isVerifyingUtr ? '…' : 'Run'} <GiReturn />
                  </button>
                </div>
                {verifyError && <div className="msg err">{verifyError}</div>}
                {utrHintText && <div className="hint">{utrHintText}</div>}
              </div>
            )}

            <TemplateUpiCta shellProps={props} />
          </div>
        </div>

        <TemplateMetaFooter shellProps={props} flow={flow} />
      </div>
    </TemplateRoot>
  );
};

export default TerminalCyberNeon;
