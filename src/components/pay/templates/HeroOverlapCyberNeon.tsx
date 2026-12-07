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

const TEMPLATE_ID = 'hero-overlap-cyber-neon';
const CSS = buildScopedTemplateCss(TEMPLATE_ID, 'cyber-neon', 'l6');

const HeroOverlapCyberNeon: React.FC<PaymentFlowShellProps> = (props) => {
  const flow = usePayFlow(props);
  const { merchantName, txnId, isTestMode = false, status } = props;

  return (
    <TemplateRoot
      templateId={TEMPLATE_ID}
      fontUrl={TEMPLATE_FONT_URLS.cyberNeon}
      css={CSS}
      shellProps={props}
      flow={flow}
    >
      <div className="l6">
        <div className="hero">
          <div className="mrow">
            <TemplateAvatar shellProps={props} flow={flow} />
            <div className="who">
              <h1 className="h">{merchantName}</h1>
              {flow.resolvedHeading && <div className="tlabel">{flow.resolvedHeading}</div>}
              {!isTestMode && status !== 'error' && (
                <span className="vbadge">✔ VERIFIED MERCHANT</span>
              )}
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
          <div className="lbl">You are paying</div>
          <TemplateAmountDisplay flow={flow} />
        </div>

        <div className="card float">
          <div className="qrframe qf4">
            <TemplateQrGraphic shellProps={props} flow={flow} fgColor="#07060d" size={200} />
          </div>
          <TemplateActionRow shellProps={props} />
          <div className="txn">
            Txn ID · <code>{txnId}</code>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <TemplateNotices shellProps={props} flow={flow} />
          </div>
        </div>

        <div className="below">
          <div className="card p">
            <TemplateTimerRing flow={flow} />
          </div>

          {props.enableUtrEntry && (
            <div className="card p">
              <TemplateUtrSection shellProps={props} flow={flow} />
            </div>
          )}

          <TemplateTestSimulatorCard shellProps={props} />

          <TemplateUpiCta shellProps={props} />

          <TemplateMetaFooter shellProps={props} flow={flow} />
        </div>
      </div>
    </TemplateRoot>
  );
};

export default HeroOverlapCyberNeon;
