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
  TemplateTimerBar,
  TemplateUtrSection,
} from './TemplatePrimitives';

const TEMPLATE_ID = 'bottom-sheet-editorial-ink';
const CSS = buildScopedTemplateCss(TEMPLATE_ID, 'editorial-ink', 'l3');

const BottomSheetEditorialInk: React.FC<PaymentFlowShellProps> = (props) => {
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
      <div className="l3">
        <div className="sh">
          <div className="grab" />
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

          <div className="mid">
            <div className="qrframe qf4">
              <TemplateQrGraphic shellProps={props} flow={flow} fgColor="#111111" size={150} />
            </div>
            <div className="info">
              <TemplateAmountDisplay flow={flow} />
              <div className="txn">
                Txn ID · <code>{txnId}</code>
              </div>
              <TemplateTimerBar flow={flow} label="Expires in" />
            </div>
          </div>

          <TemplateActionRow shellProps={props} includeUpiLink />

          <div style={{ marginBottom: 14 }}>
            <TemplateNotices shellProps={props} flow={flow} />
          </div>

          <TemplateUtrSection shellProps={props} flow={flow} />

          <div style={{ marginTop: 14 }}>
            <TemplateTestSimulatorCard shellProps={props} />
          </div>

          <div style={{ marginTop: 14 }}>
            <TemplateMetaFooter shellProps={props} flow={flow} />
          </div>
        </div>
      </div>
    </TemplateRoot>
  );
};

export default BottomSheetEditorialInk;
