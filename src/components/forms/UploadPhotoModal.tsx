import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { useLanguage } from '../../context/LanguageContext';
import { Camera, Image as ImageIcon, Crop, Sliders, CheckCircle2, ArrowRight } from 'lucide-react';

interface UploadPhotoModalProps {
  isOpen: boolean;
  onClose: () => void;
  albumId?: string;
  onUploadSuccess: (photo: { url: string; caption: string; captionEn: string }) => void;
}

export const UploadPhotoModal: React.FC<UploadPhotoModalProps> = ({
  isOpen,
  onClose,
  albumId: _albumId,
  onUploadSuccess,
}) => {
  const { language } = useLanguage();
  const isBn = language === 'bn';

  // 4 steps matching prototype: 1: Source, 2: Crop & Adjust, 3: Compress, 4: Complete
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedPhoto, setSelectedPhoto] = useState<string>(
    'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=800&q=80'
  );
  const [caption, setCaption] = useState('');
  const [captionEn, setCaptionEn] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const samplePhotoOptions = [
    {
      title: 'মঞ্চ ও অতিথি',
      url: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=800&q=80',
    },
    {
      title: 'খেলাধুলা ও ট্রফি',
      url: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=800&q=80',
    },
    {
      title: 'বৃক্ষরোপণ কর্মসূচি',
      url: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=800&q=80',
    },
    {
      title: 'রক্তদান ও সমাজসেবা',
      url: 'https://images.unsplash.com/photo-1615461066841-6116e61058f4?auto=format&fit=crop&w=800&q=80',
    },
  ];

  const handleFinish = () => {
    onUploadSuccess({
      url: selectedPhoto,
      caption: caption || 'ক্লাবের বিশেষ আয়োজন ও মুহূর্ত',
      captionEn: captionEn || 'Club special moment',
    });
    setStep(1);
    setCaption('');
    onClose();
  };

  const resetState = () => {
    setStep(1);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={resetState}
      title={isBn ? 'ছবি আপলোড ও প্রসেসিং ফ্লো' : 'Photo Upload Flow'}
      maxWidth="md"
    >
      <div className="space-y-4">
        {/* Step indicator pills */}
        <div className="flex items-center justify-between px-2 text-[10px] font-bold text-slate-400">
          <span className={step >= 1 ? 'text-blue-700' : ''}>1. Source</span>
          <ArrowRight className="w-3 h-3 opacity-40" />
          <span className={step >= 2 ? 'text-blue-700' : ''}>2. Crop & Adjust</span>
          <ArrowRight className="w-3 h-3 opacity-40" />
          <span className={step >= 3 ? 'text-blue-700' : ''}>3. Compress</span>
          <ArrowRight className="w-3 h-3 opacity-40" />
          <span className={step >= 4 ? 'text-emerald-700' : ''}>4. Ready</span>
        </div>

        {/* STEP 1: CHOOSE SOURCE */}
        {step === 1 && (
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="p-4 rounded-2xl border-2 border-dashed border-blue-200 hover:border-blue-600 bg-blue-50/40 hover:bg-blue-50 transition flex flex-col items-center justify-center gap-2 text-slate-700 cursor-pointer"
              >
                <div className="p-3 bg-white rounded-full shadow-xs text-blue-700">
                  <Camera className="w-6 h-6" />
                </div>
                <span className="text-xs font-bold">{isBn ? 'ক্যামেরা (Camera)' : 'Camera'}</span>
                <span className="text-[10px] text-slate-500">{isBn ? 'সরাসরি ছবি তুলুন' : 'Take a photo'}</span>
              </button>

              <button
                type="button"
                onClick={() => setStep(2)}
                className="p-4 rounded-2xl border-2 border-dashed border-emerald-200 hover:border-emerald-600 bg-emerald-50/40 hover:bg-emerald-50 transition flex flex-col items-center justify-center gap-2 text-slate-700 cursor-pointer"
              >
                <div className="p-3 bg-white rounded-full shadow-xs text-emerald-700">
                  <ImageIcon className="w-6 h-6" />
                </div>
                <span className="text-xs font-bold">{isBn ? 'গ্যালারি (Gallery)' : 'Gallery'}</span>
                <span className="text-[10px] text-slate-500">{isBn ? 'ডিভাইস থেকে নির্বাচন' : 'Pick from device'}</span>
              </button>
            </div>

            <div>
              <span className="text-xs font-semibold text-slate-600 block mb-2">
                {isBn ? 'অথবা দ্রুত ডেমো ছবি নির্বাচন করুন:' : 'Or choose a sample photo:'}
              </span>
              <div className="grid grid-cols-2 gap-2">
                {samplePhotoOptions.map((opt, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setSelectedPhoto(opt.url);
                      setStep(2);
                    }}
                    className="flex items-center gap-2 p-1.5 rounded-xl border border-slate-200 hover:border-blue-500 text-left transition cursor-pointer"
                  >
                    <img src={opt.url} alt="" className="w-10 h-10 rounded-lg object-cover" />
                    <span className="text-[11px] font-medium text-slate-700 truncate">{opt.title}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: CROP & ADJUST */}
        {step === 2 && (
          <div className="space-y-4 py-1">
            <div className="relative rounded-2xl overflow-hidden bg-slate-900 h-48 border border-slate-200">
              <img
                src={selectedPhoto}
                alt="Selected"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 border-2 border-dashed border-amber-400/80 m-4 rounded-xl pointer-events-none flex items-center justify-center">
                <span className="bg-slate-900/80 text-white text-[10px] px-2 py-1 rounded-md">
                  Crop Frame: 16:9 HD
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isBn ? 'ছবির ক্যাপশন / বিবরণ (বাংলায়)' : 'Caption (Bangla)'}
                </label>
                <input
                  type="text"
                  value={caption}
                  onChange={e => setCaption(e.target.value)}
                  placeholder={isBn ? 'যেমন: অতিথিবৃন্দের মঞ্চে উদ্বোধনী মুহূর্ত' : 'e.g. Inauguration moment'}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {isBn ? 'ক্যাপশন (ইংরেজিতে)' : 'Caption (English)'}
                </label>
                <input
                  type="text"
                  value={captionEn}
                  onChange={e => setCaptionEn(e.target.value)}
                  placeholder="Inaugural speech on stage"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
            </div>

            <div className="flex justify-between items-center pt-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  className="p-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-100 text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Crop className="w-3.5 h-3.5" />
                  <span>Crop</span>
                </button>
                <button
                  type="button"
                  className="p-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-100 text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Adjust</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setStep(3);
                  setIsProcessing(true);
                  setTimeout(() => {
                    setIsProcessing(false);
                    setStep(4);
                  }, 1200);
                }}
                className="px-4 py-2 bg-blue-700 text-white rounded-xl text-xs font-bold hover:bg-blue-800 transition cursor-pointer"
              >
                {isBn ? 'পরবর্তী (Optimize)' : 'Next (Compress)'}
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: COMPRESS */}
        {step === 3 && (
          <div className="py-8 text-center space-y-3">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <h4 className="text-sm font-bold text-slate-800">
              {isBn ? 'ছবি কম্প্রেস ও অপ্টিমাইজ করা হচ্ছে...' : 'Compressing & Optimizing Image...'}
            </h4>
            <p className="text-xs text-slate-500">
              {isBn
                ? 'মোবাইলে দ্রুত লোডিংয়ের জন্য সাইজ অপ্টিমাইজ হচ্ছে (WebP ফরম্যাট)'
                : 'Optimizing file size for smooth mobile performance'}
            </p>
          </div>
        )}

        {/* STEP 4: SUCCESS */}
        {step === 4 && (
          <div className="py-4 text-center space-y-4">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-xs">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h4 className="text-base font-bold text-slate-900">
                {isBn ? 'ছবি সফলভাবে প্রসেস হয়েছে!' : 'Photo Successfully Uploaded!'}
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                {isBn ? 'অ্যালবামে নতুন ছবি যুক্ত হতে প্রস্তুত।' : 'Photo is ready and optimized for the album.'}
              </p>
            </div>

            <div className="w-24 h-24 mx-auto rounded-xl overflow-hidden border-2 border-emerald-500 shadow-sm">
              <img src={selectedPhoto} alt="Done" className="w-full h-full object-cover" />
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={handleFinish}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
              >
                {isBn ? 'অ্যালবামে যুক্ত করুন' : 'Add to Album'}
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
