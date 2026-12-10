import { StrictMode, useState, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import App from './App.tsx';
import { PayPage } from './pages/pay/PayPage';
import AuthCallback from './pages/AuthCallback';
import AuthScreen from './components/AuthScreen';
import { CheckoutPreviewPage } from './pages/pay/CheckoutPreviewPage';
import './index.css';
import './lib/fontawesome';
import { AuthProvider } from './context/AuthContext';
import { Toaster } from 'react-hot-toast';
import SplashScreen from './components/SplashScreen';

function RootApp() {
  const skipSplash =
    typeof window !== 'undefined' &&
    (window.location.pathname.startsWith('/pay/') ||
      window.location.pathname === '/preview' ||
      window.location.pathname.startsWith('/preview/') ||
      window.location.pathname.startsWith('/auth/callback'));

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
            <Route path="/pay/:id" element={<PayPage />} />
            <Route path="/preview" element={<CheckoutPreviewPage />} />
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
