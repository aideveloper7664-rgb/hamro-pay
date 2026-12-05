import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Loader2,
  Zap,
  AlertCircle,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  CheckCircle2,
  ArrowRight,
  Gift,
} from 'lucide-react';
import { supabase } from '../config/supabase';
import CurvedLoop from './CurvedLoop';
import OtpStep, { OtpResendResult } from './OtpStep';
import {
  startRegister,
  verifyRegister,
  startLogin,
  verifyLogin,
  startForgotPassword,
  verifyForgotPassword,
  resendAuthOtp,
  AuthVerifyData,
} from '../services/auth.service';
import { removeStaleCacheKeys } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface AuthScreenProps {
  onLoginSuccess?: (token: string, user: any) => void;
  showToast?: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onBackToLanding?: () => void;
  initialIsSignUp?: boolean;
}

type AuthScreenView = 'login' | 'signup' | 'forgot';
type SubStep = 'form' | 'otp';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FORM_TRANSITION = {
  duration: 0.2,
  ease: [0.22, 1, 0.36, 1] as const,
};

export default function AuthScreen({
  onLoginSuccess,
  showToast,
  onBackToLanding,
  initialIsSignUp = false,
}: AuthScreenProps) {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();

  const [view, setView] = useState<AuthScreenView>(initialIsSignUp ? 'signup' : 'login');
  const [subStep, setSubStep] = useState<SubStep>('form');
  const [slideDir, setSlideDir] = useState<1 | -1>(1);

  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isSubmittingForm, setIsSubmittingForm] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const [otpExpiresIn, setOtpExpiresIn] = useState(600);
  const [otpResendAfter, setOtpResendAfter] = useState(60);

  // Sign up state (in memory only)
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupConfirmPassword, setSignupConfirmPassword] = useState('');
  const [showSignupPwd, setShowSignupPwd] = useState(false);
  const [showSignupConfirmPwd, setShowSignupConfirmPwd] = useState(false);

  // Login state (in memory only)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPwd, setShowLoginPwd] = useState(false);

  // Forgot password state (in memory only)
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotInfoMsg, setForgotInfoMsg] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [showResetPwd, setShowResetPwd] = useState(false);
  const [showResetConfirmPwd, setShowResetConfirmPwd] = useState(false);

  const formLockRef = useRef(false);
  const resetPwdRef = useRef(resetPassword);
  const resetConfirmPwdRef = useRef(resetConfirmPassword);
  resetPwdRef.current = resetPassword;
  resetConfirmPwdRef.current = resetConfirmPassword;

  const [referralCode, setReferralCode] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    try {
      const fromUrl = new URLSearchParams(window.location.search).get('ref')?.trim();
      if (fromUrl) {
        localStorage.setItem('hamropay_ref', fromUrl);
        return fromUrl;
      }
      return (localStorage.getItem('hamropay_ref') || '').trim();
    } catch {
      return '';
    }
  });

  const isBusy = isGoogleLoading || isSubmittingForm;

  useEffect(() => {
    if (subStep === 'form' && view !== 'forgot') {
      setView(initialIsSignUp ? 'signup' : 'login');
    }
  }, [initialIsSignUp]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const fromUrl = new URLSearchParams(window.location.search).get('ref')?.trim();
      if (fromUrl) {
        localStorage.setItem('hamropay_ref', fromUrl);
        setReferralCode(fromUrl);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const notify = useCallback(
    (msg: string, type: 'success' | 'error' | 'info' = 'info') => {
      if (showToast) {
        showToast(msg, type);
      } else if (type === 'error') {
        toast.error(msg);
      } else {
        toast.success(msg);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      const err = searchParams.get('error');
      if (err) {
        if (err === 'auth_failed') {
          setErrorMsg('Authentication failed. Please try again.');
          notify('Authentication failed', 'error');
        } else if (err === 'no_session') {
          setErrorMsg('Session expired or not found. Please log in again.');
          notify('Session expired', 'error');
        } else {
          setErrorMsg('An error occurred during sign in.');
        }
      }
    }
  }, [notify]);

  const clearFeedback = () => {
    setErrorMsg(null);
    setErrorCode(null);
    setSuccessBanner(null);
  };

  const clearSensitivePasswords = () => {
    setSignupPassword('');
    setSignupConfirmPassword('');
    setLoginPassword('');
    setResetPassword('');
    setResetConfirmPassword('');
    setShowSignupPwd(false);
    setShowSignupConfirmPwd(false);
    setShowLoginPwd(false);
    setShowResetPwd(false);
    setShowResetConfirmPwd(false);
  };

  const switchView = (
    nextView: AuthScreenView,
    options?: { prefillEmail?: string; keepBanner?: boolean }
  ) => {
    if (isBusy) return;
    if (nextView === view && subStep === 'form') return;

    const currentEmail =
      options?.prefillEmail ??
      (view === 'login' ? loginEmail : view === 'signup' ? signupEmail : forgotEmail);

    setSlideDir(nextView === 'signup' || nextView === 'forgot' ? 1 : -1);
    setErrorMsg(null);
    setErrorCode(null);
    if (!options?.keepBanner) {
      setSuccessBanner(null);
    }
    setSubStep('form');
    clearSensitivePasswords();

    if (currentEmail && currentEmail.trim()) {
      const normalized = currentEmail.trim().toLowerCase();
      if (nextView === 'login' && !loginEmail) setLoginEmail(normalized);
      if (nextView === 'forgot') setForgotEmail(normalized);
      if (nextView === 'signup' && !signupEmail) setSignupEmail(normalized);
    }
    setView(nextView);
  };

  const completeAuthSession = useCallback(
    (data: AuthVerifyData) => {
      if (!data?.token || !data?.merchant) {
        throw new Error('Invalid login response from server.');
      }

      clearSensitivePasswords();
      removeStaleCacheKeys();
      localStorage.setItem('hamropay_token', data.token);
      localStorage.setItem('hamropay_merchant', JSON.stringify(data.merchant));
      localStorage.setItem('hamro_is_logged_in', 'true');
      if (data.is_new_user || view === 'signup') {
        try {
          localStorage.removeItem('hamropay_ref');
        } catch {
          // Ignore
        }
      }
      refreshUser();

      if (data.is_new_user) {
        notify('Account created — welcome to HamroPay!', 'success');
      }

      if (onLoginSuccess) {
        onLoginSuccess(data.token, data.merchant);
      } else {
        navigate('/dashboard', { replace: true });
      }
    },
    [navigate, notify, onLoginSuccess, refreshUser, view]
  );

  // --- Supabase Google OAuth Flow ---
  const handleGoogleLogin = async () => {
    if (isBusy) return;
    try {
      setIsGoogleLoading(true);
      clearFeedback();

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: 'https://hamro-pay-kilj.vercel.app/auth/callback',
        },
      });

      if (error) {
        console.error('Google Sign In Error:', error);
        setErrorMsg(error.message || 'Could not initiate Google login');
        setIsGoogleLoading(false);
        notify(error.message || 'Could not initiate Google login', 'error');
      }
    } catch (err: any) {
      console.error('Google Auth exception:', err);
      setErrorMsg(err?.message || 'An unexpected error occurred');
      setIsGoogleLoading(false);
      notify('Google auth failed', 'error');
    }
  };

  // --- 1. Sign up: Step A ---
  const handleSignupStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formLockRef.current || isBusy) return;

    clearFeedback();
    const trimmedName = signupName.trim();
    const normalizedEmail = signupEmail.trim().toLowerCase();
    setSignupEmail(normalizedEmail);

    if (trimmedName.length < 2) {
      setErrorMsg('Full name must be at least 2 characters.');
      return;
    }
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (signupPassword.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (signupPassword !== signupConfirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    formLockRef.current = true;
    setIsSubmittingForm(true);
    try {
      const res = await startRegister({
        name: trimmedName,
        email: normalizedEmail,
        password: signupPassword,
        confirm_password: signupConfirmPassword,
        ...(referralCode ? { referral_code: referralCode } : {}),
      });
      setOtpExpiresIn(res.data?.expires_in && res.data.expires_in > 0 ? res.data.expires_in : 600);
      setOtpResendAfter(
        typeof res.data?.resend_after === 'number' && res.data.resend_after >= 0
          ? res.data.resend_after
          : 60
      );
      setSlideDir(1);
      setSubStep('otp');
    } catch (err: any) {
      setErrorCode(err?.code ? String(err.code).toUpperCase() : null);
      setErrorMsg(err?.message || 'Could not create account. Please try again.');
    } finally {
      formLockRef.current = false;
      setIsSubmittingForm(false);
    }
  };

  // --- 2. Login: Step A ---
  const handleLoginStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formLockRef.current || isBusy) return;

    clearFeedback();
    const normalizedEmail = loginEmail.trim().toLowerCase();
    setLoginEmail(normalizedEmail);

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!loginPassword) {
      setErrorMsg('Please enter your password.');
      return;
    }

    formLockRef.current = true;
    setIsSubmittingForm(true);
    try {
      const res = await startLogin({
        email: normalizedEmail,
        password: loginPassword,
      });
      setOtpExpiresIn(res.data?.expires_in && res.data.expires_in > 0 ? res.data.expires_in : 600);
      setOtpResendAfter(
        typeof res.data?.resend_after === 'number' && res.data.resend_after >= 0
          ? res.data.resend_after
          : 60
      );
      setSlideDir(1);
      setSubStep('otp');
    } catch (err: any) {
      setErrorCode(err?.code ? String(err.code).toUpperCase() : null);
      setErrorMsg(err?.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      formLockRef.current = false;
      setIsSubmittingForm(false);
    }
  };

  // --- 3. Forgot password: Step A ---
  const handleForgotStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formLockRef.current || isBusy) return;

    clearFeedback();
    const normalizedEmail = forgotEmail.trim().toLowerCase();
    setForgotEmail(normalizedEmail);

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    formLockRef.current = true;
    setIsSubmittingForm(true);
    try {
      const res = await startForgotPassword({ email: normalizedEmail });
      setForgotInfoMsg(res.message || 'If an account exists, we sent a code.');
      setOtpExpiresIn(res.data?.expires_in && res.data.expires_in > 0 ? res.data.expires_in : 600);
      setOtpResendAfter(
        typeof res.data?.resend_after === 'number' && res.data.resend_after >= 0
          ? res.data.resend_after
          : 60
      );
      setResetPassword('');
      setResetConfirmPassword('');
      setSlideDir(1);
      setSubStep('otp');
    } catch (err: any) {
      setErrorCode(err?.code ? String(err.code).toUpperCase() : null);
      setErrorMsg(err?.message || 'Unable to send reset code. Please try again.');
    } finally {
      formLockRef.current = false;
      setIsSubmittingForm(false);
    }
  };

  // --- Shared Resend Helper ---
  const handleOtpResend = async (
    email: string,
    purpose: 'signup' | 'login' | 'reset'
  ): Promise<OtpResendResult> => {
    try {
      const res = await resendAuthOtp({ email, purpose });
      return {
        expires_in: res.data?.expires_in,
        resend_after: res.data?.resend_after,
      };
    } catch (err: any) {
      const code = String(err?.code || '').toUpperCase();
      if (code === 'START_AGAIN') {
        setErrorMsg(err?.message || 'Session expired. Please submit the form again.');
        setErrorCode('START_AGAIN');
        setSubStep('form');
        return { restarted: true };
      }
      throw err;
    }
  };

  // --- Forgot Password Validation ---
  const validateResetPasswords = useCallback((): string | null => {
    const pwd = resetPwdRef.current;
    const confirmPwd = resetConfirmPwdRef.current;
    if (pwd.length < 8) {
      return 'New password must be at least 8 characters long.';
    }
    if (pwd !== confirmPwd) {
      return 'New passwords do not match.';
    }
    return null;
  }, []);

  const isResetPasswordsReady =
    resetPassword.length >= 8 && resetPassword === resetConfirmPassword;

  // --- Titles & Navigation ---
  const getHeaderCopy = () => {
    if (view === 'signup') {
      return {
        title: subStep === 'otp' ? 'Verify your email' : 'Create account',
        subtitle: subStep === 'otp' ? '' : 'Start accepting UPI payments',
      };
    }
    if (view === 'forgot') {
      return {
        title: subStep === 'otp' ? 'Set new password' : 'Reset password',
        subtitle: subStep === 'otp' ? '' : 'Recover your merchant access',
      };
    }
    return {
      title: subStep === 'otp' ? 'Verify sign in' : 'Welcome back',
      subtitle: subStep === 'otp' ? '' : 'Sign in to your HamroPay account',
    };
  };

  const handleBackNavigation = () => {
    if (isBusy) return;
    if (subStep === 'otp') {
      clearFeedback();
      setSlideDir(-1);
      setSubStep('form');
      return;
    }
    if (view === 'forgot') {
      switchView('login', { prefillEmail: forgotEmail });
      return;
    }
    onBackToLanding?.();
  };

  const { title, subtitle } = getHeaderCopy();
  const activeStepKey = `${view}-${subStep}`;

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#070102] text-white font-sans antialiased selection:bg-rose-600 selection:text-white relative overflow-hidden">
      {/* Subtle Ambient Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden lg:hidden">
        <div className="absolute -top-28 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-rose-600/15 blur-3xl" />
        <div className="absolute -bottom-24 right-0 w-72 h-72 rounded-full bg-rose-900/15 blur-3xl" />
      </div>

      {/* Left Brand Panel (Desktop) */}
      <aside className="lg:col-span-6 xl:col-span-7 relative hidden lg:flex flex-col justify-between p-10 xl:p-14 overflow-hidden bg-gradient-to-br from-rose-950 via-[#120306] to-[#070102] text-white select-none border-r border-rose-900/30">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-rose-600/20 blur-3xl animate-pulse pointer-events-none" />
        <div className="absolute top-1/2 right-0 w-80 h-80 rounded-full bg-rose-800/15 blur-3xl pointer-events-none" />
        <div className="absolute -top-16 -right-16 w-80 h-80 rounded-full border border-rose-500/10 pointer-events-none" />

        {/* Brand Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="relative z-10 flex items-center gap-3"
        >
          <img
            src="/assets/aistudio/HamroPay_logo_4K_704df172.png"
            alt="HamroPay"
            className="w-14 h-14 rounded-2xl object-contain p-1 bg-black border border-rose-500/35 shadow-lg shadow-rose-950/60"
          />
          <div className="flex items-center gap-2">
            <span className="font-display text-xl font-extrabold tracking-tight text-white">
              Hamro<span className="text-rose-500">Pay</span>
            </span>
            <span className="text-[10px] font-bold bg-rose-500/20 px-2 py-0.5 rounded-full border border-rose-500/30 uppercase tracking-widest text-rose-300">
              UPI
            </span>
          </div>
        </motion.div>

        {/* Center Intro */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="relative z-10 my-auto max-w-md space-y-6"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-950/60 backdrop-blur-md border border-rose-500/20 text-xs font-bold text-rose-200">
            <Zap className="w-3.5 h-3.5 text-rose-400 fill-current" />
            <span>Instant UPI Settlements</span>
          </div>

          <h1 className="font-display text-4xl xl:text-5xl font-extrabold tracking-tight leading-[1.1]">
            Accept UPI Payments{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-rose-200">
              Instantly
            </span>
            .
          </h1>

          <div className="bg-[#120306]/80 backdrop-blur-md border border-rose-500/20 rounded-2xl p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-rose-200/80 font-semibold">Merchant Gateway</span>
              <span className="flex items-center gap-1.5 text-emerald-300 font-bold bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-500/30">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                Live
              </span>
            </div>
            <div className="font-mono text-sm font-bold tracking-wide text-white">
              FamPay · Paytm · PhonePe · GPay
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-rose-900/30">
              <span>Automatic 12-Digit UTR Match</span>
              <span className="text-emerald-400 font-semibold">T+0 Direct Settlement</span>
            </div>
          </div>
        </motion.div>

        {/* Bottom Curved Loop Marquee */}
        <div className="relative z-10 w-full pt-4 border-t border-rose-900/30">
          <CurvedLoop
            marqueeText="HAMROPAY ✦ INSTANT UPI ✦ FAMPAY · AMAZON PAY · PAYTM ✦ AUTOMATIC MATCH ✦ REST API ✦ T+0 SETTLEMENT"
            speed={1.5}
            curveAmount={40}
            className="fill-rose-300/80 font-mono text-xs font-bold tracking-widest uppercase"
          />
        </div>
      </aside>

      {/* Main Authentication Panel */}
      <main className="lg:col-span-6 xl:col-span-5 relative z-10 flex flex-col justify-center px-4 py-8 sm:px-10 xl:px-14 bg-[#070102] lg:bg-[#0a0204]">
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-md w-full mx-auto bg-[#100306]/95 border border-rose-500/20 rounded-3xl p-6 sm:p-7 shadow-[0_24px_70px_rgba(0,0,0,0.7)] backdrop-blur-xl space-y-5"
        >
          {/* Top Navigation Bar */}
          {(subStep === 'otp' || view === 'forgot' || onBackToLanding) && (
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={handleBackNavigation}
                disabled={isBusy}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#b89fa5] hover:text-white transition-colors cursor-pointer py-1.5 px-2.5 -ml-2 rounded-xl hover:bg-rose-500/10 disabled:opacity-50"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>
                  {subStep === 'otp'
                    ? 'Back'
                    : view === 'forgot'
                      ? 'Back to Login'
                      : 'Home'}
                </span>
              </button>
            </div>
          )}

          {/* Brand & Animated Header */}
          <div className="flex items-center gap-3.5">
            <motion.img
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.3 }}
              src="/assets/aistudio/HamroPay_logo_4K_704df172.png"
              alt="HamroPay"
              className="w-13 h-13 rounded-2xl object-contain p-1 bg-black border border-rose-500/35 shadow-[0_0_20px_rgba(255,30,75,0.22)] shrink-0"
            />
            <div className="min-w-0">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${view}-${subStep}-heading`}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                >
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white tracking-tight truncate">
                    {title}
                  </h2>
                  {subtitle && (
                    <p className="text-xs text-[#b89fa5] truncate mt-0.5">{subtitle}</p>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Animated Segmented Login / Sign Up Switcher */}
          {subStep === 'form' && view !== 'forgot' && (
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="relative grid grid-cols-2 p-1 rounded-2xl bg-[#070102] border border-rose-900/45"
            >
              {(['login', 'signup'] as const).map((tab) => {
                const isActive = view === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    disabled={isBusy}
                    onClick={() => switchView(tab)}
                    className={`relative z-10 py-2.5 text-xs font-extrabold rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed ${
                      isActive ? 'text-white' : 'text-[#b89fa5] hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="auth-mode-pill"
                        transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] shadow-[0_6px_18px_rgba(255,30,75,0.35)] -z-10"
                      />
                    )}
                    <span>{tab === 'login' ? 'Login' : 'Sign up'}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Success Banner */}
          <AnimatePresence>
            {successBanner && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.18 }}
                className="p-3 rounded-2xl bg-emerald-950/60 border border-emerald-700/50 text-emerald-200 text-xs font-semibold flex items-start gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>{successBanner}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Form Error Banner */}
          <AnimatePresence>
            {errorMsg && subStep === 'form' && (
              <motion.div
                role="alert"
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.18 }}
                className="p-3 rounded-2xl bg-rose-950/75 border border-rose-700/60 text-rose-200 text-xs space-y-2"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <p className="font-semibold leading-relaxed flex-1">{errorMsg}</p>
                </div>
                {errorCode === 'EMAIL_EXISTS' && (
                  <button
                    type="button"
                    onClick={() => switchView('login', { prefillEmail: signupEmail })}
                    className="font-bold text-rose-300 underline underline-offset-2 hover:text-white cursor-pointer"
                  >
                    Log in instead
                  </button>
                )}
                {errorCode === 'INVALID_CREDENTIALS' && (
                  <div className="flex flex-wrap items-center gap-3 pt-0.5">
                    <button
                      type="button"
                      onClick={() => switchView('forgot', { prefillEmail: loginEmail })}
                      className="font-bold text-rose-300 underline underline-offset-2 hover:text-white cursor-pointer"
                    >
                      Forgot password?
                    </button>
                    <button
                      type="button"
                      onClick={handleGoogleLogin}
                      disabled={isBusy}
                      className="font-bold text-white/90 underline underline-offset-2 hover:text-white cursor-pointer"
                    >
                      Continue with Google
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Animated Auth Views */}
          <AnimatePresence mode="wait" initial={false}>
            {/* 1. LOGIN — FORM */}
            {activeStepKey === 'login-form' && (
              <motion.form
                key="login-form"
                initial={{ opacity: 0, x: slideDir * 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: slideDir * -14 }}
                transition={FORM_TRANSITION}
                onSubmit={handleLoginStart}
                className="space-y-3.5"
                noValidate
              >
                <div className="space-y-1.5">
                  <label htmlFor="login-email" className="block text-xs font-bold text-[#e8d8dc]">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#83686e] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoFocus
                      disabled={isBusy}
                      value={loginEmail}
                      onChange={(e) => {
                        setLoginEmail(e.target.value);
                        if (errorMsg) clearFeedback();
                      }}
                      placeholder="you@company.com"
                      className="w-full h-11.5 pl-10 pr-4 rounded-xl bg-[#070102] border border-rose-900/50 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 text-sm text-white placeholder:text-[#83686e] outline-none transition disabled:opacity-60"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="login-password" className="block text-xs font-bold text-[#e8d8dc]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => switchView('forgot', { prefillEmail: loginEmail })}
                      disabled={isBusy}
                      className="text-xs font-bold text-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#83686e] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-password"
                      type={showLoginPwd ? 'text' : 'password'}
                      autoComplete="current-password"
                      disabled={isBusy}
                      value={loginPassword}
                      onChange={(e) => {
                        setLoginPassword(e.target.value);
                        if (errorMsg) clearFeedback();
                      }}
                      placeholder="Enter your password"
                      className="w-full h-11.5 pl-10 pr-11 rounded-xl bg-[#070102] border border-rose-900/50 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 text-sm text-white placeholder:text-[#83686e] outline-none transition disabled:opacity-60"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPwd((p) => !p)}
                      aria-label={showLoginPwd ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-[#83686e] hover:text-white cursor-pointer"
                    >
                      {showLoginPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <motion.button
                  whileTap={{ scale: 0.985 }}
                  type="submit"
                  disabled={isBusy}
                  className="w-full h-12 px-5 bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] hover:brightness-110 text-white rounded-xl text-sm font-extrabold transition shadow-[0_10px_28px_rgba(255,30,75,0.35)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer mt-1"
                >
                  {isSubmittingForm ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>Login</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </motion.button>
              </motion.form>
            )}

            {/* 1. LOGIN — OTP */}
            {activeStepKey === 'login-otp' && (
              <motion.div
                key="login-otp"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={FORM_TRANSITION}
              >
                <OtpStep
                  email={loginEmail.trim().toLowerCase()}
                  purpose="login"
                  submitLabel="Verify & login"
                  initialExpiresIn={otpExpiresIn}
                  initialResendAfter={otpResendAfter}
                  onVerify={async (code) => {
                    const emailNormalized = loginEmail.trim().toLowerCase();
                    const res = await verifyLogin({ email: emailNormalized, code });
                    completeAuthSession(res.data);
                  }}
                  onResend={() => handleOtpResend(loginEmail.trim().toLowerCase(), 'login')}
                  onBack={() => {
                    clearFeedback();
                    setSlideDir(-1);
                    setSubStep('form');
                  }}
                />
              </motion.div>
            )}

            {/* 2. SIGN UP — FORM */}
            {activeStepKey === 'signup-form' && (
              <motion.form
                key="signup-form"
                initial={{ opacity: 0, x: slideDir * 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: slideDir * -14 }}
                transition={FORM_TRANSITION}
                onSubmit={handleSignupStart}
                className="space-y-3.5"
                noValidate
              >
                {referralCode && (
                  <div className="p-2.5 px-3 rounded-xl bg-emerald-950/60 border border-emerald-600/40 text-emerald-200 text-xs font-bold flex items-center gap-2">
                    <Gift className="w-4 h-4 text-[#2bf29a] shrink-0" />
                    <span>
                      Referral code applied: <strong className="text-white font-mono">{referralCode}</strong>
                    </span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label htmlFor="signup-name" className="block text-xs font-bold text-[#e8d8dc]">
                    Full name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#83686e] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="signup-name"
                      type="text"
                      autoComplete="name"
                      autoFocus
                      disabled={isBusy}
                      value={signupName}
                      onChange={(e) => {
                        setSignupName(e.target.value);
                        if (errorMsg) clearFeedback();
                      }}
                      placeholder="Aarav Sharma"
                      className="w-full h-11.5 pl-10 pr-4 rounded-xl bg-[#070102] border border-rose-900/50 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 text-sm text-white placeholder:text-[#83686e] outline-none transition disabled:opacity-60"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="signup-email" className="block text-xs font-bold text-[#e8d8dc]">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#83686e] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="signup-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      disabled={isBusy}
                      value={signupEmail}
                      onChange={(e) => {
                        setSignupEmail(e.target.value);
                        if (errorMsg) clearFeedback();
                      }}
                      placeholder="you@company.com"
                      className="w-full h-11.5 pl-10 pr-4 rounded-xl bg-[#070102] border border-rose-900/50 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 text-sm text-white placeholder:text-[#83686e] outline-none transition disabled:opacity-60"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="signup-password" className="block text-xs font-bold text-[#e8d8dc]">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#83686e] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="signup-password"
                        type={showSignupPwd ? 'text' : 'password'}
                        autoComplete="new-password"
                        disabled={isBusy}
                        value={signupPassword}
                        onChange={(e) => {
                          setSignupPassword(e.target.value);
                          if (errorMsg) clearFeedback();
                        }}
                        placeholder="8+ chars"
                        className="w-full h-11.5 pl-10 pr-10 rounded-xl bg-[#070102] border border-rose-900/50 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 text-sm text-white placeholder:text-[#83686e] outline-none transition disabled:opacity-60"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPwd((p) => !p)}
                        aria-label={showSignupPwd ? 'Hide password' : 'Show password'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-[#83686e] hover:text-white cursor-pointer"
                      >
                        {showSignupPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="signup-confirm-password"
                      className="block text-xs font-bold text-[#e8d8dc]"
                    >
                      Confirm
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#83686e] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="signup-confirm-password"
                        type={showSignupConfirmPwd ? 'text' : 'password'}
                        autoComplete="new-password"
                        disabled={isBusy}
                        value={signupConfirmPassword}
                        onChange={(e) => {
                          setSignupConfirmPassword(e.target.value);
                          if (errorMsg) clearFeedback();
                        }}
                        placeholder="Repeat"
                        className="w-full h-11.5 pl-10 pr-10 rounded-xl bg-[#070102] border border-rose-900/50 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 text-sm text-white placeholder:text-[#83686e] outline-none transition disabled:opacity-60"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupConfirmPwd((p) => !p)}
                        aria-label={
                          showSignupConfirmPwd ? 'Hide confirm password' : 'Show confirm password'
                        }
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-[#83686e] hover:text-white cursor-pointer"
                      >
                        {showSignupConfirmPwd ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <motion.button
                  whileTap={{ scale: 0.985 }}
                  type="submit"
                  disabled={isBusy}
                  className="w-full h-12 px-5 bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] hover:brightness-110 text-white rounded-xl text-sm font-extrabold transition shadow-[0_10px_28px_rgba(255,30,75,0.35)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer mt-1"
                >
                  {isSubmittingForm ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Creating account...</span>
                    </>
                  ) : (
                    <>
                      <span>Create account</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </motion.button>
              </motion.form>
            )}

            {/* 2. SIGN UP — OTP */}
            {activeStepKey === 'signup-otp' && (
              <motion.div
                key="signup-otp"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={FORM_TRANSITION}
              >
                <OtpStep
                  email={signupEmail.trim().toLowerCase()}
                  purpose="signup"
                  submitLabel="Verify & create account"
                  initialExpiresIn={otpExpiresIn}
                  initialResendAfter={otpResendAfter}
                  onVerify={async (code) => {
                    const emailNormalized = signupEmail.trim().toLowerCase();
                    const res = await verifyRegister({ email: emailNormalized, code });
                    completeAuthSession(res.data);
                  }}
                  onResend={() => handleOtpResend(signupEmail.trim().toLowerCase(), 'signup')}
                  onBack={() => {
                    clearFeedback();
                    setSlideDir(-1);
                    setSubStep('form');
                  }}
                />
              </motion.div>
            )}

            {/* 3. FORGOT PASSWORD — FORM */}
            {activeStepKey === 'forgot-form' && (
              <motion.form
                key="forgot-form"
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={FORM_TRANSITION}
                onSubmit={handleForgotStart}
                className="space-y-3.5"
                noValidate
              >
                <div className="space-y-1.5">
                  <label htmlFor="forgot-email" className="block text-xs font-bold text-[#e8d8dc]">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#83686e] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="forgot-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoFocus
                      disabled={isBusy}
                      value={forgotEmail}
                      onChange={(e) => {
                        setForgotEmail(e.target.value);
                        if (errorMsg) clearFeedback();
                      }}
                      placeholder="you@company.com"
                      className="w-full h-11.5 pl-10 pr-4 rounded-xl bg-[#070102] border border-rose-900/50 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 text-sm text-white placeholder:text-[#83686e] outline-none transition disabled:opacity-60"
                    />
                  </div>
                </div>

                <motion.button
                  whileTap={{ scale: 0.985 }}
                  type="submit"
                  disabled={isBusy}
                  className="w-full h-12 px-5 bg-gradient-to-r from-[#ff1e4b] to-[#d8002f] hover:brightness-110 text-white rounded-xl text-sm font-extrabold transition shadow-[0_10px_28px_rgba(255,30,75,0.35)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmittingForm ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Sending reset code...</span>
                    </>
                  ) : (
                    <span>Send reset code</span>
                  )}
                </motion.button>
              </motion.form>
            )}

            {/* 3. FORGOT PASSWORD — OTP + NEW PASSWORD */}
            {activeStepKey === 'forgot-otp' && (
              <motion.div
                key="forgot-otp"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={FORM_TRANSITION}
              >
                <OtpStep
                  email={forgotEmail.trim().toLowerCase()}
                  purpose="reset"
                  submitLabel="Update password"
                  initialExpiresIn={otpExpiresIn}
                  initialResendAfter={otpResendAfter}
                  initialInfoMessage={forgotInfoMsg}
                  canAutoSubmit={isResetPasswordsReady}
                  onBeforeSubmitValidate={validateResetPasswords}
                  onVerify={async (code) => {
                    const emailNormalized = forgotEmail.trim().toLowerCase();
                    const res = await verifyForgotPassword({
                      email: emailNormalized,
                      code,
                      new_password: resetPwdRef.current,
                      confirm_password: resetConfirmPwdRef.current,
                    });
                    clearSensitivePasswords();
                    const msg = res.message || 'Password updated';
                    notify(msg, 'success');
                    setSuccessBanner(`${msg}. Sign in with your new password.`);
                    switchView('login', { prefillEmail: emailNormalized, keepBanner: true });
                  }}
                  onResend={() => handleOtpResend(forgotEmail.trim().toLowerCase(), 'reset')}
                  onBack={() => {
                    clearFeedback();
                    setSlideDir(-1);
                    setSubStep('form');
                  }}
                >
                  <div className="space-y-3 pt-1">
                    <div className="space-y-1.5">
                      <label htmlFor="reset-password" className="block text-xs font-bold text-[#e8d8dc]">
                        New password
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-[#83686e] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="reset-password"
                          type={showResetPwd ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={resetPassword}
                          onChange={(e) => setResetPassword(e.target.value)}
                          placeholder="At least 8 characters"
                          className="w-full h-11.5 pl-10 pr-11 rounded-xl bg-[#070102] border border-rose-900/50 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 text-sm text-white placeholder:text-[#83686e] outline-none transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowResetPwd((p) => !p)}
                          aria-label={showResetPwd ? 'Hide new password' : 'Show new password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-[#83686e] hover:text-white cursor-pointer"
                        >
                          {showResetPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="reset-confirm-password"
                        className="block text-xs font-bold text-[#e8d8dc]"
                      >
                        Confirm new password
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-[#83686e] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="reset-confirm-password"
                          type={showResetConfirmPwd ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={resetConfirmPassword}
                          onChange={(e) => setResetConfirmPassword(e.target.value)}
                          placeholder="Re-enter new password"
                          className="w-full h-11.5 pl-10 pr-11 rounded-xl bg-[#070102] border border-rose-900/50 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 text-sm text-white placeholder:text-[#83686e] outline-none transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowResetConfirmPwd((p) => !p)}
                          aria-label={
                            showResetConfirmPwd
                              ? 'Hide confirm new password'
                              : 'Show confirm new password'
                          }
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-[#83686e] hover:text-white cursor-pointer"
                        >
                          {showResetConfirmPwd ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </OtpStep>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Google OAuth Option (Login & Sign up forms) */}
          {subStep === 'form' && view !== 'forgot' && (
            <div className="space-y-3.5 pt-1">
              <div className="flex items-center gap-3 text-[11px] uppercase tracking-widest text-[#83686e] font-bold">
                <span className="h-px flex-1 bg-rose-900/40" />
                <span>or</span>
                <span className="h-px flex-1 bg-rose-900/40" />
              </div>

              <motion.button
                whileTap={{ scale: 0.985 }}
                type="button"
                onClick={handleGoogleLogin}
                disabled={isBusy}
                className="w-full h-12 px-5 bg-white hover:bg-slate-100 text-slate-900 rounded-xl text-sm font-bold transition shadow-lg shadow-black/40 disabled:opacity-60 flex items-center justify-center gap-3 cursor-pointer border border-white/10"
              >
                {isGoogleLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 text-rose-600 animate-spin" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                    <span>Continue with Google</span>
                  </>
                )}
              </motion.button>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
