import React from 'react';
import type { PaymentFlowShellProps } from '../../PaymentFlowShell';
import { usePayFlow } from '../usePayFlow';
import {
  TemplateActionRow,
  TemplateAvatar,
  TemplateMetaFooter,
  TemplateNotices,
  TemplateQrGraphic,
  TemplateRoot,
  TemplateTimerRing,
  TemplateUpiCta,
  TemplateUtrSection,
} from './TemplatePrimitives';
import { buildCustomTemplateCss, GiCheck, GiClose, MockupAmount } from './newTemplateBase';

const TEMPLATE_ID = 'split-panel-ocean-navy';
const FONT_URL =
  'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap';

const VARS =
  "--bg:#071a2e;--surface:#0d2742;--surface2:#12345a;--text:#e8f3ff;--muted:#7ea3c7;--accent:#38bdf8;--ink:#04243d;--accent2:#34d399;--line:#1c4570;--radius:20px;--rsm:12px;--bw:1px;--shadow:0 24px 60px rgba(0,0,0,.5);--btn:linear-gradient(135deg,#0ea5e9,#38bdf8);--btnb:transparent;--font:'DM Sans';--fh:'DM Sans'";

const S = `.tpl-${TEMPLATE_ID}`;
const CSS = buildCustomTemplateCss(
  TEMPLATE_ID,
  VARS,
  `
${S} .sp{max-width:430px;margin:0 auto;display:flex;flex-direction:column;min-height:100vh}
${S}.is-preview .sp{min-height:100%}
${S} .spl{background:linear-gradient(155deg,var(--surface),color-mix(in srgb,var(--accent) 22%,var(--surface)));padding:22px 20px;border-bottom:var(--bw) solid var(--line);display:flex;flex-direction:column;gap:16px}
${S} .sph{display:flex;align-items:center;justify-content:space-between;gap:10px}
${S} .spamt .amt{font-size:52px;margin:6px 0 4px}
${S} .spr{padding:18px 16px 26px;display:flex;flex-direction:column;gap:14px;flex:1}
${S} .qc{padding:22px 16px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;--qrs:212px}
${S} .spr > .btn{width:100%}
@media(min-width:820px){
  ${S}:not(.is-preview-mobile) .sp{max-width:920px;flex-direction:row}
  ${S}:not(.is-preview-mobile) .spl{width:42%;border-bottom:0;border-right:var(--bw) solid var(--line);padding:34px 28px;justify-content:space-between}
  ${S}:not(.is-preview-mobile) .spamt .amt{font-size:72px}
  ${S}:not(.is-preview-mobile) .spr{flex:1;padding:34px 28px;justify-content:center}
}
${S}.is-preview-desktop .sp{max-width:920px;flex-direction:row}
${S}.is-preview-desktop .spl{width:42%;border-bottom:0;border-right:var(--bw) solid var(--line);padding:34px 28px;justify-content:space-between}
${S}.is-preview-desktop .spamt .amt{font-size:72px}
${S}.is-preview-desktop .spr{flex:1;padding:34px 28px;justify-content:center}
`,
);

const SplitPanelOceanNavy: React.FC<PaymentFlowShellProps> = (props) => {
  const flow = usePayFlow(props);
  const { merchantName, txnId, isTestMode = false, status } = props;

  return (
    <TemplateRoot
      templateId={TEMPLATE_ID}
      fontUrl={FONT_URL}
      css={CSS}
      shellProps={props}
      flow={flow}
    >
      <div className="sp">
        <aside className="spl">
          <div className="sph">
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

          <div className="spamt">
            <div className="mut">YOU ARE PAYING</div>
            <MockupAmount flow={flow} />
            <div className="txn">
              TXN <code>{txnId}</code>
            </div>
          </div>

          <TemplateTimerRing flow={flow} subText="Scan & complete UPI payment" />
        </aside>

        <main className="spr">
          <div className="card qc">
            <div className="mut">SCAN WITH ANY UPI APP</div>
            <div className="qrframe qf2">
              <TemplateQrGraphic shellProps={props} flow={flow} fgColor="#0b0b13" size={212} />
            </div>
            <TemplateActionRow shellProps={props} />
            <div className="nt-box">
              <TemplateNotices shellProps={props} flow={flow} />
            </div>
          </div>

          {props.enableUtrEntry && (
            <div className="card p">
              <TemplateUtrSection shellProps={props} flow={flow} />
            </div>
          )}

          <TemplateUpiCta shellProps={props} />
          <TemplateMetaFooter shellProps={props} flow={flow} />
        </main>
      </div>
    </TemplateRoot>
  );
};

export default SplitPanelOceanNavy;
