import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { ClubLogo } from '../components/common/ClubLogo';
import { Shield, Clock, CheckCircle2, User, ArrowRight, UserCheck, ArrowLeft, Home } from 'lucide-react';

interface RegisterPageProps {
  onSuccessNavigate: (screen: string) => void;
  onNavigateLogin: () => void;
  onNavigateHome?: () => void;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({
  onSuccessNavigate,
  onNavigateLogin,
  onNavigateHome,
}) => {
  const { language } = useLanguage();
  const { register } = useAuth();
  const isBn = language === 'bn';

  // Workflow steps: 1: Form, 2: Verification, 3: Pending, 4: Approved
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [registeredMember, setRegisteredMember] = useState<{
    name: string;
    memberId: string;
    avatarUrl: string;
  } | null>(null);

  const [formData, setFormData] = useState({
    fullName: '',
    fullNameEn: '',
    mobile: '',
    email: '',
    address: 'কাঞ্চনা, সোনারগাঁও, নারায়ণগঞ্জ',
    addressEn: 'Kanchana, Sonargaon, Narayanganj',
    dateOfBirth: '2000-01-01',
    password: '',
    confirmPassword: '',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&h=400&q=80',
  });

  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.password && formData.password !== formData.confirmPassword) {
      setError(isBn ? 'পাসওয়ার্ড দুটি মিলছে না।' : 'Passwords do not match.');
      return;
    }

    // Step 2: Verification transition
    setStep(2);

    setTimeout(async () => {
      try {
        // Create pending member in dataService / auth
        const newMember = await register({
          fullName: formData.fullName,
          fullNameEn: formData.fullNameEn || formData.fullName,
          mobile: formData.mobile,
          email: formData.email,
          address: formData.address,
          addressEn: formData.addressEn,
          dateOfBirth: formData.dateOfBirth,
          avatarUrl: formData.avatarUrl,
          password: formData.password,
        });

        setRegisteredMember({
          name: newMember.fullName,
          memberId: newMember.memberId,
          avatarUrl: newMember.avatarUrl,
        });

        // Step 3: Pending approval state
        setStep(3);
      } catch (err: unknown) {
        setStep(1);
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('email-already-in-use')) {
          setError(isBn ? 'এই ইমেইলটি ইতিমধ্যে ব্যবহার করা হয়েছে। অনুগ্রহ করে লগইন করুন।' : 'This email is already registered. Please sign in.');
        } else if (msg.includes('weak-password')) {
          setError(isBn ? 'পাসওয়ার্ডটি দুর্বল। কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড ব্যবহার করুন।' : 'Password is too weak. Please use at least 6 characters.');
        } else if (msg.includes('invalid-email')) {
          setError(isBn ? 'ইমেইল ফরম্যাট সঠিক নয়।' : 'Invalid email address.');
        } else {
          setError(msg || (isBn ? 'নিবন্ধন ব্যর্থ হয়েছে।' : 'Registration failed.'));
        }
      }
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-8 max-w-md mx-auto">
      {/* Top Navigation Bar: Back to Login / Home */}
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={onNavigateLogin}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-700 hover:text-blue-700 hover:border-blue-300 text-xs font-bold transition shadow-2xs cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isBn ? 'লগইনে ফিরুন' : 'Back to Login'}</span>
        </button>

        {onNavigateHome && (
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-blue-700 text-xs font-bold transition shadow-2xs cursor-pointer"
            title={isBn ? 'হোম পেজ' : 'Home'}
          >
            <Home className="w-3.5 h-3.5 text-blue-600" />
            <span>{isBn ? 'হোমে ফিরুন' : 'Home'}</span>
          </button>
        )}
      </div>

