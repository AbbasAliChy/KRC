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

  const canManage = hasPermission(['super_admin', 'admin', 'secretary']);
  const isActiveMember = hasPermission([
    'member',
    'committee_member',
    'treasurer',
    'secretary',
    'admin',
    'super_admin',
  ]);
  const vis = album.visibility || 'members';
  const canViewAlbum = canManage || vis === 'public' || (vis === 'members' && isActiveMember);
  const displayPhotos = canViewAlbum ? album.photos || [] : [];

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (lightboxIndex !== null && displayPhotos.length > 0) {
      setLightboxIndex(lightboxIndex === 0 ? displayPhotos.length - 1 : lightboxIndex - 1);
    }
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (lightboxIndex !== null && displayPhotos.length > 0) {
      setLightboxIndex(lightboxIndex === displayPhotos.length - 1 ? 0 : lightboxIndex + 1);
    }
  };

  if (!canViewAlbum) {
    return (
      <div className="py-12 px-4 text-center max-w-sm mx-auto space-y-4">
        <h2 className="text-base font-black text-slate-900">
          {isBn ? 'অ্যালবামটি সংরক্ষিত' : 'Restricted Album'}
        </h2>
        <p className="text-xs text-slate-600">
          {isBn
            ? 'এই অ্যালবামের ছবিসমূহ কেবলমাত্র অনুমোদিত সদস্য বা প্রশাসকদের জন্য উন্মুক্ত।'
            : 'Photos in this album are restricted to approved members or administrators.'}
        </p>
        <button
          onClick={onBack}
          className="px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-bold cursor-pointer"
        >
          {isBn ? 'গ্যালারিতে ফিরুন' : 'Back to Gallery'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-20 px-3 sm:px-0 animate-in fade-in duration-150">
      {/* Header */}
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

      <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-black text-slate-900 leading-tight truncate">
            {isBn ? album.title : album.titleEn}
          </h2>
          <span className="text-xs text-slate-500 font-medium">{album.year} • {album.category}</span>
        </div>

        {canManage && (
          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold transition shadow-xs cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{isBn ? 'ছবি যোগ করুন' : 'Add Photo'}</span>
          </button>
        )}
      </div>

      {/* 3-Column Photo Grid */}
      {displayPhotos.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center text-slate-400 border border-slate-200 text-xs font-semibold">
          {isBn ? 'এই অ্যালবামে এখনও কোনো ছবি যুক্ত হয়নি।' : 'No photos in this album yet.'}
        </div>
      ) : (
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
      )}

      {/* Floating Action Button (+) for uploading photo */}
      {canManage && (
        <button
          onClick={() => setIsUploadModalOpen(true)}
          className="fixed bottom-20 right-4 sm:right-8 z-30 w-12 h-12 rounded-full bg-blue-700 hover:bg-blue-800 text-white shadow-xl flex items-center justify-center transition transform hover:scale-110 cursor-pointer"
          aria-label="Upload Photo"
          title="Upload Photo"
        >
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </button>
      )}

      {/* Fullscreen Lightbox Image Viewer */}
      {lightboxIndex !== null && displayPhotos[lightboxIndex] && (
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
