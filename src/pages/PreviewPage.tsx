import { useMemo, useState } from 'react';
import { ArrowLeft, Smartphone, Monitor } from 'lucide-react';
import PaymentFlowShell from '../components/PaymentFlowShell';
import type { BrandingObject } from '../services/customize.service';
import StaticPreviewFrame from './StaticPreviewFrame';

type Kind = 'link' | 'order';
type Status = 'active' | 'paid' | 'failed' | 'expired' | 'cancelled';
const SAMPLE_UPI_URL = 'upi://pay?pa=sample@upi&pn=Sample%20Shop&am=499.00';
const noop = () => {};
const noopAsync = async () => {};

interface Payload { branding: BrandingObject; name: string; logo: string | null }

function readPayload(): Payload | null {
  try {
    const raw = localStorage.getItem('hp_preview_branding');
    if (!raw) return null;
    const p = JSON.parse(raw);
    return p && p.branding ? (p as Payload) : null;
  } catch { return null; }
}

/** Full-screen preview of the exact template + theme chosen in Customize: "Payment Link" and "Order (API)" pages. */
export default function PreviewPage() {
  const payload = useMemo(readPayload, []);
  const [kind, setKind] = useState<Kind>('link');
  const [device, setDevice] = useState<'phone' | 'desktop'>(
    new URLSearchParams(window.location.search).get('device') === 'desktop' ? 'desktop' : 'phone'
  );
  const [status, setStatus] = useState<Status>('active');

  if (!payload) return <StaticPreviewFrame />;
  const { branding, name, logo } = payload;
  const desktop = device === 'desktop';
  const seg = (on: boolean) => `px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${on ? 'bg-white/15 text-white' : 'text-white/55 hover:text-white'}`;

  const testActions = kind === 'order' && status === 'active'
    ? { loading: null, onAction: (a: 'success' | 'failed' | 'timeout' | 'cancelled') => setStatus(a === 'success' ? 'paid' : a === 'failed' ? 'failed' : a === 'timeout' ? 'expired' : 'cancelled') }
    : undefined;

  return (
    <div className="min-h-screen bg-[#0a0508] text-white">
      <div className="sticky top-0 z-30 flex flex-wrap items-center gap-2 px-3 py-2.5 bg-black/70 backdrop-blur border-b border-white/10">
        <button type="button" onClick={() => { try { window.close(); } catch { /* ignore */ } setTimeout(() => { window.location.href = '/'; }, 250); }}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-white/70 hover:text-white cursor-pointer"><ArrowLeft size={14} />Customize</button>
        <div className="inline-flex p-0.5 rounded-xl bg-white/5 border border-white/10 ml-1">
          <button type="button" className={seg(kind === 'link')} onClick={() => { setKind('link'); setStatus('active'); }}>Payment Link</button>
          <button type="button" className={seg(kind === 'order')} onClick={() => { setKind('order'); setStatus('active'); }}>Order (API)</button>
        </div>
        <div className="inline-flex p-0.5 rounded-xl bg-white/5 border border-white/10">
          <button type="button" className={seg(!desktop)} onClick={() => setDevice('phone')}><Smartphone size={13} className="inline -mt-0.5 mr-1" />Phone</button>
          <button type="button" className={seg(desktop)} onClick={() => setDevice('desktop')}><Monitor size={13} className="inline -mt-0.5 mr-1" />Desktop</button>
        </div>
        <div className="inline-flex p-0.5 rounded-xl bg-white/5 border border-white/10">
          {(['active', 'paid', 'failed', 'expired'] as Status[]).map((s) => (
            <button key={s} type="button" className={seg(status === s)} onClick={() => setStatus(s)}>{s[0].toUpperCase() + s.slice(1)}</button>
          ))}
        </div>
        <span className="text-[11px] text-white/45 ml-auto truncate">{branding.template_name || 'Template'}</span>
      </div>

      <div className="flex justify-center py-5 px-2">
        <div className={desktop ? 'w-full max-w-[900px] rounded-2xl border border-white/15 overflow-hidden bg-[#150d11]' : 'w-full max-w-[400px] rounded-[26px] border border-white/15 overflow-hidden bg-[#150d11]'}>
          <PaymentFlowShell
            key={`${kind}-${status}-${device}`}
            merchantName={name}
            logoUrl={logo}
            title={kind === 'order' ? (branding.title || 'API Order Checkout') : (branding.title || undefined)}
            txnId={kind === 'order' ? 'HPO-7QX2M9KD' : 'HP-8F2K91QX'}
            amountFormatted="499.00"
            hasUniqueAmount={kind === 'order'}
            defaultExpirySeconds={kind === 'order' ? 600 : 480}
            footerText={branding.footer}
            theme={branding}
            isTestMode={kind === 'order'}
            upiPayUrl={SAMPLE_UPI_URL}
            enableUtrEntry={kind === 'link'}
            isLoading={false}
            status={status}
            resultInfo={{ txnId: 'HP-8F2K91QX', orderId: kind === 'order' ? 'HPO-7QX2M9KD' : null, utr: status === 'paid' ? '412345678901' : null, reason: status === 'failed' ? 'Payment failed' : status === 'expired' ? 'Order expired' : null }}
            testActions={testActions}
            isPreview
            isPreviewDesktop={desktop}
            onExpire={noop}
            onCancelConfirm={noopAsync}
            onDone={noop}
          />
        </div>
      </div>
    </div>
  );
}
