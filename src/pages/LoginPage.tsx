import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { ClubLogo } from '../components/common/ClubLogo';
import { Eye, EyeOff, Lock, User, LogIn, AlertCircle, Sparkles } from 'lucide-react';
import { UserRole } from '../types';

interface LoginPageProps {
  onSuccess: () => void;
  onNavigateRegister: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onSuccess, onNavigateRegister }) => {
  const { language } = useLanguage();
  const { login, loginAsDemoUser, isDemoMode } = useAuth();
  const isBn = language === 'bn';

  const [identifier, setIdentifier] = useState(isDemoMode ? 'CRK-001' : '');
  const [password, setPassword] = useState(isDemoMode ? 'password123' : '');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!identifier.trim()) {
      setErrorMessage(isBn ? 'অনুগ্রহ করে সদস্য আইডি বা ইমেইল লিখুন।' : 'Please enter Member ID or email.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await login(identifier, password);
      if (res.success) {
        onSuccess();
      } else {
        setErrorMessage(res.error || (isBn ? 'লগইন ব্যর্থ হয়েছে।' : 'Login failed.'));
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoQuickLogin = (role: UserRole) => {
    if (!isDemoMode) return;
    loginAsDemoUser(role);
    onSuccess();
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-8 max-w-md mx-auto">
      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-6 sm:p-8 space-y-6">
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
              {isBn ? 'সদস্য অ্যাকাউন্টে লগইন করুন' : 'Sign in to Member Portal'}
            </p>
          </div>
        </div>

        {/* Error message */}
        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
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
                placeholder={isBn ? 'যেমন: CRK-001 বা karim@gmail.com' : 'e.g. CRK-001 or karim@gmail.com'}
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

        {/* 1-Click Demo Login Panel (Restricted strictly to Demo Mode) */}
        {isDemoMode ? (
          <div className="pt-2 border-t border-slate-100">
            <div className="flex items-center gap-1.5 justify-center text-[11px] font-bold text-amber-700 uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>{isBn ? 'ডেমো মোড লগইন (Sandbox):' : 'Demo Mode Quick Logins:'}</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => handleDemoQuickLogin('super_admin')}
                className="p-2 rounded-lg border border-purple-200 bg-purple-50 text-purple-900 font-semibold hover:bg-purple-100 text-left transition cursor-pointer"
              >
                👑 {isBn ? 'সভাপতি (Admin)' : 'President (Admin)'}
              </button>
              <button
                type="button"
                onClick={() => handleDemoQuickLogin('secretary')}
                className="p-2 rounded-lg border border-blue-200 bg-blue-50 text-blue-900 font-semibold hover:bg-blue-100 text-left transition cursor-pointer"
              >
                📝 {isBn ? 'সাধারণ সম্পাদক' : 'Secretary (CRK-001)'}
              </button>
              <button
                type="button"
                onClick={() => handleDemoQuickLogin('treasurer')}
                className="p-2 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-900 font-semibold hover:bg-emerald-100 text-left transition cursor-pointer"
              >
                💰 {isBn ? 'কোষাধ্যক্ষ (Finance)' : 'Treasurer (CRK-008)'}
              </button>
              <button
                type="button"
                onClick={() => handleDemoQuickLogin('member')}
                className="p-2 rounded-lg border border-sky-200 bg-sky-50 text-sky-900 font-semibold hover:bg-sky-100 text-left transition cursor-pointer"
              >
                👤 {isBn ? 'সাধারণ সদস্য' : 'Member (CRK-002)'}
              </button>
            </div>
          </div>
        ) : (
          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900 text-center text-xs">
            <span className="font-semibold block">🔒 {isBn ? 'লাইভ সিকিউর প্রমাণীকরণ' : 'Live Secure Authentication'}</span>
            <span className="text-[11px] text-emerald-700">
              {isBn ? 'সুপাবেস ডাটাবেজ ভেরিফিকেশন সক্রিয়' : 'Supabase Identity Verification Active'}
            </span>
          </div>
        )}

        {/* Register footer link */}
        <div className="text-center pt-2">
          <p className="text-xs text-slate-600">
            {isBn ? 'নতুন সদস্য হতে চান? ' : "Don't have an account? "}
            <button
              onClick={onNavigateRegister}
              className="text-blue-700 hover:text-blue-900 font-bold underline cursor-pointer"
            >
              {isBn ? 'এখানে রেজিস্টার করুন' : 'Register Here'}
            </button>
          </p>
        </div>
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
                ? 'আপনার রেজিস্টার্ড সদস্য আইডি বা মোবাইল নম্বর লিখুন। ক্লাব দপ্তর থেকে ওটিপি বা সহায়তা কোড পাঠানো হবে।'
                : 'Enter your member ID or mobile. The club office will send recovery instructions.'}
            </p>
            <input
              type="text"
              placeholder={isBn ? 'সদস্য আইডি বা মোবাইল' : 'Member ID or Mobile'}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowForgotModal(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                {isBn ? 'বন্ধ করুন' : 'Close'}
              </button>
              <button
                onClick={() => {
                  alert(isBn ? 'পাসওয়ার্ড রিসেট নির্দেশনা সফলভাবে পাঠানো হয়েছে!' : 'Instructions sent!');
                  setShowForgotModal(false);
                }}
                className="px-4 py-1.5 text-xs font-bold text-white bg-blue-700 rounded-lg"
              >
                {isBn ? 'কোড পাঠান' : 'Send Code'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
