import { useMemo } from 'react';
import template from '../previewTemplate.html?raw';

/**
 * Full-screen checkout preview (opened from Customize -> Preview).
 * Lives inside the app bundle, so it works on any host without a separate static preview.html.
 */
export default function StaticPreviewFrame() {
  const html = useMemo(() => {
    const search = JSON.stringify(window.location.search).replace(/</g, '\\u003c');
    const origin = JSON.stringify(window.location.origin);
    return template
      .replace('new URLSearchParams(location.search)', `new URLSearchParams(${search})`)
      .split('location.origin').join(origin)
      .replace("window.close();setTimeout(function(){if(!document.hidden)location.href='/#customize'},250)", "try{top.close()}catch(e){};setTimeout(function(){top.location.href='/#customize'},250)");
  }, []);
  return <iframe title="Checkout preview" srcDoc={html} style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', border: 0, background: '#0b0b10' }} />;
}
