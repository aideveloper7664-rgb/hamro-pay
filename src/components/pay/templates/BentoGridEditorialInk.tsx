import React from 'react';
import type { PaymentFlowShellProps } from '../../PaymentFlowShell';
import { usePayFlow } from '../usePayFlow';
import { TEMPLATE_FONT_URLS } from './fontLoader';
import { buildScopedTemplateCss } from './templateStyles';
import {
  TemplateActionRow,
  TemplateAmountDisplay,
  TemplateAvatar,
  TemplateMetaFooter,
  TemplateNotices,
  TemplateQrGraphic,
  TemplateRoot,
  TemplateTestSimulatorCard,
  TemplateTimerRing,
  TemplateUpiCta,
  TemplateUtrSection,
} from './TemplatePrimitives';

const TEMPLATE_ID = 'bento-grid-editorial-ink';
const CSS = buildScopedTemplateCss(TEMPLATE_ID, 'editorial-ink', 'l7');

const BentoGridEditorialInk: React.FC<PaymentFlowShellProps> = (props) => {
  const flow = usePayFlow(props);
  const { merchantName, txnId, isTestMode = false, status } = props;

  return (
    <TemplateRoot
      templateId={TEMPLATE_ID}
      fontUrl={TEMPLATE_FONT_URLS.editorialInk}
      css={CSS}
      shellProps={props}
      flow={flow}
    >
      <div className="l7">
        <div className="card t t-m">
          <div className="mrow">
            <TemplateAvatar shellProps={props} flow={flow} />
            <div className="who">
              <h1 className="h">{merchantName}</h1>
              {flow.resolvedHeading && <div className="tlabel">{flow.resolvedHeading}</div>}
              {!isTestMode && status !== 'error' && (
                <span className="vbadge">✔ VERIFIED MERCHANT</span>
              )}
              <div className="mut" style={{ marginTop: 4 }}>
                Secure UPI checkout
              </div>
            </div>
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

        <div className="card t t-a">
          <div className="mut">Amount due</div>
          <TemplateAmountDisplay flow={flow} />
          <div className="txn">
            Txn ID · <code>{txnId}</code>
          </div>
          <TemplateNotices shellProps={props} flow={flow} />
        </div>

        <div className="card t t-q">
          <div className="qrframe qf3">
            <TemplateQrGraphic shellProps={props} flow={flow} fgColor="#111111" size={230} />
          </div>
          <TemplateActionRow shellProps={props} />
          <TemplateUpiCta shellProps={props} />
        </div>

        <div className="card t t-t">
          <TemplateTimerRing flow={flow} />
        </div>

        <div className="card t t-i">
          <div className="mut">Works with</div>
          <div className="chips">
            <span>Any UPI App</span>
            <span>QR Scan</span>
            <span>Bank UPI</span>
            <span>Direct Intent</span>
          </div>
        </div>

        {(props.enableUtrEntry || (isTestMode && props.testActions)) && (
          <div className="card t t-u" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <TemplateUtrSection shellProps={props} flow={flow} />
            {isTestMode && props.testActions && (
              <TemplateTestSimulatorCard shellProps={props} />
            )}
          </div>
        )}
      </div>

      <div style={{ maxWidth: 920, margin: '0 auto', padding: '0 14px 28px' }}>
        <TemplateMetaFooter shellProps={props} flow={flow} />
      </div>
    </TemplateRoot>
  );
};

export default BentoGridEditorialInk;
