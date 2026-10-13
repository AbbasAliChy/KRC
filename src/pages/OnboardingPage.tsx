import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { ClubLogo } from '../components/common/ClubLogo';
import { ArrowRight, Check, Sparkles, HeartHandshake, ShieldCheck } from 'lucide-react';

interface OnboardingPageProps {
  onComplete: () => void;
}

export const OnboardingPage: React.FC<OnboardingPageProps> = ({ onComplete }) => {
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    {
      title: isBn ? 'আমরা একসাথে গড়ি সুন্দর সমাজ' : 'Building a Better Society Together',
      subtitle: isBn
        ? 'সমাজের উন্নয়নে, অসহায় মানুষের পাশে থাকা আমাদের প্রধান অঙ্গীকার।'
        : 'Dedicated to community development and standing beside the underprivileged.',
      icon: HeartHandshake,
      image: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80',
      badge: 'সেবা ও মানবকল্যাণ',
    },
    {
      title: isBn ? 'ঐক্য • উন্নয়ন • সেবা' : 'Unity • Development • Service',
      subtitle: isBn
        ? 'তরুণদের মেধা বিকাশ, শিক্ষা সহায়তা ও ক্রীড়া প্রতিযোগিতার মাধ্যমে আলোকিত কাঞ্চনা বিনির্মাণ।'
        : 'Empowering youth through education, cultural welfare, and vibrant sports tournaments.',
      icon: Sparkles,
      image: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=800&q=80',
      badge: 'আলোকিত সংগঠন',
    },
    {
      title: isBn ? 'কাঞ্চনা রেনেসাঁ ক্লাবের সাথে যুক্ত থাকুন' : 'Connect with Kanchana Renaissance Club',
      subtitle: isBn
        ? 'ডিজিটাল সদস্যপদ, জরুরি নোটিশ, রক্তদান ও ক্লাবের সকল আয়োজনের সাথে থাকুন সবসময়।'
        : 'Instant digital membership, urgent notices, blood donations and club events at your fingertips.',
      icon: ShieldCheck,
      image: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80',
      badge: 'ডিজিটাল প্ল্যাটফর্ম',
    },
  ];

  const handleNext = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      onComplete();
    }
  };

  const slide = slides[currentSlide];
  const SlideIcon = slide.icon;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between max-w-md mx-auto relative overflow-hidden">
      {/* Top Bar with Logo & Skip */}
      <div className="p-4 flex items-center justify-between">
        <ClubLogo size="sm" />
        <button
          onClick={onComplete}
          className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-3 py-1.5 rounded-full hover:bg-slate-200/60 transition cursor-pointer"
        >
          {isBn ? 'স্কিপ (Skip)' : 'Skip'}
        </button>
      </div>

      {/* Main Slide Content */}
      <div className="px-6 flex flex-col items-center text-center space-y-6">
        {/* Visual Illustration / Image Container */}
        <div className="relative w-full max-w-xs h-64 rounded-3xl overflow-hidden shadow-xl border-4 border-white bg-slate-900 group">
          <img
            src={slide.image}
            alt={slide.title}
            className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/20 to-transparent"></div>

          <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
            <span className="px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-md text-[10px] font-bold text-amber-300 border border-white/20">
              {slide.badge}
            </span>
            <div className="p-2 rounded-xl bg-blue-600 text-white shadow-md">
              <SlideIcon className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Text Area */}
        <div className="space-y-3 px-2">
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug tracking-tight">
            {slide.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
            {slide.subtitle}
          </p>
        </div>

        {/* Pagination Dots */}
        <div className="flex items-center gap-2 pt-2">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentSlide(i)}
              className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                i === currentSlide ? 'w-7 bg-blue-700' : 'w-2 bg-slate-300'
              }`}
              aria-label={`Slide ${i + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Bottom Action Area */}
      <div className="p-6">
        <button
          onClick={handleNext}
          className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-blue-800 to-indigo-900 text-white font-bold text-sm shadow-lg shadow-blue-900/20 hover:from-blue-900 hover:to-indigo-950 transition flex items-center justify-center gap-2 cursor-pointer"
        >
          {currentSlide === slides.length - 1 ? (
            <>
              <span>{isBn ? 'শুরু করুন (Get Started)' : 'Get Started'}</span>
              <Check className="w-4 h-4" />
            </>
          ) : (
            <>
              <span>{isBn ? 'পরবর্তী (Next)' : 'Next'}</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