      {/* Workflow Progress Breadcrumb */}
      <div className="mb-4 bg-white p-3 rounded-2xl border border-slate-100 shadow-xs flex items-center justify-between text-[11px] font-bold text-slate-400">
        <span className={step >= 1 ? 'text-blue-700' : ''}>1. Registration</span>
        <ArrowRight className="w-3 h-3 opacity-40" />
        <span className={step >= 2 ? 'text-blue-700' : ''}>2. Verification</span>
        <ArrowRight className="w-3 h-3 opacity-40" />
        <span className={step >= 3 ? 'text-amber-600' : ''}>3. Pending</span>
        <ArrowRight className="w-3 h-3 opacity-40" />
        <span className={step >= 4 ? 'text-emerald-600' : ''}>4. Profile</span>
      </div>

      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-6 sm:p-8 space-y-6">
        {/* STEP 1: REGISTRATION FORM */}
        {step === 1 && (
          <>
            <div className="flex flex-col items-center text-center space-y-2">
              <ClubLogo size="md" />
              <h2 className="text-xl font-black text-slate-900 tracking-tight">
                {isBn ? 'নতুন সদস্য নিবন্ধন' : 'Register Account'}
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                {isBn ? 'কাঞ্চনা রেনেসাঁ ক্লাবের সাধারণ সদস্যপদ আবেদন' : 'Apply for General Membership'}
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'পূর্ণ নাম (বাংলায়) *' : 'Full Name (Bangla) *'}
                </label>
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={e => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder={isBn ? 'যেমন: মোঃ আব্দুল করিম' : 'e.g. Md. Abdul Karim'}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-slate-50/50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'নাম (ইংরেজিতে) *' : 'Name (English) *'}
                </label>
                <input
                  type="text"
                  required
                  value={formData.fullNameEn}
                  onChange={e => setFormData({ ...formData, fullNameEn: e.target.value })}
                  placeholder="e.g. Md. Abdul Karim"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-slate-50/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isBn ? 'মোবাইল নম্বর *' : 'Mobile Number *'}
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.mobile}
                    onChange={e => setFormData({ ...formData, mobile: e.target.value })}
                    placeholder="01712-345678"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-slate-50/50 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isBn ? 'জন্ম তারিখ' : 'Date of Birth'}
                  </label>
                  <input
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={e => setFormData({ ...formData, dateOfBirth: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-slate-50/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'ইমেইল অ্যাড্রেস *' : 'Email Address *'}
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  placeholder="karim@gmail.com"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-slate-50/50 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {isBn ? 'স্থায়ী ঠিকানা' : 'Address'}
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={e => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-slate-50/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isBn ? 'পাসওয়ার্ড *' : 'Password *'}
                  </label>
                  <input
                    type="password"
                    required
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-slate-50/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isBn ? 'পাসওয়ার্ড নিশ্চিতকরণ *' : 'Confirm Password *'}
                  </label>
                  <input
                    type="password"
                    required
                    value={formData.confirmPassword}
                    onChange={e => setFormData({ ...formData, confirmPassword: e.target.value })}
                    placeholder="••••••••"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-hidden bg-slate-50/50"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-bold text-xs sm:text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <User className="w-4 h-4" />
                  <span>{isBn ? 'রেজিস্ট্রেশন জমা দিন' : 'Register Account'}</span>
                </button>
              </div>
            </form>

            <div className="text-center pt-2">
              <p className="text-xs text-slate-600">
                {isBn ? 'ইতোমধ্যে অ্যাকাউন্ট আছে? ' : 'Already have an account? '}
                <button
                  onClick={onNavigateLogin}
                  className="text-blue-700 font-bold underline hover:text-blue-900 cursor-pointer"
                >
                  {isBn ? 'লগইন করুন' : 'Login'}
                </button>
              </p>
            </div>
          </>
        )}

        {/* STEP 2: VERIFICATION ANIMATION (Matching Prototype Screen 2) */}
        {step === 2 && (
          <div className="py-12 text-center space-y-5">
            <div className="relative w-20 h-20 mx-auto">
              <div className="absolute inset-0 rounded-full border-4 border-blue-600 border-t-transparent animate-spin"></div>
              <div className="absolute inset-2 bg-blue-50 rounded-full flex items-center justify-center text-blue-700">
                <Shield className="w-8 h-8" />
              </div>
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">
                {isBn ? 'সদস্য তথ্য যাচাই করা হচ্ছে...' : 'Checking Member ID...'}
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                {isBn ? 'অনুগ্রহ করে অপেক্ষা করুন' : 'Please wait'}
              </p>
            </div>
          </div>
        )}

        {/* STEP 3: PENDING APPROVAL (Matching Prototype Screen 3) */}
        {step === 3 && registeredMember && (
          <div className="py-6 text-center space-y-6">
            <div className="w-20 h-20 mx-auto rounded-full bg-amber-100 text-amber-600 flex items-center justify-center shadow-inner">
              <Clock className="w-10 h-10 animate-pulse" />
            </div>

            <div className="space-y-2">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
                {isBn ? 'অপেক্ষমাণ অনুমোদন (Pending Approval)' : 'Pending Approval'}
              </span>

              <h3 className="text-lg font-black text-slate-900">
                {isBn ? 'আপনার আবেদন প্রক্রিয়াধীন রয়েছে' : 'Your account is pending admin approval'}
              </h3>

              <p className="text-xs text-slate-600 max-w-xs mx-auto leading-relaxed">
                {isBn
                  ? `ধন্যবাদ ${registeredMember.name}! আপনার আবেদনটি সফলভাবে জমা হয়েছে। অ্যাডমিন প্যানেল থেকে যাচাই শেষে অনুমোদন দেওয়া হলে পূর্ণ সদস্য সুবিধা সক্রিয় হবে।`
                  : `Thank you ${registeredMember.name}! We will notify you once your account is approved.`}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">{isBn ? 'প্রস্তাবিত আইডি:' : 'Proposed ID:'}</span>
                <span className="font-mono font-bold text-blue-700">{registeredMember.memberId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{isBn ? 'বর্তমান স্ট্যাটাস:' : 'Current Status:'}</span>
                <span className="font-semibold text-amber-600">{isBn ? 'অপেক্ষমাণ (Pending)' : 'Pending'}</span>
              </div>
            </div>

            {/* Admin simulation test button */}
            <div className="space-y-2 pt-2">
              <button
                onClick={() => setStep(4)}
                className="w-full py-2.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 font-bold text-xs hover:bg-emerald-100 transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <UserCheck className="w-4 h-4 text-emerald-600" />
                <span>{isBn ? '⚡ অ্যাডমিন অনুমোদন সিমুলেট করুন (Test Approve)' : '⚡ Simulate Admin Approval'}</span>
              </button>

              <button
                onClick={() => onSuccessNavigate('home')}
                className="w-full py-2.5 rounded-xl bg-slate-800 text-white font-semibold text-xs hover:bg-slate-900 transition"
              >
                {isBn ? 'হোমে ফিরে যান' : 'Back to Home'}
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: APPROVED / PROFILE ACCESS (Matching Prototype Screen 4) */}
        {step === 4 && registeredMember && (
          <div className="py-6 text-center space-y-6 animate-in zoom-in-95 duration-200">
            <div className="w-20 h-20 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-inner">
              <CheckCircle2 className="w-12 h-12" />
            </div>

            <div className="space-y-1">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                {isBn ? 'সক্রিয় সদস্য (Active Member)' : 'Active Member'}
              </span>
              <h3 className="text-lg font-black text-slate-900">
                {isBn ? 'সদস্যপদ অনুমোদিত হয়েছে!' : 'Member Approved!'}
              </h3>
              <p className="text-xs text-slate-600">
                {isBn
                  ? 'আপনার অ্যাকাউন্ট সক্রিয় হয়েছে। সকল ফিচার উন্মুক্ত করা হলো।'
                  : 'Account has been activated successfully.'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-900 to-indigo-900 text-white flex items-center gap-4 text-left shadow-lg">
              <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-amber-400 bg-slate-800 shrink-0">
                <img src={registeredMember.avatarUrl} alt="" className="w-full h-full object-cover" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-blue-200 uppercase font-semibold">
                  {isBn ? 'স্বাগতম' : 'Welcome'}
                </p>
                <h4 className="font-bold text-sm text-white truncate">{registeredMember.name}</h4>
                <p className="text-xs font-mono text-amber-300 font-bold">{registeredMember.memberId}</p>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <button
                onClick={() => onSuccessNavigate('myProfile')}
                className="w-full py-3 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs shadow-md transition cursor-pointer"
              >
                {isBn ? 'আমার প্রোফাইলে যান' : 'Go to Profile'}
              </button>

              <button
                onClick={() => onSuccessNavigate('home')}
                className="w-full py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition"
              >
                {isBn ? 'হোম ড্যাশবোর্ড' : 'Go to Dashboard'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
