import React from 'react';
import type { PaymentFlowShellProps } from '../../PaymentFlowShell';
import { usePayFlow } from '../usePayFlow';
import {
  TemplateAvatar,
  TemplateMetaFooter,
  TemplateNotices,
  TemplateQrGraphic,
  TemplateRoot,
  TemplateTimerBar,
  TemplateUtrSection,
} from './TemplatePrimitives';
import {
  buildCustomTemplateCss,
  GiCheck,
  GiClose,
  GiOpenApp,
  GiSave,
  MockupAmount,
} from './newTemplateBase';

const TEMPLATE_ID = 'dock-sunset-pop';
const FONT_URL =
  'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Poppins:wght@400;500;600;700&display=swap';

const VARS =
  "--bg:#ff6a3d;--surface:#ffffff;--surface2:#fff4ee;--text:#2a0f1a;--muted:#8d5b6a;--accent:#ff5a36;--ink:#ffffff;--accent2:#ffb703;--line:#ffd9c9;--radius:26px;--rsm:12px;--bw:1px;--shadow:0 22px 54px rgba(120,20,0,.28);--btn:linear-gradient(135deg,#ff5a36,#ff8a3d);--btnb:transparent;--font:'Poppins';--fh:'Poppins'";

const S = `.tpl-${TEMPLATE_ID}`;
const CSS = buildCustomTemplateCss(
  TEMPLATE_ID,
  VARS,
  `
${S}{background:linear-gradient(170deg,#ff8a3d,#ff3d81 70%,#c026d3)}
${S}:not(.is-preview){background-attachment:fixed}
${S} .dk{width:100%;max-width:430px;margin:0 auto;padding-bottom:96px}
${S}.is-preview .dk{padding-bottom:16px}
${S} .dktop{padding:20px 18px 8px;display:flex;flex-direction:column;gap:14px;color:#fff}
${S} .dktop .tlabel,${S} .dktop .txn,${S} .dktop .txn code{color:rgba(255,255,255,.88)}
${S} .dktop .vbadge{color:#fde68a}
${S} .dkbar{display:flex;align-items:center;justify-content:space-between;gap:10px}
${S} .dkqr{display:flex;flex-direction:column;align-items:center;gap:10px;padding:6px 0;--qrs:212px}
${S} .dkamt{text-align:center}
${S} .dkamt .amt{font-size:48px}
${S} .dkbody{background:var(--surface);border-radius:var(--radius);margin:14px 14px 0;padding:18px 16px;box-shadow:var(--shadow);display:flex;flex-direction:column;gap:14px}
${S} .utrd summary{cursor:pointer;font-weight:700;font-size:13.5px;color:var(--accent2);list-style:none}
${S} .utrd summary::-webkit-details-marker{display:none}
${S}:not(.is-preview) .dock{position:fixed;left:50%;bottom:0;transform:translateX(-50%);width:100%;max-width:430px;background:color-mix(in srgb,var(--surface) 92%,transparent);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border-top:var(--bw) solid var(--line);padding:12px 14px;display:flex;gap:10px;z-index:20}
${S}.is-preview .dock{position:sticky;bottom:0;width:100%;background:color-mix(in srgb,var(--surface) 92%,transparent);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border-top:var(--bw) solid var(--line);padding:12px 14px;display:flex;gap:10px;z-index:20;margin-top:10px}
${S} .dock .btn{flex:1}
`,
);

const DockSunsetPop: React.FC<PaymentFlowShellProps> = (props) => {
  const flow = usePayFlow(props);
  const {
    merchantName,
    txnId,
    isTestMode = false,
    status,
    onDownloadQr,
    isDownloadingQr = false,
    qrImageSrc,
    upiPayUrl,
    isPreview = false,
  } = props;

  const showSave = Boolean(onDownloadQr && (qrImageSrc || upiPayUrl) && !isPreview) || isPreview;
  const showUpi = Boolean(upiPayUrl);

  return (
    <TemplateRoot
      templateId={TEMPLATE_ID}
      fontUrl={FONT_URL}
      css={CSS}
      shellProps={props}
      flow={flow}
    >
      <div className="dk">
        <div className="dktop">
          <div className="dkbar">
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

          <div className="dkqr">
            <div className="qrframe qf2">
              <TemplateQrGraphic shellProps={props} flow={flow} fgColor="#0b0b13" size={212} />
            </div>
          </div>

          <div className="dkamt">
            <MockupAmount flow={flow} />
            <div className="txn">
              TXN <code>{txnId}</code>
            </div>
          </div>
        </div>

        <div className="dkbody">
          <div className="card p">
            <TemplateTimerBar flow={flow} label="Expires in" />
          </div>

          <div className="nt-box">
            <TemplateNotices shellProps={props} flow={flow} />
          </div>

          {props.enableUtrEntry && (
            <details className="card p utrd" open={isTestMode || Boolean(props.verifyError)}>
              <summary>
                {isTestMode ? 'Test UTR Simulator' : 'Already paid? Enter UTR reference'}
              </summary>
              <div style={{ marginTop: 12 }}>
                <TemplateUtrSection shellProps={props} flow={flow} />
              </div>
            </details>
          )}

          <TemplateMetaFooter shellProps={props} flow={flow} />
        </div>

        {(showSave || showUpi) && (
          <div className="dock">
            {showSave && (
              <button
                type="button"
                className="btn ghost"
                onClick={isPreview ? undefined : onDownloadQr}
                disabled={!isPreview && isDownloadingQr}
              >
                <GiSave />
                <span>{isDownloadingQr ? 'Saving…' : 'Save QR'}</span>
              </button>
            )}
            {showUpi && upiPayUrl && (
              <a
                className="btn"
                href={isPreview ? '#preview-upi' : upiPayUrl}
                onClick={isPreview ? (e) => e.preventDefault() : undefined}
              >
                <GiOpenApp />
                <span>Open UPI app</span>
              </a>
            )}
          </div>
        )}
      </div>
    </TemplateRoot>
  );
};

export default DockSunsetPop;
