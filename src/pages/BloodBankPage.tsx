import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { BloodDonor } from '../types';
import { dataService } from '../services/dataService';
import { getFriendlyErrorMessage } from '../lib/firebase';
import {
  Phone,
  MapPin,
  Search,
  Plus,
  CheckCircle2,
  AlertCircle,
  X,
  Droplet,
  Lock,
} from 'lucide-react';

const BLOOD_GROUPS = ['সবগুলো', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
const VALID_BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

interface BloodBankPageProps {
  onNavigateLogin?: () => void;
}

export const BloodBankPage: React.FC<BloodBankPageProps> = ({ onNavigateLogin }) => {
  const { language } = useLanguage();
  const { currentUser, firebaseUser, isAuthenticated, hasPermission } = useAuth();
  const isBn = language === 'bn';

  const [donors, setDonors] = useState<BloodDonor[]>([]);
  const [selectedGroup, setSelectedGroup] = useState('সবগুলো');
  const [searchQuery, setSearchQuery] = useState('');
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Form states
  const [name, setName] = useState(currentUser?.fullName || '');
  const [bloodGroup, setBloodGroup] = useState(
    currentUser?.bloodGroup && VALID_BLOOD_GROUPS.includes(currentUser.bloodGroup)
      ? currentUser.bloodGroup
      : ''
  );
  const [phone, setPhone] = useState(currentUser?.mobile || '');
  const [location, setLocation] = useState(currentUser?.address || 'কাঞ্চনা, সাতকানিয়া');
  const [lastDonated, setLastDonated] = useState('');

  useEffect(() => {
    if (currentUser) {
      setName(prev => prev || currentUser.fullName);
      setPhone(prev => prev || currentUser.mobile);
      setLocation(prev => (prev === 'কাঞ্চনা, সাতকানিয়া' && currentUser.address ? currentUser.address : prev));
      if (currentUser.bloodGroup && VALID_BLOOD_GROUPS.includes(currentUser.bloodGroup)) {
        setBloodGroup(prev => prev || currentUser.bloodGroup || '');
      }
    }
  }, [currentUser]);

  useEffect(() => {
    if (!isAuthenticated || !firebaseUser) {
      setDonors([]);
      return;
    }
    setDonors(dataService.getBloodDonors());
    dataService.fetchBloodDonors(firebaseUser.uid, currentUser?.role).then(updated => {
      setDonors(updated);
    });
  }, [isAuthenticated, firebaseUser, currentUser?.role]);

  const handleOpenRegister = () => {
    setErrorMessage('');
    if (!isAuthenticated || !firebaseUser) {
      setErrorMessage(
        isBn
          ? 'রক্তদাতা হিসেবে নিবন্ধন করতে অনুগ্রহ করে আগে লগইন করুন।'
          : 'Please sign in first to register as a blood donor.'
      );
      return;
    }
    setIsRegisterModalOpen(true);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (!name.trim() || phone.trim().length < 6) {
      setErrorMessage(
        isBn ? 'সঠিক নাম এবং কমপক্ষে ৬ সংখ্যার মোবাইল নম্বর দিন।' : 'Enter a valid name and phone number.'
      );
      return;
    }
    if (!VALID_BLOOD_GROUPS.includes(bloodGroup)) {
      setErrorMessage(isBn ? 'অনুগ্রহ করে রক্তের গ্রুপ নির্বাচন করুন।' : 'Please select a valid blood group.');
      return;
    }

    try {
      const newDonor = await dataService.registerBloodDonor({
        name: name.trim(),
        bloodGroup,
        phone: phone.trim(),
        location: location.trim() || 'কাঞ্চনা, সাতকানিয়া',
        lastDonated: lastDonated.trim() || undefined,
        isAvailable: true,
        memberId: currentUser?.memberId,
      });

      setDonors(prev => [newDonor, ...prev.filter(d => d.id !== newDonor.id)]);
      setIsRegisterModalOpen(false);
      setSuccessMessage(
        isBn ? 'রক্তদাতা তালিকায় আপনাকে সফলভাবে যুক্ত করা হয়েছে।' : 'Registered successfully as a blood donor.'
      );
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err: unknown) {
      setErrorMessage(
        getFriendlyErrorMessage(err, isBn ? 'রক্তদাতা নিবন্ধন ব্যর্থ হয়েছে।' : 'Donor registration failed.', isBn)
      );
    }
  };

  const handleToggleAvailability = async (id: string) => {
    setErrorMessage('');
    try {
      const updated = await dataService.toggleDonorAvailability(id, currentUser?.role, firebaseUser?.uid);
      setDonors(prev => prev.map(d => (d.id === id ? updated : d)));
    } catch (e: unknown) {
      setErrorMessage(
        getFriendlyErrorMessage(e, isBn ? 'স্ট্যাটাস পরিবর্তন ব্যর্থ হয়েছে।' : 'Status update failed.', isBn)
      );
    }
  };

  const filteredDonors = donors.filter(donor => {
    const matchesGroup = selectedGroup === 'সবগুলো' || donor.bloodGroup === selectedGroup;
    const matchesSearch =
      donor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      donor.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      donor.phone.includes(searchQuery);
    return matchesGroup && matchesSearch;
  });

  return (
    <div className="space-y-5 pb-20 px-3 sm:px-0 animate-in fade-in duration-150">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-rose-900 via-rose-800 to-red-950 text-white p-5 rounded-3xl shadow-md border border-rose-700/50 space-y-2">
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white text-rose-950 text-[10px] font-black uppercase tracking-wider shadow-xs">
            <Droplet className="w-3.5 h-3.5 text-rose-600 fill-rose-600" />
            <span>{isBn ? 'কাঞ্চনা ব্লাড ব্যাংক ও জরুরি সেবা' : 'Emergency Blood Network'}</span>
          </div>
          <span className="text-[11px] text-rose-200 font-mono bg-rose-950/40 px-2 py-0.5 rounded-full">
            {donors.filter(d => d.isAvailable).length} {isBn ? 'জন প্রস্তুত' : 'Ready'}
          </span>
        </div>

        <h2 className="text-xl font-black text-white tracking-tight">
          {isBn ? 'জরুরি রক্তদাতা ডিরেক্টরি' : 'Emergency Blood Donors'}
        </h2>
        <p className="text-xs text-rose-100 leading-relaxed">
          {isBn
            ? 'কাঞ্চনা, রসুলপুর, দেওয়ানহাট ও পার্শ্ববর্তী সাতকানিয়া এলাকার জরুরি মুমূর্ষু রোগীর প্রয়োজনে রক্তদাতার সাথে যোগাযোগ করুন।'
            : 'Find voluntary blood donors instantly in Kanchana and surrounding areas.'}
        </p>

        <div className="pt-1 flex flex-wrap gap-2">
          <button
            onClick={handleOpenRegister}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-rose-900 font-bold text-xs shadow-md transition cursor-pointer"
          >
            <Plus className="w-4 h-4 text-rose-700" />
            <span>{isBn ? 'আমি রক্তদান করতে চাই (নিবন্ধন)' : 'Join as Blood Donor'}</span>
          </button>
        </div>
      </div>

      {/* Inline Error Banner */}
      {errorMessage && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="font-semibold">{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage('')} className="text-rose-400 hover:text-rose-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Success Notification */}
      {successMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">{successMessage}</span>
        </div>
      )}

      {!isAuthenticated ? (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-700 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-black text-slate-900">
            {isBn ? 'রক্তদাতা তথ্য সুরক্ষিত' : 'Protected Blood Donor Directory'}
          </h3>
          <p className="text-xs text-slate-600 max-w-xs mx-auto leading-relaxed">
            {isBn
              ? 'রক্তদাতাদের ব্যক্তিগত মোবাইল নম্বর ও গোপনীয়তা রক্ষার্থে ডিরেক্টরি দেখতে ও রক্তদাতা হিসেবে যুক্ত হতে অনুগ্রহ করে লগইন করুন।'
              : 'To protect donor phone privacy, please sign in to view donors or register as a blood donor.'}
          </p>
          {onNavigateLogin && (
            <button
              onClick={onNavigateLogin}
              className="px-5 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold transition cursor-pointer shadow-xs"
            >
              {isBn ? 'লগইন করুন' : 'Sign In'}
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Blood Group Filter Badges */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-500 block">
              {isBn ? 'রক্তের গ্রুপ নির্বাচন করুন:' : 'Filter by Blood Group:'}
            </span>
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {BLOOD_GROUPS.map(group => (
                <button
                  key={group}
                  onClick={() => setSelectedGroup(group)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black shrink-0 transition cursor-pointer shadow-2xs ${
                    selectedGroup === group
                      ? 'bg-rose-700 text-white shadow-xs'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
                  }`}
                >
                  {group}
                </button>
              ))}
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={isBn ? 'নাম, এলাকা (যেমন: রসুলপুর) বা নম্বর দিয়ে খুঁজুন...' : 'Search by donor name, area, or phone...'}
              className="w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-rose-500 focus:outline-hidden shadow-2xs"
            />
          </div>

          {/* Donors Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredDonors.map(donor => {
              const canToggle =
                hasPermission(['super_admin', 'admin']) ||
                Boolean(firebaseUser?.uid && donor.ownerUid === firebaseUser.uid);

              return (
                <div
                  key={donor.id}
                  className={`p-4 rounded-2xl border transition shadow-xs bg-white ${
                    donor.isAvailable ? 'border-rose-200/90 hover:border-rose-400' : 'border-slate-200 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-sm shrink-0 shadow-xs ${
                          donor.isAvailable ? 'bg-rose-600 text-white' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {donor.bloodGroup}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-slate-900 text-sm truncate">{donor.name}</h3>
                        <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate">{donor.location}</span>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        donor.isAvailable
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {donor.isAvailable ? (isBn ? 'প্রস্তুত' : 'Available') : (isBn ? 'সম্প্রতি দান করেছেন' : 'Unavailable')}
                    </span>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-[10px] text-slate-400">
                      {donor.lastDonated ? (isBn ? `শেষ দান: ${donor.lastDonated}` : `Last: ${donor.lastDonated}`) : ''}
                    </span>

                    <div className="flex items-center gap-2">
                      <a
                        href={`tel:${donor.phone}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition"
                      >
                        <Phone className="w-3 h-3" />
                        <span>{isBn ? 'কল করুন' : 'Call'}</span>
                      </a>

                      {canToggle && (
                        <button
                          onClick={() => handleToggleAvailability(donor.id)}
                          className="p-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 text-[10px] cursor-pointer"
                          title={isBn ? 'স্ট্যাটাস পরিবর্তন' : 'Toggle status'}
                        >
                          🔄
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {filteredDonors.length === 0 && (
              <div className="col-span-full py-12 text-center text-slate-400 space-y-2">
                <Droplet className="w-10 h-10 mx-auto text-slate-300" />
                <p className="text-xs font-semibold">
                  {isBn ? 'এই গ্রুপে কোনো রক্তদাতা পাওয়া যায়নি।' : 'No blood donors found for this filter.'}
                </p>
              </div>
            )}
          </div>
        </>
      )}

      {/* Register Modal */}
      {isRegisterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-xl bg-rose-100 text-rose-700">
                  <Droplet className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  {isBn ? 'স্বেচ্ছায় রক্তদাতা হিসেবে নিবন্ধন' : 'Register as Blood Donor'}
                </h3>
              </div>
              <button
                onClick={() => setIsRegisterModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRegister} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {isBn ? 'পূর্ণ নাম' : 'Full Name'}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {isBn ? 'রক্তের গ্রুপ' : 'Blood Group'}
                  </label>
                  <select
                    required
                    value={bloodGroup}
                    onChange={e => setBloodGroup(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold text-rose-700 bg-white"
                  >
                    <option value="">{isBn ? 'নির্বাচন করুন' : 'Select Group'}</option>
                    {VALID_BLOOD_GROUPS.map(g => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {isBn ? 'মোবাইল নম্বর' : 'Mobile Phone'}
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="018xx-xxxxxx"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {isBn ? 'গ্রাম / এলাকা (কাঞ্চনা ও সাতকানিয়া)' : 'Village / Location'}
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={e => setLocation(e.target.value)}
                  placeholder="যেমন: রসুলপুর, কাঞ্চনা"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  {isBn ? 'সর্বশেষ রক্তদানের তারিখ (ঐচ্ছিক)' : 'Last Donation Date (Optional)'}
                </label>
                <input
                  type="text"
                  value={lastDonated}
                  onChange={e => setLastDonated(e.target.value)}
                  placeholder="যেমন: জানুয়ারি, ২০২৬"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-rose-500 focus:outline-hidden"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsRegisterModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-bold shadow-md cursor-pointer"
                >
                  {isBn ? 'নিবন্ধন নিশ্চিত করুন' : 'Confirm Registration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
