import { StrictMode, useState, useCallback, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import App from './App.tsx';
import { PayPage } from './pages/pay/PayPage';
import AuthCallback from './pages/AuthCallback';
import SupportChatPage from './pages/SupportChatPage';
import AuthScreen from './components/AuthScreen';
import './index.css';
import './glass-aurora.css';
import './lib/fontawesome';
import { AuthProvider } from './context/AuthContext';
import { Toaster } from 'react-hot-toast';
import SplashScreen from './components/SplashScreen';

const CheckoutPreviewPage = lazy(() => import('./pages/pay/CheckoutPreviewPage'));

function RootApp() {
  const skipSplash =
    typeof window !== 'undefined' &&
    (window.location.pathname.startsWith('/pay/') ||
      window.location.pathname.startsWith('/preview') ||
      window.location.pathname.startsWith('/auth/callback') ||
      window.location.pathname.startsWith('/support-chat'));

  if (typeof window !== 'undefined') {
    try {
      const refParam = new URLSearchParams(window.location.search).get('ref');
      if (refParam && refParam.trim()) {
        localStorage.setItem('hamropay_ref', refParam.trim());
      }
    } catch {
      // Ignore storage errors
    }
  }

  const [splashDone, setSplashDone] = useState<boolean>(skipSplash);
  const handleSplashComplete = useCallback(() => {
    setSplashDone(true);
  }, []);

  return (
    <BrowserRouter>
      <AuthProvider>
        <div
          aria-hidden={!splashDone}
          className={
            splashDone
              ? 'min-h-screen'
              : 'fixed inset-0 z-0 opacity-0 pointer-events-none overflow-hidden'
          }
        >
          <Routes>
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/login" element={<AuthScreen />} />
            <Route path="/register" element={<AuthScreen initialIsSignUp={true} />} />
            <Route path="/support-chat" element={<SupportChatPage />} />
            <Route
              path="/preview"
              element={
                <Suspense fallback={<div className="min-h-screen bg-[#090507]" />}>
                  <CheckoutPreviewPage />
                </Suspense>
              }
            />
            <Route
              path="/preview.html"
              element={
                <Suspense fallback={<div className="min-h-screen bg-[#090507]" />}>
                  <CheckoutPreviewPage />
                </Suspense>
              }
            />
            <Route
              path="/preview/*"
              element={
                <Suspense fallback={<div className="min-h-screen bg-[#090507]" />}>
                  <CheckoutPreviewPage />
                </Suspense>
              }
            />
            <Route path="/pay/:id" element={<PayPage />} />
            <Route path="*" element={<App />} />
          </Routes>
        </div>
        {!skipSplash && <SplashScreen onComplete={handleSplashComplete} />}
        <Toaster position="top-right" />
      </AuthProvider>
    </BrowserRouter>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RootApp />
  </StrictMode>,
);
