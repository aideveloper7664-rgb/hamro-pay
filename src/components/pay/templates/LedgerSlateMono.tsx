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
  TemplateUpiCta,
  TemplateUtrSection,
} from './TemplatePrimitives';
import { buildCustomTemplateCss, GiCheck, GiClose, MockupAmount } from './newTemplateBase';

const TEMPLATE_ID = 'ledger-slate-mono';
const FONT_URL =
  'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap';

const VARS =
  "--bg:#e5e7eb;--surface:#ffffff;--surface2:#f3f4f6;--text:#111827;--muted:#6b7280;--accent:#111827;--ink:#ffffff;--accent2:#6b7280;--line:#d1d5db;--radius:8px;--rsm:6px;--bw:1px;--shadow:0 14px 34px rgba(17,24,39,.12);--btn:#111827;--btnb:transparent;--font:'IBM Plex Sans';--fh:'IBM Plex Mono'";

const S = `.tpl-${TEMPLATE_ID}`;
const CSS = buildCustomTemplateCss(
  TEMPLATE_ID,
  VARS,
  `
${S} .lgr{width:100%;max-width:460px;margin:0 auto;padding:18px 14px 30px;display:flex;flex-direction:column;gap:14px}
${S} .lgh{display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:var(--bw) solid var(--line);padding-bottom:14px}
${S} .lgamt{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
${S} .lgamt .amt{font-size:42px}
${S} table.ledger{width:100%;border-collapse:collapse;font-size:13px;background:var(--surface);border:var(--bw) solid var(--line);border-radius:var(--radius);overflow:hidden;box-shadow:var(--shadow)}
${S} table.ledger td{padding:11px 14px;border-bottom:1px solid var(--line)}
${S} table.ledger tr:last-child td{border-bottom:0}
${S} table.ledger td:first-child{color:var(--muted);font-weight:600;font-size:11.5px;text-transform:uppercase;letter-spacing:.08em}
${S} table.ledger td:last-child{text-align:right;font-weight:600;word-break:break-all}
${S} .lgqr{padding:20px 16px;display:flex;flex-direction:column;align-items:center;gap:12px;--qrs:200px}
${S} .apps{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
${S} .apps span{font-size:11px;font-weight:600;padding:5px 10px;border-radius:99px;background:var(--surface2);border:1px solid var(--line)}
${S} .lgr > .btn{width:100%}
`,
);

const LedgerSlateMono: React.FC<PaymentFlowShellProps> = (props) => {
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
      <div className="lgr">
        <div className="lgh">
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

        <div className="lgamt">
          <span className="mut">TOTAL DUE</span>
          <MockupAmount flow={flow} />
        </div>

        <table className="ledger">
          <tbody>
            <tr>
              <td>Reference</td>
              <td>
                <code>{txnId}</code>
              </td>
            </tr>
            <tr>
              <td>Rail</td>
              <td>UPI Instant</td>
            </tr>
            <tr>
              <td>Expires</td>
              <td className={flow.isLowTime ? 'is-low' : ''} style={{ fontVariantNumeric: 'tabular-nums' }}>
                {flow.formattedTime}
              </td>
            </tr>
          </tbody>
        </table>

        <div className="card lgqr">
          <div className="qrframe qf1">
            <TemplateQrGraphic shellProps={props} flow={flow} fgColor="#111827" size={200} />
          </div>
          <TemplateActionRow shellProps={props} />
          <div className="apps">
            <span>GPay</span>
            <span>PhonePe</span>
            <span>Paytm</span>
            <span>BHIM</span>
          </div>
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
      </div>
    </TemplateRoot>
  );
};

export default LedgerSlateMono;
