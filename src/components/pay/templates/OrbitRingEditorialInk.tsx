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
  TemplateUtrSection,
} from './TemplatePrimitives';

const TEMPLATE_ID = 'orbit-ring-editorial-ink';
const CSS = buildScopedTemplateCss(TEMPLATE_ID, 'editorial-ink', 'l9');
const ORBIT_RADIUS = 154;
const ORBIT_CIRCUMFERENCE = 2 * Math.PI * ORBIT_RADIUS;

const OrbitRingEditorialInk: React.FC<PaymentFlowShellProps> = (props) => {
  const flow = usePayFlow(props);
  const { merchantName, txnId, isTestMode = false, status } = props;
  const strokeOffset = ORBIT_CIRCUMFERENCE * (1 - flow.progressFraction);

  return (
    <TemplateRoot
      templateId={TEMPLATE_ID}
      fontUrl={TEMPLATE_FONT_URLS.editorialInk}
      css={CSS}
      shellProps={props}
      flow={flow}
    >
      <div className="l9">
        <div className="head">
          <div className="mrow">
            <TemplateAvatar shellProps={props} flow={flow} />
            <div className="who">
              <h1 className="h">{merchantName}</h1>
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

        <div className="orb">
          <svg viewBox="0 0 320 320">
            <circle className="rb" cx="160" cy="160" r={ORBIT_RADIUS} />
            <circle
              className="rf"
              cx="160"
              cy="160"
              r={ORBIT_RADIUS}
              strokeDasharray={ORBIT_CIRCUMFERENCE}
              strokeDashoffset={strokeOffset}
              style={flow.isLowTime ? { stroke: '#ef4444' } : undefined}
            />
          </svg>
          <div className="qrframe qf0">
            <TemplateQrGraphic shellProps={props} flow={flow} fgColor="#111111" size={168} />
          </div>
          <div className={`tl ${flow.isLowTime ? 'is-low' : ''}`}>{flow.formattedTime}</div>
        </div>

        <TemplateAmountDisplay flow={flow} />

        <div className="txn">
          Txn ID · <code>{txnId}</code>
        </div>

        <TemplateNotices shellProps={props} flow={flow} />

        <TemplateActionRow shellProps={props} includeUpiLink />

        {props.enableUtrEntry && (
          <details className="card" open={isTestMode || Boolean(props.verifyError)}>
            <summary>Already paid? Enter UTR</summary>
            <TemplateUtrSection shellProps={props} flow={flow} />
          </details>
        )}

        <div style={{ width: '100%', textAlign: 'left' }}>
          <TemplateTestSimulatorCard shellProps={props} />
        </div>

        <TemplateMetaFooter shellProps={props} flow={flow} />
      </div>
    </TemplateRoot>
  );
};

export default OrbitRingEditorialInk;
