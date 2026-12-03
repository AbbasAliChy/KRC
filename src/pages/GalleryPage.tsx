import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { Album } from '../types';
import { isValidHttpUrl } from '../services/dataService';
import { Plus, Lock, ShieldCheck } from 'lucide-react';
import { Modal } from '../components/common/Modal';

interface GalleryPageProps {
  albums: Album[];
  onSelectAlbum: (albumId: string) => void;
  onCreateAlbum: (
    title: string,
    titleEn: string,
    category: Album['category'],
    year: string,
    coverImage: string,
    visibility: NonNullable<Album['visibility']>
  ) => void;
}

const DEFAULT_COVER = 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=800&q=80';

export const GalleryPage: React.FC<GalleryPageProps> = ({
  albums,
  onSelectAlbum,
  onCreateAlbum,
}) => {
  const { language } = useLanguage();
  const { hasPermission, isAuthenticated } = useAuth();
  const isBn = language === 'bn';

  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTitleEn, setNewTitleEn] = useState('');
  const [newCategory, setNewCategory] = useState<Album['category']>('Annual Program');
  const [newVisibility, setNewVisibility] = useState<NonNullable<Album['visibility']>>('members');
  const [newYear, setNewYear] = useState('2026');
  const [newCover, setNewCover] = useState(DEFAULT_COVER);
  const [coverError, setCoverError] = useState('');

  const canManage = hasPermission(['super_admin', 'admin', 'secretary']);
  const isActiveMember = hasPermission([
    'member',
    'committee_member',
    'treasurer',
    'secretary',
    'admin',
    'super_admin',
  ]);

  const accessibleAlbums = albums.filter(a => {
    const vis = a.visibility || 'members';
    if (canManage) return true;
    if (vis === 'public') return true;
    if (vis === 'members') return isActiveMember;
    return false;
  });

  const filteredAlbums = accessibleAlbums.filter(a => {
    if (activeCategory === 'all') return true;
    if (activeCategory === 'annual') return a.category === 'Annual Program';
    if (activeCategory === 'sports') return a.category === 'Sports';
    if (activeCategory === 'social') return a.category === 'Social Activities';
    return true;
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setCoverError('');
    if (!newTitle.trim()) return;
    const trimmedCover = newCover.trim();
    if (trimmedCover && !isValidHttpUrl(trimmedCover)) {
      setCoverError(isBn ? 'বৈধ https:// কভার ইমেজ লিংক দিন।' : 'Enter a valid https:// cover image URL.');
      return;
    }
    onCreateAlbum(
      newTitle.trim(),
      newTitleEn.trim() || newTitle.trim(),
      newCategory,
      newYear.trim() || '2026',
      trimmedCover || DEFAULT_COVER,
      newVisibility
    );
    setIsCreateModalOpen(false);
    setNewTitle('');
    setNewTitleEn('');
    setNewVisibility('members');
  };

  return (
    <div className="space-y-4 pb-20 px-3 sm:px-0 animate-in fade-in duration-150">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-black text-slate-900 tracking-tight">
            {isBn ? 'ছবি ও অ্যালবাম গ্যালারি' : 'Photo & Album Gallery'}
          </h2>
          <p className="text-xs text-slate-500">
            {isBn ? 'ক্লাবের ঐতিহ্যবাহী আয়োজনের আলোকচিত্র সংগ্রহ' : 'Captured moments & archives'}
          </p>
        </div>

        {canManage && (
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'নতুন অ্যালবাম' : 'New Album'}</span>
          </button>
        )}
      </div>

      {/* Privacy Notice for Guests/Pending */}
      {(!isAuthenticated || !isActiveMember) && (
        <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-[11px] flex items-start gap-2">
          <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>
            {isBn
              ? 'ব্যক্তিগত ও অভ্যন্তরীণ ক্লাব অ্যালবামসমূহ কেবলমাত্র অনুমোদিত সক্রিয় সদস্যদের জন্য সংরক্ষিত। অতিথি পর্যায়ে কেবল সর্বজনীন অ্যালবাম প্রদর্শিত হয়।'
              : 'Internal and member-only albums are restricted to approved active members. Only public albums are shown.'}
          </span>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {[
          { id: 'all', label: isBn ? 'সকল অ্যালবাম' : 'All Albums' },
          { id: 'annual', label: isBn ? 'বার্ষিক অনুষ্ঠান' : 'Annual Program' },
          { id: 'sports', label: isBn ? 'খেলাধুলা' : 'Sports' },
          { id: 'social', label: isBn ? 'সামাজিক কার্যক্রম' : 'Social Activities' },
        ].map(cat => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              activeCategory === cat.id
                ? 'bg-blue-700 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* 2-Column Album Grid */}
      {filteredAlbums.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center text-slate-400 border border-slate-200 text-xs font-semibold space-y-2">
          <ShieldCheck className="w-8 h-8 text-slate-300 mx-auto" />
          <p>{isBn ? 'আপনার অ্যাক্সেস অনুযায়ী কোনো অ্যালবাম পাওয়া যায়নি।' : 'No accessible albums available.'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          {filteredAlbums.map(album => {
            const vis = album.visibility || 'members';
            return (
              <div
                key={album.id}
                onClick={() => onSelectAlbum(album.id)}
                className="group bg-white rounded-2xl overflow-hidden border border-slate-200/90 shadow-xs hover:border-blue-400 hover:shadow-md transition cursor-pointer flex flex-col"
              >
                {/* Album Cover */}
                <div className="relative h-32 sm:h-40 w-full overflow-hidden bg-slate-900">
                  <img
                    src={album.coverImage}
                    alt={album.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent"></div>

                  {/* Photo Count Badge */}
                  <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-slate-900/80 backdrop-blur-xs text-white text-[10px] font-bold">
                    {album.photoCount} {isBn ? 'ছবি' : 'Photos'}
                  </span>

                  {/* Privacy / Visibility Tag */}
                  <span
                    className={`absolute top-2 left-2 px-2 py-0.5 rounded-md text-[9px] font-bold ${
                      vis === 'admin'
                        ? 'bg-purple-700 text-white'
                        : vis === 'members'
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {vis === 'admin'
                      ? (isBn ? 'অ্যাডমিন' : 'Admin')
                      : vis === 'members'
                      ? (isBn ? 'সদস্য' : 'Members')
                      : (isBn ? 'সর্বজনীন' : 'Public')}
                  </span>

                  {/* Year */}
                  <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-blue-600 text-white text-[10px] font-bold font-mono">
                    {album.year}
                  </span>
                </div>

                {/* Album Title */}
                <div className="p-3 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-xs sm:text-sm text-slate-900 leading-snug line-clamp-1 group-hover:text-blue-700 transition">
                      {isBn ? album.title : album.titleEn}
                    </h3>
                    <span className="text-[10px] text-slate-400 mt-0.5 block">
                      {album.category}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Album Modal */}
      {isCreateModalOpen && (
        <Modal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          title={isBn ? 'নতুন অ্যালবাম তৈরি' : 'Create New Album'}
          maxWidth="sm"
        >
          <form onSubmit={handleCreate} className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {isBn ? 'অ্যালবাম নাম *' : 'Album Title *'}
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                placeholder="বার্ষিক ফুটবল টুর্নামেন্ট ২০২৬"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {isBn ? 'কে দেখতে পারবে? (Privacy)' : 'Visibility / Access'}
              </label>
              <select
                value={newVisibility}
                onChange={e => setNewVisibility(e.target.value as NonNullable<Album['visibility']>)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
              >
                <option value="members">{isBn ? 'সক্রিয় সদস্যদের জন্য (Members Only)' : 'Active Members Only'}</option>
                <option value="admin">{isBn ? 'কেবল অ্যাডমিন/সম্পাদক (Admin Only)' : 'Admin & Secretary Only'}</option>
                <option value="public">{isBn ? 'সর্বজনীন (Public)' : 'Public'}</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {isBn ? 'ক্যাটাগরি' : 'Category'}
              </label>
              <select
                value={newCategory}
                onChange={e => setNewCategory(e.target.value as Album['category'])}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white"
              >
                <option value="Annual Program">Annual Program</option>
                <option value="Sports">Sports</option>
                <option value="Social Activities">Social Activities</option>
                <option value="Meetings">Meetings</option>
                <option value="Miscellaneous">Miscellaneous</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {isBn ? 'বছর' : 'Year'}
              </label>
              <input
                type="text"
                value={newYear}
                onChange={e => setNewYear(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {isBn ? 'কভার ছবির লিংক (https:// URL)' : 'Cover Image URL (https://)'}
              </label>
              <input
                type="url"
                value={newCover}
                onChange={e => setNewCover(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
              />
              {coverError && <p className="text-[11px] text-rose-600 mt-1 font-medium">{coverError}</p>}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-blue-700 text-white font-bold rounded-xl"
              >
                {isBn ? 'তৈরি করুন' : 'Create'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
