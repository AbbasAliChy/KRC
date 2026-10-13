import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { Album } from '../types';
import { UploadPhotoModal } from '../components/forms/UploadPhotoModal';
import {
  ArrowLeft,
  Plus,
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  Calendar,
  Share2,
} from 'lucide-react';

interface AlbumDetailPageProps {
  album: Album;
  onBack: () => void;
  onAddPhoto: (photo: { url: string; caption: string; captionEn: string }) => void;
}

export const AlbumDetailPage: React.FC<AlbumDetailPageProps> = ({
  album,
  onBack,
  onAddPhoto,
}) => {
  const { language } = useLanguage();
  const { hasPermission } = useAuth();
  const isBn = language === 'bn';

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  // If album photos array has few, provide fallback sample photos so the grid looks full and beautiful
  const displayPhotos = album.photos.length > 0 ? album.photos : [
    {
      id: 'df1',
      url: album.coverImage,
      caption: 'উদ্বোধনী মুহূর্ত ও সমাবেশ',
      captionEn: 'Inauguration and gathering',
      uploadedAt: '২৫ ডিসেম্বর',
    },
    {
      id: 'df2',
      url: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=800&q=80',
      caption: 'মঞ্চে অতিথিদের বক্তব্য পর্ব',
      captionEn: 'Guests speech on stage',
      uploadedAt: '২৫ ডিসেম্বর',
    },
    {
      id: 'df3',
      url: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=800&q=80',
      caption: 'কৃতি শিক্ষার্থীদের মেডেল ও সনদ প্রদান',
      captionEn: 'Certificate and medal award ceremony',
      uploadedAt: '২৫ ডিসেম্বর',
    },
    {
      id: 'df4',
      url: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=800&q=80',
      caption: 'কার্যনির্বাহী কমিটির প্রীতি সমাবেশ',
      captionEn: 'Executive committee cordial gathering',
      uploadedAt: '২৫ ডিসেম্বর',
    },
    {
      id: 'df5',
      url: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80',
      caption: 'সন্ধ্যায় মনোজ্ঞ সাংস্কৃতিক সন্ধ্যা',
      captionEn: 'Evening musical and cultural program',
      uploadedAt: '২৫ ডিসেম্বর',
    },
    {
      id: 'df6',
      url: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=800&q=80',
      caption: 'উপস্থিত জনতার উচ্ছ্বসিত করতালি',
      captionEn: 'Audience cheering and applauding',
      uploadedAt: '২৫ ডিসেম্বর',
    },
  ];

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (lightboxIndex !== null) {
      setLightboxIndex(lightboxIndex === 0 ? displayPhotos.length - 1 : lightboxIndex - 1);
    }
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (lightboxIndex !== null) {
      setLightboxIndex(lightboxIndex === displayPhotos.length - 1 ? 0 : lightboxIndex + 1);
    }
  };

  return (
    <div className="space-y-4 pb-20 px-3 sm:px-0 animate-in fade-in duration-150">
      {/* Header (Matches Prototype Screen 5a) */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-blue-800 p-2 hover:bg-slate-100 rounded-xl transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isBn ? 'গ্যালারি' : 'Back to Gallery'}</span>
        </button>

        <span className="text-xs font-bold text-slate-500 font-mono">
          {displayPhotos.length} {isBn ? 'টি ছবি' : 'Photos'}
        </span>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs flex items-center justify-between">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
            {isBn ? album.title : album.titleEn}
          </h2>
          <span className="text-xs text-slate-500 font-medium">{album.year} • {album.category}</span>
        </div>

        <button
          onClick={() => setIsUploadModalOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold transition shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{isBn ? 'ছবি যোগ করুন' : 'Add Photo'}</span>
        </button>
      </div>

      {/* 3-Column Photo Grid (Matches Prototype Screen 5a) */}
      <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
        {displayPhotos.map((photo, index) => (
          <div
            key={photo.id || index}
            onClick={() => setLightboxIndex(index)}
            className="group relative aspect-square rounded-xl overflow-hidden bg-slate-900 cursor-pointer shadow-xs border border-slate-200/60"
          >
            <img
              src={photo.url}
              alt={photo.caption}
              className="w-full h-full object-cover group-hover:scale-108 transition duration-300"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition"></div>
          </div>
        ))}
      </div>

      {/* Floating Action Button (+) for uploading photo (Matches Prototype Screen 5a) */}
      <button
        onClick={() => setIsUploadModalOpen(true)}
        className="fixed bottom-20 right-4 sm:right-8 z-30 w-12 h-12 rounded-full bg-blue-700 hover:bg-blue-800 text-white shadow-xl flex items-center justify-center transition transform hover:scale-110 cursor-pointer"
        aria-label="Upload Photo"
        title="Upload Photo"
      >
        <Plus className="w-6 h-6 stroke-[2.5]" />
      </button>

      {/* Fullscreen Lightbox Image Viewer */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-4 animate-in fade-in"
          onClick={() => setLightboxIndex(null)}
        >
          {/* Lightbox Topbar */}
          <div className="flex items-center justify-between text-white z-10">
            <span className="text-xs font-mono text-slate-300">
              {lightboxIndex + 1} / {displayPhotos.length}
            </span>

            <button
              onClick={() => setLightboxIndex(null)}
              className="p-2 text-white hover:bg-white/10 rounded-full transition cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Lightbox Image Stage with Next/Prev Arrows */}
          <div className="relative flex-1 flex items-center justify-center max-h-[80vh] my-auto">
            <button
              onClick={handlePrev}
              className="absolute left-2 p-2.5 rounded-full bg-white/15 text-white hover:bg-white/30 backdrop-blur-md transition cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <img
              src={displayPhotos[lightboxIndex].url}
              alt=""
              className="max-h-full max-w-full object-contain rounded-lg shadow-2xl"
              onClick={e => e.stopPropagation()}
            />

            <button
              onClick={handleNext}
              className="absolute right-2 p-2.5 rounded-full bg-white/15 text-white hover:bg-white/30 backdrop-blur-md transition cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          {/* Lightbox Caption & Meta */}
          <div
            className="text-center text-white space-y-1 z-10 max-w-md mx-auto"
            onClick={e => e.stopPropagation()}
          >
            <p className="text-xs sm:text-sm font-semibold">
              {isBn ? displayPhotos[lightboxIndex].caption : displayPhotos[lightboxIndex].captionEn}
            </p>
            <span className="text-[10px] text-slate-400 block font-mono">
              {displayPhotos[lightboxIndex].uploadedAt}
            </span>
          </div>
        </div>
      )}

      {/* Photo Upload Flow Modal */}
      <UploadPhotoModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        albumId={album.id}
        onUploadSuccess={onAddPhoto}
      />
    </div>
  );
};
