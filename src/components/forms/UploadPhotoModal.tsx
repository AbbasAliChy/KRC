import React, { useState, useRef } from 'react';
import { Modal } from '../common/Modal';
import { useLanguage } from '../../context/LanguageContext';
import { isValidHttpUrl } from '../../services/dataService';
import { Camera, Image as ImageIcon, CheckCircle2, ArrowRight, Link as LinkIcon, AlertCircle } from 'lucide-react';

interface UploadPhotoModalProps {
  isOpen: boolean;
  onClose: () => void;
  albumId?: string;
  onUploadSuccess: (photo: { url: string; caption: string; captionEn: string }) => void;
}

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 900;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export const UploadPhotoModal: React.FC<UploadPhotoModalProps> = ({
  isOpen,
  onClose,
  albumId: _albumId,
  onUploadSuccess,
}) => {
  const { language } = useLanguage();
  const isBn = language === 'bn';

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedPhoto, setSelectedPhoto] = useState<string>('');
  const [urlInput, setUrlInput] = useState('');
  const [caption, setCaption] = useState('');
  const [captionEn, setCaptionEn] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setErrorMsg(isBn ? 'শুধুমাত্র JPG, PNG অথবা WebP ছবি অনুমোদিত।' : 'Only JPG, PNG, or WebP images are allowed.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg(isBn ? 'ছবির আকার সর্বোচ্চ ১০ মেগাবাইট হতে পারবে।' : 'Image file must be under 10 MB.');
      return;
    }
    try {
      setStep(3);
      const dataUrl = await compressImageToDataUrl(file);
      setSelectedPhoto(dataUrl);
      setStep(2);
    } catch {
      setStep(1);
      setErrorMsg(isBn ? 'ছবিটি প্রসেস করা যায়নি।' : 'Could not process selected image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleUrlContinue = () => {
    setErrorMsg('');
    const trimmed = urlInput.trim();
    if (!isValidHttpUrl(trimmed)) {
      setErrorMsg(isBn ? 'অনুগ্রহ করে বৈধ https:// ছবির লিংক লিখুন।' : 'Please enter a valid https:// image URL.');
      return;
    }
    setSelectedPhoto(trimmed);
    setStep(2);
  };

  const handleFinish = () => {
    if (!selectedPhoto) return;
    onUploadSuccess({
      url: selectedPhoto,
      caption: caption.trim() || 'ক্লাবের বিশেষ আয়োজন ও মুহূর্ত',
      captionEn: captionEn.trim() || caption.trim() || 'Club special moment',
    });
    setStep(1);
    setSelectedPhoto('');
    setUrlInput('');
    setCaption('');
    setCaptionEn('');
    setErrorMsg('');
    onClose();
  };

  const resetState = () => {
    setStep(1);
    setErrorMsg('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={resetState}
      title={isBn ? 'অ্যালবামে ছবি যুক্ত করুন' : 'Upload Album Photo'}
      maxWidth="md"
    >
      <div className="space-y-4">
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          className="hidden"
          onChange={handleFilePicked}
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleFilePicked}
        />

        {/* Step indicator */}
        <div className="flex items-center justify-between px-2 text-[10px] font-bold text-slate-400">
          <span className={step >= 1 ? 'text-blue-700' : ''}>1. Source</span>
          <ArrowRight className="w-3 h-3 opacity-40" />
          <span className={step >= 2 ? 'text-blue-700' : ''}>2. Details</span>
          <ArrowRight className="w-3 h-3 opacity-40" />
          <span className={step >= 4 ? 'text-emerald-700' : ''}>3. Ready</span>
        </div>

        {errorMsg && (
          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* STEP 1: CHOOSE SOURCE */}
        {step === 1 && (
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="p-4 rounded-2xl border-2 border-dashed border-blue-200 hover:border-blue-600 bg-blue-50/40 hover:bg-blue-50 transition flex flex-col items-center justify-center gap-2 text-slate-700 cursor-pointer"
              >
                <div className="p-3 bg-white rounded-full shadow-xs text-blue-700">
                  <Camera className="w-6 h-6" />
                </div>
                <span className="text-xs font-bold">{isBn ? 'ক্যামেরা' : 'Camera'}</span>
                <span className="text-[10px] text-slate-500">{isBn ? 'সরাসরি ছবি তুলুন' : 'Take a photo'}</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="p-4 rounded-2xl border-2 border-dashed border-emerald-200 hover:border-emerald-600 bg-emerald-50/40 hover:bg-emerald-50 transition flex flex-col items-center justify-center gap-2 text-slate-700 cursor-pointer"
              >
                <div className="p-3 bg-white rounded-full shadow-xs text-emerald-700">
                  <ImageIcon className="w-6 h-6" />
                </div>
                <span className="text-xs font-bold">{isBn ? 'গ্যালারি' : 'Gallery'}</span>
                <span className="text-[10px] text-slate-500">{isBn ? 'ডিভাইস থেকে বাছুন' : 'Pick JPG / PNG'}</span>
              </button>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <LinkIcon className="w-3.5 h-3.5 text-slate-400" />
                <span>{isBn ? 'অথবা ছবির সরাসরি লিংক (https:// URL) দিন:' : 'Or paste direct image URL (https://):'}</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={urlInput}
                  onChange={e => setUrlInput(e.target.value)}
                  placeholder="https://..."
                  className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-xl font-mono focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
                <button
                  type="button"
                  onClick={handleUrlContinue}
                  className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-xl cursor-pointer shrink-0"
                >
                  {isBn ? 'পরবর্তী' : 'Next'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: DETAILS */}
        {step === 2 && selectedPhoto && (
          <div className="space-y-4 py-1">
            <div className="relative rounded-2xl overflow-hidden bg-slate-900 h-48 border border-slate-200">
              <img
                src={selectedPhoto}
                alt="Selected"
                className="w-full h-full object-cover"
              />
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
                  placeholder="Inaugural ceremony"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
            </div>

            <div className="flex justify-between items-center pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-3 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-semibold cursor-pointer"
              >
                {isBn ? 'ছবি বদলান' : 'Change Photo'}
              </button>

              <button
                type="button"
                onClick={() => setStep(4)}
                className="px-4 py-2 bg-blue-700 text-white rounded-xl text-xs font-bold hover:bg-blue-800 transition cursor-pointer"
              >
                {isBn ? 'নিশ্চিত করুন' : 'Continue'}
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: COMPRESS */}
        {step === 3 && (
          <div className="py-8 text-center space-y-3">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <h4 className="text-sm font-bold text-slate-800">
              {isBn ? 'ছবি অপ্টিমাইজ করা হচ্ছে...' : 'Optimizing Image...'}
            </h4>
          </div>
        )}

        {/* STEP 4: SUCCESS */}
        {step === 4 && selectedPhoto && (
          <div className="py-4 text-center space-y-4">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-xs">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h4 className="text-base font-bold text-slate-900">
                {isBn ? 'ছবি যুক্ত হওয়ার জন্য প্রস্তুত!' : 'Photo Ready to Save!'}
              </h4>
            </div>

            <div className="w-24 h-24 mx-auto rounded-xl overflow-hidden border-2 border-emerald-500 shadow-sm">
              <img src={selectedPhoto} alt="Preview" className="w-full h-full object-cover" />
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
