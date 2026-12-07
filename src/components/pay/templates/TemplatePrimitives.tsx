import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { AlertTriangle, Check, RefreshCw, X } from 'lucide-react';
import type { PaymentFlowShellProps } from '../../PaymentFlowShell';
import type { PayFlowController } from '../usePayFlow';
import { ensureTemplateFonts } from './fontLoader';
import { PayFlowOverlays } from '../PayFlowOverlays';

interface TemplateRootProps {
  templateId: string;
  fontUrl: string;
  css: string;
  shellProps: PaymentFlowShellProps;
  flow: PayFlowController;
  children: React.ReactNode;
}

export const TemplateRoot: React.FC<TemplateRootProps> = ({
  templateId,
  fontUrl,
  css,
  shellProps,
  flow,
  children,
}) => {
  ensureTemplateFonts(fontUrl);
  const { isPreview = false, isPreviewDesktop = false } = shellProps;
  const { showPageBlur } = flow;

  const classes = [
    `tpl-${templateId}`,
    isPreview ? 'is-preview' : '',
    isPreview && !isPreviewDesktop ? 'is-preview-mobile' : '',
    isPreviewDesktop ? 'is-preview-desktop' : '',
    showPageBlur ? 'is-blur' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes}>
      <style>{css}</style>
      <div className="tpl-inner">{children}</div>
      <PayFlowOverlays shellProps={shellProps} flow={flow} />
    </div>
  );
};

export const TemplateAvatar: React.FC<{
  shellProps: PaymentFlowShellProps;
  flow: PayFlowController;
}> = ({ shellProps, flow }) => {
  const { merchantName, logoUrl } = shellProps;
  const { logoError, setLogoError } = flow;
  const initial = (merchantName?.trim().charAt(0) || 'M').toUpperCase();

  return (
    <div className="avatar">
      {logoUrl && !logoError ? (
        <img
          src={logoUrl}
          alt={merchantName}
          referrerPolicy="no-referrer"
          onError={() => setLogoError(true)}
        />
      ) : (
        initial
      )}
    </div>
  );
};

export const TemplateAmountDisplay: React.FC<{
  flow: PayFlowController;
  className?: string;
}> = ({ flow, className = 'amt h' }) => {
  const { whole, dec } = flow.amountParts;
  return (
    <div className={className}>
      <span>{whole}</span>
      {dec && <span className="dec">{dec}</span>}
    </div>
  );
};

export const TemplateQrGraphic: React.FC<{
  shellProps: PaymentFlowShellProps;
  flow: PayFlowController;
  fgColor: string;
  size?: number;
}> = ({ shellProps, flow, fgColor, size = 210 }) => {
  const { qrImageSrc, upiPayUrl } = shellProps;
  const { qrImgError, setQrImgError } = flow;

  return (
    <div className="qr-slot">
      {qrImageSrc && !qrImgError ? (
        <img
          src={qrImageSrc}
          alt="UPI Payment QR Code"
          crossOrigin="anonymous"
          referrerPolicy="no-referrer"
          className="qr-img"
          onError={() => setQrImgError(true)}
        />
      ) : upiPayUrl ? (
        <QRCodeSVG
          value={upiPayUrl}
          size={size}
          bgColor="#ffffff"
          fgColor={fgColor}
          level="M"
        />
      ) : (
        <div style={{ fontSize: 12, color: '#6b7280', padding: 12, textAlign: 'center' }}>
          QR unavailable
        </div>
      )}
    </div>
  );
};

export const TemplateTimerRing: React.FC<{
  flow: PayFlowController;
  subText?: string;
}> = ({ flow, subText = 'Complete payment before time runs out' }) => {
  const r = 34;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - flow.progressFraction);

  return (
    <div className={`tm ringwrap ${flow.isLowTime ? 'is-low' : ''}`}>
      <div className="ringt">
        <svg viewBox="0 0 80 80">
          <circle className="rb" cx="40" cy="40" r={r} />
          <circle
            className="rf"
            cx="40"
            cy="40"
            r={r}
            strokeDasharray={c}
            strokeDashoffset={offset}
          />
        </svg>
        <b>{flow.formattedTime}</b>
      </div>
      <div className="tmtxt">
        <small>Session expires in</small>
        <span>{subText}</span>
      </div>
    </div>
  );
};

