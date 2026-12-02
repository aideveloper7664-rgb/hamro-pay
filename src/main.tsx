import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import App from './App.tsx';
import { PayPage } from './pages/pay/PayPage';
import AuthCallback from './pages/AuthCallback';
import AuthScreen from './components/AuthScreen';
import './index.css';
import './lib/fontawesome';
import { AuthProvider } from './context/AuthContext';
import { Toaster } from 'react-hot-toast';
import SplashScreen from './components/SplashScreen';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <SplashScreen />
        <Routes>
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/login" element={<AuthScreen />} />
          <Route path="/pay/:id" element={<PayPage />} />
          <Route path="*" element={<App />} />
        </Routes>
        <Toaster position="top-right" />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
