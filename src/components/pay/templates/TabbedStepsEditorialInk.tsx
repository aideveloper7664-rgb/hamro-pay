import React, { useState } from 'react';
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
  TemplateTimerDigits,
  TemplateUpiCta,
  TemplateUtrSection,
} from './TemplatePrimitives';

const TEMPLATE_ID = 'tabbed-steps-editorial-ink';
const CSS = buildScopedTemplateCss(TEMPLATE_ID, 'editorial-ink', 'l5');

const TabbedStepsEditorialInk: React.FC<PaymentFlowShellProps> = (props) => {
  const flow = usePayFlow(props);
  const { merchantName, txnId, isTestMode = false, status, enableUtrEntry = false } = props;
  const [tab, setTab] = useState<'scan' | 'utr'>('scan');

  return (
    <TemplateRoot
      templateId={TEMPLATE_ID}
      fontUrl={TEMPLATE_FONT_URLS.editorialInk}
      css={CSS}
      shellProps={props}
      flow={flow}
    >
      <div className="l5">
        <div className="top">
          <div className="mrow">
            <TemplateAvatar shellProps={props} flow={flow} />
            <div className="who">
              <div className="mut">Secure checkout</div>
              {flow.resolvedHeading && <div className="tlabel">{flow.resolvedHeading}</div>}
              {!isTestMode && status !== 'error' && (
                <span className="vbadge">✔ VERIFIED MERCHANT</span>
              )}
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

        <div className="card sum">
          <div>
            <div className="mut">Paying</div>
            <div className="sname h">{merchantName}</div>
          </div>
          <TemplateAmountDisplay flow={flow} />
        </div>

        <div className="tabs">
          <button
            type="button"
            className={tab === 'scan' ? 'on' : ''}
            onClick={() => setTab('scan')}
          >
            Scan QR
          </button>
          <button
            type="button"
            className={tab === 'utr' ? 'on' : ''}
            onClick={() => setTab('utr')}
          >
            Enter UTR
          </button>
        </div>

        <div className={`card pane ${tab === 'scan' ? 'on' : ''}`}>
          <div className="qrframe qf1">
            <TemplateQrGraphic shellProps={props} flow={flow} fgColor="#111111" size={200} />
          </div>
          <TemplateActionRow shellProps={props} />
          <TemplateTimerDigits flow={flow} label="Session expires in" />
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <TemplateNotices shellProps={props} flow={flow} />
          </div>
        </div>

        <div className={`card pane ${tab === 'utr' ? 'on' : ''}`}>
          <ol>
            <li>
              Pay <b>{flow.displayAmountClean}</b> in your UPI app
            </li>
            <li>Open your bank app → transaction history</li>
            <li>Copy the 12-digit UTR and paste below</li>
          </ol>
          {enableUtrEntry ? (
            <TemplateUtrSection shellProps={props} flow={flow} />
          ) : (
            <div className="note-txt" style={{ alignSelf: 'stretch' }}>
              Payment confirmation is detected automatically once completed.
            </div>
          )}
          <TemplateTimerDigits flow={flow} label="Session expires in" />
        </div>

        <TemplateTestSimulatorCard shellProps={props} />

        <TemplateUpiCta shellProps={props} />

        <div className="txn" style={{ textAlign: 'center' }}>
          Txn ID · <code>{txnId}</code>
        </div>

        <TemplateMetaFooter shellProps={props} flow={flow} />
      </div>
    </TemplateRoot>
  );
};

export default TabbedStepsEditorialInk;