export const TemplateTimerBar: React.FC<{
  flow: PayFlowController;
  label?: string;
}> = ({ flow, label = 'Session expires in' }) => (
  <div className={`tm ${flow.isLowTime ? 'is-low' : ''}`}>
    <div className="barrow">
      <small>{label}</small>
      <b>{flow.formattedTime}</b>
    </div>
    <div className="track">
      <i style={{ width: `${flow.progressFraction * 100}%` }} />
    </div>
  </div>
);

export const TemplateTimerDigits: React.FC<{
  flow: PayFlowController;
  label?: string;
}> = ({ flow, label = 'Expires in' }) => (
  <div className={`tm digwrap ${flow.isLowTime ? 'is-low' : ''}`}>
    <small>{label}</small>
    <div className="dg">
      <b>{flow.timerMinutes}</b>
      <em>:</em>
      <b>{flow.timerSeconds}</b>
    </div>
  </div>
);

export const TemplateUtrSection: React.FC<{
  shellProps: PaymentFlowShellProps;
  flow: PayFlowController;
}> = ({ shellProps, flow }) => {
  const {
    enableUtrEntry = false,
    utr = '',
    onUtrChange,
    onFillTestUtr,
    onVerifyUtr,
    isVerifyingUtr = false,
    verifyError,
    utrHintText,
    isShaking = false,
    isTestMode = false,
    status,
    isPreview = false,
  } = shellProps;

  if (!enableUtrEntry) return null;

  return (
    <div className="utr">
      <div className="utrlabel">
        <span>{isTestMode ? 'TEST UTR SIMULATOR' : 'Already paid? Enter UTR'}</span>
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
          placeholder={isTestMode ? '000000000000' : '12-digit UTR number'}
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
          {isVerifyingUtr ? 'Verifying…' : 'Verify'}
        </button>
      </div>
      {verifyError && <div className="msg err">{verifyError}</div>}
      <div className="hint">
        {utrHintText || 'Find the UTR in your bank app transaction history'}
      </div>
    </div>
  );
};

export const TemplateTestSimulatorCard: React.FC<{
  shellProps: PaymentFlowShellProps;
}> = ({ shellProps }) => {
  const { isTestMode, testActions } = shellProps;
  if (!isTestMode || !testActions) return null;

  return (
    <div className="card p">
      <div className="utrlabel" style={{ marginBottom: 4 }}>
        TEST SIMULATOR ACTIONS
      </div>
      <p className="note-txt" style={{ marginTop: 0 }}>
        Simulate an instant payment outcome for this test order
      </p>
      <div className="sim-grid">
        <button
          type="button"
          className="sim-btn sim-ok"
          disabled={testActions.loading !== null}
          onClick={() => testActions.onAction('success')}
        >
          {testActions.loading === 'success' ? (
            <RefreshCw size={13} className="animate-spin" />
          ) : (
            <Check size={13} />
          )}
          <span>Success</span>
        </button>
        <button
          type="button"
          className="sim-btn sim-fail"
          disabled={testActions.loading !== null}
          onClick={() => testActions.onAction('failed')}
        >
          {testActions.loading === 'failed' ? (
            <RefreshCw size={13} className="animate-spin" />
          ) : (
            <X size={13} />
          )}
          <span>Failed</span>
        </button>
        <button
          type="button"
          className="sim-btn sim-cancel"
          disabled={testActions.loading !== null}
          onClick={() => testActions.onAction('cancelled')}
        >
          {testActions.loading === 'cancelled' ? (
            <RefreshCw size={13} className="animate-spin" />
          ) : (
            <X size={13} />
          )}
          <span>Cancel</span>
        </button>
      </div>
    </div>
  );
};

