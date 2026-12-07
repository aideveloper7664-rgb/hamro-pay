import React from 'react';
import type { PaymentFlowShellProps } from '../../PaymentFlowShell';
import { usePayFlow } from '../usePayFlow';
import { TEMPLATE_FONT_URLS } from './fontLoader';
import {
  TemplateActionRow,
  TemplateAmountDisplay,
  TemplateAvatar,
  TemplateMetaFooter,
  TemplateNotices,
  TemplateQrGraphic,
  TemplateRoot,
  TemplateTestSimulatorCard,
  TemplateUpiCta,
  TemplateUtrSection,
} from './TemplatePrimitives';

const TEMPLATE_ID = 'vault-obsidian-gold';

const VAULT_CSS = `
.tpl-${TEMPLATE_ID}{
  --bg:#07070b;--s1:#0f0f16;--s2:#171722;--line:#25253a;--text:#f6f2e8;--mut:#8f8c82;
  --gold:#e9c46a;--gold2:#b8891f;--ok:#4ade80;--err:#ef4444;
  --surface:#0f0f16;--surface2:#171722;--muted:#8f8c82;--accent:#e9c46a;--accent2:#b8891f;
  --ink:#1a1204;--radius:18px;--rsm:12px;--bw:1px;--btn:linear-gradient(135deg,#f3d98b,#e9c46a 50%,#b8891f);
  --btnb:transparent;--font:"Inter";--fh:"Sora";
  min-height:100vh;width:100%;background:var(--bg);color:var(--text);
  font-family:Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased;
  position:relative;overflow-x:hidden;line-height:1.35;
}
.tpl-${TEMPLATE_ID}.is-preview{min-height:100%}
.tpl-${TEMPLATE_ID}.is-blur .tpl-inner{filter:blur(5px)}
.tpl-${TEMPLATE_ID} *{box-sizing:border-box}
.tpl-${TEMPLATE_ID} [hidden]{display:none!important}
.tpl-${TEMPLATE_ID} .glow{
  position:fixed;inset:0;pointer-events:none;
  background:radial-gradient(520px 380px at 50% -40px,rgba(233,196,106,.22),transparent 70%),
             radial-gradient(420px 420px at 100% 100%,rgba(184,137,31,.12),transparent 70%);
}
.tpl-${TEMPLATE_ID}.is-preview .glow{position:absolute}
.tpl-${TEMPLATE_ID} .vault{position:relative;max-width:440px;margin:0 auto;padding:18px 18px 70px;display:flex;flex-direction:column;gap:20px}
.tpl-${TEMPLATE_ID} .top{display:flex;align-items:center;gap:12px}
.tpl-${TEMPLATE_ID} .brand{flex:1;display:flex;align-items:center;gap:12px;min-width:0}
.tpl-${TEMPLATE_ID} .avatar{
  width:46px;height:46px;border-radius:50%;flex:none;display:grid;place-items:center;
  font:800 19px Sora,sans-serif;color:#1a1204;
  background:linear-gradient(135deg,var(--gold),var(--gold2));
  box-shadow:0 0 0 3px var(--bg),0 0 0 4.5px rgba(233,196,106,.6);overflow:hidden;
}
.tpl-${TEMPLATE_ID} .avatar img{width:100%;height:100%;object-fit:cover}
.tpl-${TEMPLATE_ID} .mname{font:700 16px Sora,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tpl-${TEMPLATE_ID} .tlabel{font-size:12px;color:var(--mut);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tpl-${TEMPLATE_ID} .sub{display:flex;gap:8px;flex-wrap:wrap;margin-top:3px;font-size:11px;color:var(--mut)}
.tpl-${TEMPLATE_ID} .vb{color:var(--gold);font-weight:700;letter-spacing:.04em}
.tpl-${TEMPLATE_ID} .close{width:36px;height:36px;border-radius:50%;border:1px solid var(--line);background:var(--s1);color:var(--text);cursor:pointer;flex:none;display:grid;place-items:center;font-size:14px}
.tpl-${TEMPLATE_ID} .hero{text-align:center;padding-top:6px}
.tpl-${TEMPLATE_ID} .lbl{font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:var(--mut);font-weight:600}
.tpl-${TEMPLATE_ID} .amt{
  font:800 60px/1.05 Sora,sans-serif;letter-spacing:-.03em;margin:10px 0 14px;
  background:linear-gradient(180deg,#fff6d6,var(--gold) 55%,var(--gold2));
  -webkit-background-clip:text;background-clip:text;color:transparent;
}
.tpl-${TEMPLATE_ID} .amt .dec{font-size:.45em;font-weight:600;opacity:.8}
.tpl-${TEMPLATE_ID} .pill{display:inline-flex;align-items:center;gap:10px;background:var(--s1);border:1px solid var(--line);border-radius:99px;padding:8px 16px;font-size:13px;color:var(--mut)}
.tpl-${TEMPLATE_ID} .pill b{font:700 14px 'JetBrains Mono',monospace;color:var(--text);font-variant-numeric:tabular-nums}
.tpl-${TEMPLATE_ID} .pill.is-low b{color:var(--err)}
.tpl-${TEMPLATE_ID} .live{width:9px;height:9px;border-radius:50%;background:var(--ok);box-shadow:0 0 0 0 rgba(74,222,128,.6);animation:tpl-${TEMPLATE_ID}-pl 1.6s infinite}
.tpl-${TEMPLATE_ID} .scanner{display:flex;flex-direction:column;align-items:center;gap:16px}
.tpl-${TEMPLATE_ID} .frame{position:relative;padding:20px;background:var(--s1);border:1px solid var(--line);border-radius:28px;box-shadow:0 30px 70px rgba(0,0,0,.6),0 0 60px rgba(233,196,106,.08)}
.tpl-${TEMPLATE_ID} .qrbox{position:relative;background:#fff;border-radius:16px;padding:14px;width:244px;height:244px;overflow:hidden;display:grid;place-items:center}
.tpl-${TEMPLATE_ID} .qrbox .qr-slot{width:216px;height:216px;display:grid;place-items:center}
.tpl-${TEMPLATE_ID} .qrbox .qr-slot svg{width:100%!important;height:100%!important;display:block}
.tpl-${TEMPLATE_ID} .qr-img{display:block;width:100%;height:100%;object-fit:contain}
.tpl-${TEMPLATE_ID} .scan{position:absolute;left:0;right:0;height:46px;top:-46px;pointer-events:none;background:linear-gradient(180deg,transparent,rgba(233,196,106,.45),transparent);border-bottom:2px solid rgba(233,196,106,.9);animation:tpl-${TEMPLATE_ID}-sc 2.8s ease-in-out infinite}
.tpl-${TEMPLATE_ID} .cn{position:absolute;width:26px;height:26px;border:3px solid var(--gold);pointer-events:none}
.tpl-${TEMPLATE_ID} .cn.a{left:8px;top:8px;border-right:0;border-bottom:0;border-top-left-radius:16px}
.tpl-${TEMPLATE_ID} .cn.b{right:8px;top:8px;border-left:0;border-bottom:0;border-top-right-radius:16px}
.tpl-${TEMPLATE_ID} .cn.c{left:8px;bottom:8px;border-right:0;border-top:0;border-bottom-left-radius:16px}
.tpl-${TEMPLATE_ID} .cn.d{right:8px;bottom:8px;border-left:0;border-top:0;border-bottom-right-radius:16px}
.tpl-${TEMPLATE_ID} .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;font:600 14px Inter,sans-serif;padding:13px 18px;border-radius:14px;border:1px solid var(--line);background:var(--s1);color:var(--text);text-decoration:none;transition:.15s;white-space:nowrap}
.tpl-${TEMPLATE_ID} .btn:hover{border-color:var(--gold)}
.tpl-${TEMPLATE_ID} .btn.gold,.tpl-${TEMPLATE_ID} .utr .btn{border:0;color:#1a1204;font-weight:700;background:linear-gradient(135deg,#f3d98b,var(--gold) 50%,var(--gold2));box-shadow:0 10px 26px rgba(233,196,106,.25)}
.tpl-${TEMPLATE_ID} .btn.gold:hover,.tpl-${TEMPLATE_ID} .utr .btn:hover{filter:brightness(1.06)}
.tpl-${TEMPLATE_ID} .btn:disabled{opacity:.6;cursor:wait}
.tpl-${TEMPLATE_ID} .acts{display:flex;gap:10px;width:100%}
.tpl-${TEMPLATE_ID} .acts .btn{flex:1}
.tpl-${TEMPLATE_ID} .bar{height:6px;border-radius:9px;background:var(--s2);overflow:hidden}
.tpl-${TEMPLATE_ID} .bar i{display:block;height:100%;width:100%;background:linear-gradient(90deg,var(--gold2),var(--gold));border-radius:9px;transition:width 1s linear}
.tpl-${TEMPLATE_ID} .steps{list-style:none;position:relative;display:flex;flex-direction:column;gap:18px;padding:4px 4px 4px 2px;margin:0}
.tpl-${TEMPLATE_ID} .steps::before{content:"";position:absolute;left:15px;top:14px;bottom:14px;width:2px;background:linear-gradient(var(--gold),var(--line) 40%)}
.tpl-${TEMPLATE_ID} .steps li{position:relative;display:flex;gap:16px;align-items:flex-start}
.tpl-${TEMPLATE_ID} .steps .n{position:relative;z-index:1;width:30px;height:30px;border-radius:50%;flex:none;display:grid;place-items:center;font:700 13px Sora,sans-serif;background:var(--s2);border:1px solid var(--line);color:var(--mut)}
.tpl-${TEMPLATE_ID} .steps li.on .n{background:linear-gradient(135deg,var(--gold),var(--gold2));color:#1a1204;border:0;box-shadow:0 0 0 5px rgba(233,196,106,.15)}
.tpl-${TEMPLATE_ID} .steps b{display:block;font-size:14px}
.tpl-${TEMPLATE_ID} .steps span{font-size:12.5px;color:var(--mut)}
.tpl-${TEMPLATE_ID} .apps{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.tpl-${TEMPLATE_ID} .apps span{font-size:12px;font-weight:600;padding:7px 14px;border-radius:99px;background:var(--s1);border:1px solid var(--line);color:var(--mut)}
.tpl-${TEMPLATE_ID} details,.tpl-${TEMPLATE_ID} .card{background:var(--s1);border:1px solid var(--line);border-radius:18px;padding:16px 18px}
.tpl-${TEMPLATE_ID} summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;font:600 14px Inter,sans-serif}
.tpl-${TEMPLATE_ID} summary::-webkit-details-marker{display:none}
.tpl-${TEMPLATE_ID} summary::after{content:"＋";color:var(--gold)}
.tpl-${TEMPLATE_ID} details[open] summary::after{content:"－"}
.tpl-${TEMPLATE_ID} .utr{margin-top:16px}
.tpl-${TEMPLATE_ID} .utrlabel{font-size:11.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--gold);margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.tpl-${TEMPLATE_ID} .utrrow{display:flex;gap:10px}
.tpl-${TEMPLATE_ID} .input{flex:1;min-width:0;background:var(--bg);border:1px solid var(--line);border-radius:12px;padding:13px 14px;color:var(--text);font:500 14px 'JetBrains Mono',monospace;letter-spacing:.08em;outline:none}
.tpl-${TEMPLATE_ID} .input:focus{border-color:var(--gold)}
.tpl-${TEMPLATE_ID} .input.is-err{border-color:var(--err);animation:tpl-${TEMPLATE_ID}-shk .4s}
.tpl-${TEMPLATE_ID} .input::placeholder{color:#5c5a52;letter-spacing:0;font-family:Inter,sans-serif}
.tpl-${TEMPLATE_ID} .msg{font-size:12.5px;min-height:16px;margin-top:9px}
.tpl-${TEMPLATE_ID} .msg.err{color:var(--err)}
.tpl-${TEMPLATE_ID} .msg.ok{color:var(--ok)}
.tpl-${TEMPLATE_ID} .hint{font-size:12px;color:var(--mut);margin-top:6px}
.tpl-${TEMPLATE_ID} .foot,.tpl-${TEMPLATE_ID} .meta-foot{text-align:center;font-size:11.5px;color:var(--mut);line-height:1.7}
.tpl-${TEMPLATE_ID} .foot code{font-family:'JetBrains Mono',monospace;color:var(--text);opacity:.8;letter-spacing:.04em;word-break:break-all}
.tpl-${TEMPLATE_ID} .meta-foot button{background:none;border:0;padding:0;color:var(--gold);font:600 11.5px Inter,sans-serif;cursor:pointer;text-decoration:underline}
.tpl-${TEMPLATE_ID} .uniq-pill{margin-top:8px;padding:7px 12px;border-radius:10px;background:rgba(233,196,106,.1);border:1px solid rgba(233,196,106,.3);font-size:11.5px;font-weight:600;color:var(--text);display:inline-block}
.tpl-${TEMPLATE_ID} .pleft-pill{margin-top:6px;padding:3px 10px;border-radius:99px;background:var(--s2);border:1px solid var(--line);font-size:10.5px;font-weight:700;color:var(--mut);display:inline-block}
.tpl-${TEMPLATE_ID} .test-pill{margin-top:8px;padding:5px 11px;border-radius:8px;background:rgba(245,158,11,.15);border:1px solid rgba(245,158,11,.35);color:#f59e0b;font-size:11px;font-weight:700;display:inline-flex;align-items:center;gap:6px}
.tpl-${TEMPLATE_ID} .note-txt{font-size:12px;color:var(--mut);margin-top:6px;line-height:1.45}
.tpl-${TEMPLATE_ID} .fill-test-btn{font:700 11px Inter,sans-serif;padding:4px 9px;border-radius:6px;background:var(--s2);border:1px solid var(--line);color:var(--text);cursor:pointer}
.tpl-${TEMPLATE_ID} .sim-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}
.tpl-${TEMPLATE_ID} .sim-btn{padding:10px 8px;border-radius:10px;border:1px solid var(--line);font:700 12px Inter,sans-serif;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px}
.tpl-${TEMPLATE_ID} .sim-btn:disabled{opacity:.55;cursor:not-allowed}
.tpl-${TEMPLATE_ID} .sim-ok{background:#059669;color:#fff;border-color:#059669}
.tpl-${TEMPLATE_ID} .sim-fail{background:#e11d48;color:#fff;border-color:#e11d48}
.tpl-${TEMPLATE_ID} .sim-cancel{background:var(--s2);color:var(--text)}
@keyframes tpl-${TEMPLATE_ID}-pl{70%{box-shadow:0 0 0 9px rgba(74,222,128,0)}100%{box-shadow:0 0 0 0 rgba(74,222,128,0)}}
@keyframes tpl-${TEMPLATE_ID}-sc{0%{top:-46px;opacity:0}12%{opacity:1}88%{opacity:1}100%{top:100%;opacity:0}}
@keyframes tpl-${TEMPLATE_ID}-shk{20%,60%{transform:translateX(-5px)}40%,80%{transform:translateX(5px)}}
@media(prefers-reduced-motion:reduce){.tpl-${TEMPLATE_ID} .scan,.tpl-${TEMPLATE_ID} .live{animation:none!important}}
`;

