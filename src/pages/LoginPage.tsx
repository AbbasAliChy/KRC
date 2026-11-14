import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { ClubLogo } from '../components/common/ClubLogo';
import { Eye, EyeOff, Lock, User, LogIn, AlertCircle, Sparkles, CheckCircle2, ArrowLeft, Home } from 'lucide-react';
import { UserRole } from '../types';

interface LoginPageProps {
  onSuccess: () => void;
  onNavigateRegister: () => void;
  onNavigateHome?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onSuccess, onNavigateRegister, onNavigateHome }) => {
  const { language } = useLanguage();
  const { login, loginAsDemoUser, loginWithGoogle, sendPasswordReset } = useAuth();
  const isBn = language === 'bn';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [successInfo, setSuccessInfo] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotInput, setForgotInput] = useState('');
  const [resetError, setResetError] = useState('');
  const [isResetLoading, setIsResetLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setErrorMessage('');
    setIsLoading(true);
    try {
      const res = await loginWithGoogle();
      if (res.success) {
        onSuccess();
      } else if (res.error) {
        setErrorMessage(res.error);
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Google login failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!identifier.trim()) {
      setErrorMessage(isBn ? 'অনুগ্রহ করে সদস্য আইডি বা ইমেইল লিখুন।' : 'Please enter Member ID or email.');
      return;
    }

    if (!password) {
      setErrorMessage(isBn ? 'অনুগ্রহ করে পাসওয়ার্ড লিখুন।' : 'Please enter your password.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await login(identifier, password);
      if (res.success) {
        onSuccess();
      } else {
        setErrorMessage(res.error || (isBn ? 'লগইন ব্যর্থ হয়েছে। আইডি বা পাসওয়ার্ড সঠিক নয়।' : 'Login failed. Invalid ID or password.'));
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = (role: UserRole) => {
    loginAsDemoUser(role);
    onSuccess();
  };

  const handleSendResetCode = async () => {
    if (!forgotInput.trim()) {
      setResetError(isBn ? 'অনুগ্রহ করে ইমেইল ঠিকানা লিখুন।' : 'Please enter your email address.');
      return;
    }

    setIsResetLoading(true);
    setResetError('');
    try {
      const res = await sendPasswordReset(forgotInput.trim());
      if (res.success) {
        setSuccessInfo(
          isBn
            ? 'পাসওয়ার্ড রিসেট লিংক আপনার ইমেইলে পাঠানো হয়েছে! ইনবক্স চেক করুন।'
            : 'Password reset link sent to your email! Check your inbox.'
        );
        setShowForgotModal(false);
        setForgotInput('');
        setTimeout(() => setSuccessInfo(''), 6000);
      } else {
        setResetError(res.error || (isBn ? 'রিসেট লিংক পাঠাতে ব্যর্থ হয়েছে।' : 'Failed to send reset link.'));
      }
    } catch (err: unknown) {
      setResetError(err instanceof Error ? err.message : 'Reset failed');
    } finally {
      setIsResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-8 max-w-md mx-auto">
      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-6 sm:p-8 space-y-6">
        {/* Top Navigation Bar: Back to Home */}
        <div className="flex items-center justify-between pb-1 border-b border-slate-100">
          {onNavigateHome ? (
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-xs font-bold transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{isBn ? 'হোমে ফিরে যান' : 'Back to Home'}</span>
            </button>
          ) : <div />}

          {onNavigateHome && (
            <button
              type="button"
              onClick={onNavigateHome}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-700 text-xs font-bold transition cursor-pointer"
              title={isBn ? 'হোম পেজ' : 'Home'}
            >
              <Home className="w-3.5 h-3.5 text-blue-600" />
              <span>{isBn ? 'হোম' : 'Home'}</span>
            </button>
          )}
        </div>

        {/* Top Header */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="p-1 rounded-full bg-slate-50 shadow-xs border border-amber-300">
            <ClubLogo size="lg" />
          </div>

          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {isBn ? 'কাঞ্চনা রেনেসাঁ ক্লাব' : 'Kanchana Renaissance Club'}
            </h2>
            <p className="text-xs text-slate-500 font-semibold mt-1">
              {isBn ? 'সদস্য পোর্টালে লগইন করুন' : 'Sign in to Member Portal'}
            </p>
          </div>
        </div>

        {/* Error message */}
        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span className="font-semibold">{errorMessage}</span>
          </div>
        )}

        {/* Success message */}
        {successInfo && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span className="font-semibold">{successInfo}</span>
          </div>
        )}

        {/* Google Sign In via Firebase Auth */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isLoading}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-300 hover:border-slate-400 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs sm:text-sm shadow-xs transition flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.03h3.88c2.27-2.09 3.665-5.17 3.665-9.12z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.03c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.13C3.27 21.43 7.34 24 12 24z" />
              <path fill="#FBBC05" d="M5.28 14.29c-.25-.72-.38-1.49-.38-2.29s.13-1.57.38-2.29V6.58H1.25C.45 8.18 0 10.03 0 12s.45 3.82 1.25 5.42l4.03-3.13z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.27 2.57 1.25 6.58l4.03 3.13c.95-2.83 3.6-4.96 6.72-4.96z" />
            </svg>
            <span>{isBn ? 'Google দিয়ে সাইন ইন করুন (Firebase)' : 'Sign in with Google (Firebase)'}</span>
          </button>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative flex items-center my-1">
            <div className="grow border-t border-slate-200"></div>
            <span className="shrink-0 mx-3 text-slate-400 text-[10px] font-semibold uppercase">
              {isBn ? 'অথবা সদস্য আইডি দিয়ে লগইন' : 'Or Login with Member ID'}
            </span>
            <div className="grow border-t border-slate-200"></div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {isBn ? 'সদস্য আইডি / ইমেইল / মোবাইল' : 'Member ID / Email / Mobile'}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <User className="w-4 h-4" />
              </div>
              <input
                type="text"
                required
                value={identifier}
                onChange={e => setIdentifier(e.target.value)}
                placeholder={isBn ? 'যেমন: CRK-001 বা ইমেইল' : 'e.g. CRK-001 or email'}
                className="w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-slate-50/50"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {isBn ? 'পাসওয়ার্ড' : 'Password'}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-10 py-2.5 text-xs sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-slate-50/50"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="flex items-center gap-2 cursor-pointer text-slate-600">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={e => setRememberMe(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded-sm border-slate-300 focus:ring-blue-500"
              />
              <span>{isBn ? 'আমাকে মনে রাখুন' : 'Remember me'}</span>
            </label>

            <button
              type="button"
              onClick={() => setShowForgotModal(true)}
              className="text-blue-700 hover:text-blue-900 font-semibold cursor-pointer"
            >
              {isBn ? 'পাসওয়ার্ড ভুলেছেন?' : 'Forgot password?'}
            </button>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-xl bg-blue-800 hover:bg-blue-900 disabled:opacity-60 text-white font-bold text-xs sm:text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>{isLoading ? (isBn ? 'যাচাই করা হচ্ছে...' : 'Verifying...') : (isBn ? 'লগইন করুন' : 'Sign In')}</span>
          </button>
        </form>

        {/* Register footer link */}
        <div className="text-center pt-2 space-y-2">
          <p className="text-xs text-slate-600">
            {isBn ? 'নতুন সদস্য হতে চান? ' : "Don't have an account? "}
            <button
              onClick={onNavigateRegister}
              className="text-blue-700 hover:text-blue-900 font-bold underline cursor-pointer"
            >
              {isBn ? 'এখানে রেজিস্টার করুন' : 'Register Here'}
            </button>
          </p>

          {onNavigateHome && (
            <div className="pt-1">
              <button
                type="button"
                onClick={onNavigateHome}
                className="text-xs font-semibold text-slate-500 hover:text-blue-700 inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <Home className="w-3.5 h-3.5 text-slate-400" />
                <span>{isBn ? 'লগইন ছাড়া অতিথি হিসেবে প্রবেশ করুন' : 'Browse as Guest without signing in'}</span>
                <span>→</span>
              </button>
            </div>
          )}
        </div>

        {/* Collapsible Developer Sandbox Testing Roles */}
        <details className="pt-2 text-xs text-slate-400 group">
          <summary className="cursor-pointer hover:text-slate-600 font-medium text-[11px] list-none flex items-center justify-center gap-1">
            <span>🛠️ {isBn ? 'পরীক্ষামূলক ডেমো লগইন (স্যান্ডবক্স)' : 'Developer Sandbox Testing'}</span>
          </summary>
          <div className="mt-2 p-3 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-2">
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => handleQuickLogin('super_admin')}
                className="p-2 rounded-xl border border-purple-200 bg-purple-50 text-purple-900 font-semibold hover:bg-purple-100 text-left transition cursor-pointer"
              >
                ⚡ {isBn ? 'ডেভেলপার ও সুপার অ্যাডমিন' : 'Developer & Super Admin'}
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('secretary')}
                className="p-2 rounded-xl border border-blue-200 bg-blue-50 text-blue-900 font-semibold hover:bg-blue-100 text-left transition cursor-pointer"
              >
                📝 {isBn ? 'সাধারণ সম্পাদক' : 'Secretary'}
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('treasurer')}
                className="p-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 font-semibold hover:bg-emerald-100 text-left transition cursor-pointer"
              >
                💰 {isBn ? 'কোষাধ্যক্ষ' : 'Treasurer'}
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('member')}
                className="p-2 rounded-xl border border-sky-200 bg-sky-50 text-sky-900 font-semibold hover:bg-sky-100 text-left transition cursor-pointer"
              >
                👤 {isBn ? 'সদস্য' : 'Member'}
              </button>
            </div>
          </div>
        </details>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white rounded-2xl p-5 shadow-2xl space-y-4">
            <h3 className="font-bold text-slate-900 text-base">
              {isBn ? 'পাসওয়ার্ড পুনরুদ্ধার' : 'Reset Password'}
            </h3>
            <p className="text-xs text-slate-600">
              {isBn
                ? 'আপনার রেজিস্টার্ড ইমেইল ঠিকানা দিন। ফায়ারবেস সিকিউরিটি থেকে পাসওয়ার্ড রিসেট করার অফিশিয়াল লিংক পাঠানো হবে।'
                : 'Enter your registered email address. A password reset link will be sent via Firebase Auth.'}
            </p>

            {resetError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {resetError}
              </div>
            )}

            <input
              type="email"
              required
              value={forgotInput}
              onChange={e => setForgotInput(e.target.value)}
              placeholder={isBn ? 'আপনার ইমেইল ঠিকানা (যেমন: user@gmail.com)' : 'Your email address'}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-hidden"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowForgotModal(false);
                  setResetError('');
                }}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                {isBn ? 'বন্ধ করুন' : 'Close'}
              </button>
              <button
                type="button"
                disabled={isResetLoading}
                onClick={handleSendResetCode}
                className="px-4 py-1.5 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg cursor-pointer flex items-center gap-1.5"
              >
                {isResetLoading && <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span>}
                <span>{isResetLoading ? (isBn ? 'পাঠানো হচ্ছে...' : 'Sending...') : (isBn ? 'রিসেট লিংক পাঠান' : 'Send Reset Link')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