export const TemplateActionRow: React.FC<{
  shellProps: PaymentFlowShellProps;
  includeUpiLink?: boolean;
  className?: string;
}> = ({ shellProps, includeUpiLink = false, className = 'acts' }) => {
  const {
    onDownloadQr,
    isDownloadingQr = false,
    qrImageSrc,
    upiPayUrl,
    isPreview = false,
  } = shellProps;

  const showSave = Boolean(onDownloadQr && (qrImageSrc || upiPayUrl) && !isPreview) || isPreview;
  const showUpi = includeUpiLink && Boolean(upiPayUrl);

  if (!showSave && !showUpi) return null;

  return (
    <div className={className}>
      {showSave && (
        <button
          type="button"
          className="btn ghost"
          onClick={isPreview ? undefined : onDownloadQr}
          disabled={!isPreview && isDownloadingQr}
        >
          {isDownloadingQr ? 'Saving…' : '⬇ Save QR'}
        </button>
      )}
      {showUpi && upiPayUrl && (
        <a
          className="btn"
          href={isPreview ? '#preview-upi' : upiPayUrl}
          onClick={isPreview ? (e) => e.preventDefault() : undefined}
        >
          Open in UPI app ↗
        </a>
      )}
    </div>
  );
};

export const TemplateUpiCta: React.FC<{
  shellProps: PaymentFlowShellProps;
  label?: string;
}> = ({ shellProps, label = 'Open in UPI app ↗' }) => {
  const { upiPayUrl, isPreview = false } = shellProps;
  if (!upiPayUrl) return null;

  return (
    <a
      className="btn"
      href={isPreview ? '#preview-upi' : upiPayUrl}
      onClick={isPreview ? (e) => e.preventDefault() : undefined}
    >
      {label}
    </a>
  );
};

export const TemplateNotices: React.FC<{
  shellProps: PaymentFlowShellProps;
  flow: PayFlowController;
}> = ({ shellProps, flow }) => {
  const {
    hasUniqueAmount = false,
    uniqueAmountMessage,
    isTestMode = false,
    paymentsLeftText,
    note,
  } = shellProps;

  return (
    <>
      {paymentsLeftText && <div className="pleft-pill">{paymentsLeftText}</div>}
      {hasUniqueAmount && !isTestMode && (
        <div className="uniq-pill">
          {uniqueAmountMessage ||
            `Pay exact ${flow.displayAmountClean} for instant auto-verification`}
        </div>
      )}
      {note && <div className="note-txt">{note}</div>}
      {isTestMode && (
        <div className="test-pill">
          <AlertTriangle size={12} />
          <span>Test Mode — No real money charged</span>
        </div>
      )}
    </>
  );
};

export const TemplateMetaFooter: React.FC<{
  shellProps: PaymentFlowShellProps;
  flow: PayFlowController;
}> = ({ shellProps, flow }) => {
  const {
    brandPoweredBy = 'HamroPay',
    supportEmail,
    supportPhone,
    isPreview = false,
  } = shellProps;
  const {
    resolvedSupportLine,
    resolvedFooterText,
    shouldHideBranding,
    setShowContactModal,
  } = flow;

  const hasSupportAction = Boolean((supportEmail || supportPhone) && !isPreview);

  if (
    !resolvedSupportLine &&
    !resolvedFooterText &&
    shouldHideBranding &&
    !hasSupportAction
  ) {
    return null;
  }

  return (
    <div className="meta-foot">
      {resolvedSupportLine && <div>{resolvedSupportLine}</div>}
      {hasSupportAction && (
        <div>
          <button type="button" onClick={() => setShowContactModal(true)}>
            Payment Support
          </button>
        </div>
      )}
      {resolvedFooterText && <div>{resolvedFooterText}</div>}
      {!shouldHideBranding && <div>Powered by {brandPoweredBy}</div>}
    </div>
  );
};