const VaultObsidianGold: React.FC<PaymentFlowShellProps> = (props) => {
  const flow = usePayFlow(props);
  const { merchantName, txnId, isTestMode = false, status, enableUtrEntry = false } = props;

  return (
    <TemplateRoot
      templateId={TEMPLATE_ID}
      fontUrl={TEMPLATE_FONT_URLS.obsidianGold}
      css={VAULT_CSS}
      shellProps={props}
      flow={flow}
    >
      <div className="glow" />
      <main className="vault">
        <header className="top">
          <div className="brand">
            <TemplateAvatar shellProps={props} flow={flow} />
            <div style={{ minWidth: 0 }}>
              <div className="mname">{merchantName}</div>
              {flow.resolvedHeading && <div className="tlabel">{flow.resolvedHeading}</div>}
              <div className="sub">
                {!isTestMode && status !== 'error' && (
                  <span className="vb">✔ VERIFIED MERCHANT</span>
                )}
                <span>🔒 Secure UPI checkout</span>
              </div>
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
        </header>

        <section className="hero">
          <div className="lbl">Amount to pay</div>
          <TemplateAmountDisplay flow={flow} className="amt" />
          <div className={`pill ${flow.isLowTime ? 'is-low' : ''}`}>
            <i className="live" />
            Waiting for payment · <b>{flow.formattedTime}</b>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <TemplateNotices shellProps={props} flow={flow} />
          </div>
        </section>

        <section className="scanner">
          <div className="frame">
            <div className="qrbox">
              <TemplateQrGraphic shellProps={props} flow={flow} fgColor="#0b0b10" size={216} />
              <div className="scan" />
            </div>
            <i className="cn a" />
            <i className="cn b" />
            <i className="cn c" />
            <i className="cn d" />
          </div>

          <TemplateActionRow shellProps={props} />

          <div style={{ width: '100%' }}>
            <TemplateUpiCta shellProps={props} />
            <style>{`.tpl-${TEMPLATE_ID} .scanner .btn:not(.ghost){width:100%;border:0;color:#1a1204;font-weight:700;background:linear-gradient(135deg,#f3d98b,#e9c46a 50%,#b8891f);box-shadow:0 10px 26px rgba(233,196,106,.25)}`}</style>
          </div>
        </section>

        <div className="bar">
          <i style={{ width: `${flow.progressFraction * 100}%` }} />
        </div>

        <ol className="steps">
          <li className="on">
            <div className="n">1</div>
            <div>
              <b>Scan the QR</b>
              <span>Use any UPI app to scan and pay securely</span>
            </div>
          </li>
          <li>
            <div className="n">2</div>
            <div>
              <b>Pay exact {flow.displayAmountClean}</b>
              <span>Don’t change the amount or the note</span>
            </div>
          </li>
          <li>
            <div className="n">3</div>
            <div>
              <b>Confirmed automatically</b>
              <span>Keep this page open until it says Successful</span>
            </div>
          </li>
        </ol>

        <div className="apps">
          <span>Any UPI App</span>
          <span>QR Scan</span>
          <span>Bank UPI</span>
          <span>Instant</span>
        </div>

        {enableUtrEntry && (
          <details open={isTestMode || Boolean(props.verifyError)}>
            <summary>Already paid? Verify with UTR</summary>
            <TemplateUtrSection shellProps={props} flow={flow} />
          </details>
        )}

        <TemplateTestSimulatorCard shellProps={props} />

        <div className="foot">
          Txn · <code>{txnId}</code>
        </div>

        <TemplateMetaFooter shellProps={props} flow={flow} />
      </main>
    </TemplateRoot>
  );
};

export default VaultObsidianGold;
