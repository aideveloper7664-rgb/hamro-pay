import React from 'react';
import type { PaymentFlowShellProps } from '../../PaymentFlowShell';
import { usePayFlow } from '../usePayFlow';
import {
  TemplateAvatar,
  TemplateMetaFooter,
  TemplateNotices,
  TemplateQrGraphic,
  TemplateRoot,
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

const TEMPLATE_ID = 'island-aurora-glass';
const FONT_URL =
  'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Sora:wght@400;500;600;700;800&display=swap';

const VARS =
  "--bg:#0e1030;--surface:rgba(255,255,255,.085);--surface2:rgba(255,255,255,.12);--text:#ffffff;--muted:#b4b9e6;--accent:#a78bfa;--ink:#12062b;--accent2:#22d3ee;--line:rgba(255,255,255,.18);--radius:28px;--rsm:12px;--bw:1px;--shadow:0 24px 60px rgba(0,0,0,.4);--btn:linear-gradient(135deg,#8b5cf6,#22d3ee);--btnb:transparent;--font:'Sora';--fh:'Sora'";

const S = `.tpl-${TEMPLATE_ID}`;
const CSS = buildCustomTemplateCss(
  TEMPLATE_ID,
  VARS,
  `
${S}{background:radial-gradient(60% 45% at 15% 10%,#3d2f85,transparent 65%),radial-gradient(50% 45% at 88% 20%,#0e7490,transparent 65%),#0e1030}
${S}:not(.is-preview){background-attachment:fixed}
${S} .card,${S} .ispill,${S} .rnd,${S} .istime{backdrop-filter:blur(18px) saturate(1.4);-webkit-backdrop-filter:blur(18px) saturate(1.4)}
${S} .is{width:100%;max-width:420px;margin:0 auto;padding:18px 14px 30px;display:flex;flex-direction:column;align-items:center;gap:16px}
${S} .ispill{width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;background:var(--surface);border:var(--bw) solid var(--line);border-radius:99px;padding:8px 10px 8px 10px;box-shadow:var(--shadow)}
${S} .ispill .avatar{width:38px;height:38px;font-size:16px}
${S} .ispill h1{font-size:15px}
${S} .isorb{position:relative;width:280px;height:280px;display:grid;place-items:center}
${S} .isring{position:absolute;inset:0;transform:rotate(-90deg);pointer-events:none}
${S} .isring .rb{stroke-width:3.5}
${S} .isring .rf{stroke-width:3.5}
${S} .isqr{width:222px;height:222px;border-radius:50%;background:#fff;padding:24px;display:grid;place-items:center;box-shadow:0 18px 46px rgba(0,0,0,.3);overflow:hidden}
${S} .isqr .qr-slot{width:100%!important;height:100%!important;display:grid;place-items:center}
${S} .isqr .qr-slot svg,${S} .isqr .qr-img{display:block;width:100%!important;height:100%!important;object-fit:contain}
${S} .isamt{text-align:center}
${S} .isamt .amt{font-size:50px}
${S} .istime{font:700 13px var(--fh),sans-serif;padding:5px 14px;border-radius:99px;background:var(--surface);border:var(--bw) solid var(--line);display:inline-block;margin-top:4px;font-variant-numeric:tabular-nums}
${S} .isacts{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;width:100%;max-width:260px}
${S} .isacts.single{grid-template-columns:1fr;max-width:140px}
${S} .rnd{display:flex;flex-direction:column;align-items:center;gap:6px;background:var(--surface);border:var(--bw) solid var(--line);border-radius:20px;padding:12px 6px;color:var(--text);text-decoration:none;font:600 12px var(--font),sans-serif;cursor:pointer;transition:.15s}
${S} .rnd:hover{filter:brightness(1.07)}
${S} .rnd .gi{width:20px;height:20px}
${S} .rnd.main{background:var(--btn);color:var(--ink);border-color:var(--btnb)}
${S} .isutr{width:100%}
`,
);

const ORB_RADIUS = 46;
const ORB_CIRCUMFERENCE = 2 * Math.PI * ORB_RADIUS;

const IslandAuroraGlass: React.FC<PaymentFlowShellProps> = (props) => {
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
  const actionCount = (showSave ? 1 : 0) + (showUpi ? 1 : 0);

  return (
    <TemplateRoot
      templateId={TEMPLATE_ID}
      fontUrl={FONT_URL}
      css={CSS}
      shellProps={props}
      flow={flow}
    >
      <div className="is">
        <div className="ispill">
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

        <div className="isorb">
          <svg className="isring" viewBox="0 0 100 100">
            <circle className="rb" cx="50" cy="50" r={ORB_RADIUS} />
            <circle
              className="rf"
              cx="50"
              cy="50"
              r={ORB_RADIUS}
              strokeDasharray={ORB_CIRCUMFERENCE}
              strokeDashoffset={ORB_CIRCUMFERENCE * (1 - flow.progressFraction)}
            />
          </svg>
          <div className="isqr">
            <TemplateQrGraphic shellProps={props} flow={flow} fgColor="#0b0b13" size={174} />
          </div>
        </div>

        <div className="isamt">
          <MockupAmount flow={flow} />
          <div className="txn">
            TXN <code>{txnId}</code>
          </div>
          <div className={`istime ${flow.isLowTime ? 'is-low' : ''}`}>
            {flow.formattedTime} left
          </div>
        </div>

        {actionCount > 0 && (
          <div className={`isacts ${actionCount === 1 ? 'single' : ''}`}>
            {showSave && (
              <button
                type="button"
                className="rnd"
                onClick={isPreview ? undefined : onDownloadQr}
                disabled={!isPreview && isDownloadingQr}
              >
                <GiSave />
                <span>{isDownloadingQr ? 'Saving…' : 'Save QR'}</span>
              </button>
            )}
            {showUpi && upiPayUrl && (
              <a
                className="rnd main"
                href={isPreview ? '#preview-upi' : upiPayUrl}
                onClick={isPreview ? (e) => e.preventDefault() : undefined}
              >
                <GiOpenApp />
                <span>Open app</span>
              </a>
            )}
          </div>
        )}

        <div className="nt-box">
          <TemplateNotices shellProps={props} flow={flow} />
        </div>

        {props.enableUtrEntry && (
          <div className="card p isutr">
            <TemplateUtrSection shellProps={props} flow={flow} />
          </div>
        )}

        <TemplateMetaFooter shellProps={props} flow={flow} />
      </div>
    </TemplateRoot>
  );
};

export default IslandAuroraGlass;
