import React from 'react';
import type { PaymentFlowShellProps } from '../../PaymentFlowShell';
import { usePayFlow } from '../usePayFlow';
import { TEMPLATE_FONT_URLS } from './fontLoader';
import { buildScopedTemplateCss } from './templateStyles';
import {
  TemplateAmountDisplay,
  TemplateAvatar,
  TemplateMetaFooter,
  TemplateNotices,
  TemplateQrGraphic,
  TemplateRoot,
  TemplateTestSimulatorCard,
  TemplateTimerDigits,
  TemplateUtrSection,
} from './TemplatePrimitives';

const TEMPLATE_ID = 'wallet-card-editorial-ink';
const CSS = buildScopedTemplateCss(TEMPLATE_ID, 'editorial-ink', 'l10');

const WalletCardEditorialInk: React.FC<PaymentFlowShellProps> = (props) => {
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
      fontUrl={TEMPLATE_FONT_URLS.editorialInk}
      css={CSS}
      shellProps={props}
      flow={flow}
    >
      <div className="l10">
        <div className="wc">
          <div className="wtop">
            <b>UPI PAY</b>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <TemplateAvatar shellProps={props} flow={flow} />
              <button
                type="button"
                className="close"
                style={{
                  background: 'rgba(255,255,255,.18)',
                  color: '#fff',
                  borderColor: 'rgba(255,255,255,.25)',
                }}
                onClick={flow.handleRequestClose}
                aria-label="Close"
              >
                ✕
              </button>
            </div>
          </div>
          <div>
            <div className="chip" />
            <div className="num">{txnId}</div>
          </div>
          <div className="wbot">
            <div style={{ minWidth: 0 }}>
              <div className="nm h">{merchantName}</div>
              {flow.resolvedHeading && <div className="tlabel" style={{ color: 'inherit', opacity: 0.8 }}>{flow.resolvedHeading}</div>}
              {!isTestMode && status !== 'error' && (
                <span className="vbadge">✔ VERIFIED MERCHANT</span>
              )}
            </div>
            <TemplateAmountDisplay flow={flow} />
          </div>
        </div>

        <div className="card qrrow">
          <div className="qrframe qf1">
            <TemplateQrGraphic shellProps={props} flow={flow} fgColor="#111111" size={140} />
          </div>
          <TemplateTimerDigits flow={flow} label="Expires in" />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <TemplateNotices shellProps={props} flow={flow} />
        </div>

        {(showSave || showUpi) && (
          <div className={`quick ${!(showSave && showUpi) ? 'single' : ''}`}>
            {showSave && (
              <button
                type="button"
                className="btn ghost"
                onClick={isPreview ? undefined : onDownloadQr}
                disabled={!isPreview && isDownloadingQr}
              >
                ⬇<span>{isDownloadingQr ? 'Saving…' : 'Save QR'}</span>
              </button>
            )}
            {showUpi && upiPayUrl && (
              <a
                className="btn"
                href={isPreview ? '#preview-upi' : upiPayUrl}
                onClick={isPreview ? (e) => e.preventDefault() : undefined}
              >
                ↗<span>Open app</span>
              </a>
            )}
          </div>
        )}

        {props.enableUtrEntry && (
          <div className="card p">
            <TemplateUtrSection shellProps={props} flow={flow} />
          </div>
        )}

        <TemplateTestSimulatorCard shellProps={props} />

        <TemplateMetaFooter shellProps={props} flow={flow} />
      </div>
    </TemplateRoot>
  );
};

export default WalletCardEditorialInk;
