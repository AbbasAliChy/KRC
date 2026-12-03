import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { ClubDocument } from '../types';
import { isValidHttpUrl } from '../services/dataService';
import { FileText, Download, CheckCircle2 } from 'lucide-react';

interface DocumentsPageProps {
  documents: ClubDocument[];
}

export const DocumentsPage: React.FC<DocumentsPageProps> = ({ documents }) => {
  const { language } = useLanguage();
  const isBn = language === 'bn';
  const [downloadStatus, setDownloadStatus] = useState('');

  const handleDownload = (doc: ClubDocument) => {
    if (doc.downloadUrl && isValidHttpUrl(doc.downloadUrl)) {
      const link = document.createElement('a');
      link.href = doc.downloadUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.download = doc.titleEn || doc.id;
      link.click();
    } else {
      const content = [
        'কাঞ্চনা রেনেসাঁ ক্লাব (Kanchana Renaissance Club)',
        `নথির নাম: ${doc.title}`,
        `Document Title: ${doc.titleEn}`,
        `Category: ${doc.category}`,
        `Date: ${doc.uploadedDate}`,
        '',
        'এই নথিটি ক্লাব পোর্টাল থেকে ডাউনলোড করা হয়েছে। মূল স্বাক্ষরিত অনুলিপির জন্য ক্লাব দপ্তর সম্পাদকের সাথে যোগাযোগ করুন।',
      ].join('\n');
      const blob = new Blob(['\uFEFF' + content], { type: 'text/plain;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${doc.id}_summary.txt`;
      link.click();
      URL.revokeObjectURL(url);
    }

    setDownloadStatus(
      isBn ? `${doc.title} সফলভাবে ডাউনলোড হয়েছে।` : `${doc.titleEn} downloaded.`
    );
    setTimeout(() => setDownloadStatus(''), 3000);
  };

  return (
    <div className="space-y-4 pb-20 px-3 sm:px-0 animate-in fade-in duration-150">
      <div>
        <h2 className="text-lg font-black text-slate-900 tracking-tight">
          {isBn ? 'নথিপত্র ও গঠনতন্ত্র' : 'Documents & Bylaws'}
        </h2>
        <p className="text-xs text-slate-500">
          {isBn ? 'ক্লাবের অফিসিয়াল গঠনতন্ত্র, নিয়মাবলী ও নিরীক্ষিত প্রতিবেদন' : 'Official constitutional archives'}
        </p>
      </div>

      {downloadStatus && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{downloadStatus}</span>
        </div>
      )}

      <div className="space-y-2.5">
        {documents.length === 0 ? (
          <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center text-xs text-slate-400">
            {isBn ? 'কোনো নথিপত্র পাওয়া যায়নি।' : 'No documents found.'}
          </div>
        ) : (
          documents.map(doc => (
            <div
              key={doc.id}
              className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-xs flex items-center justify-between gap-3 hover:border-blue-300 transition"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="p-3 rounded-2xl bg-rose-50 text-rose-700 shrink-0 border border-rose-100">
                  <FileText className="w-6 h-6" />
                </div>

                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    {doc.category}
                  </span>
                  <h3 className="font-bold text-xs sm:text-sm text-slate-900 leading-snug truncate">
                    {isBn ? doc.title : doc.titleEn}
                  </h3>
                  <span className="text-[11px] text-slate-400 font-mono mt-0.5 block">
                    {doc.fileSize} • {doc.uploadedDate}
                  </span>
                </div>
              </div>

              <button
                onClick={() => handleDownload(doc)}
                className="p-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer shadow-xs"
                title="Download Document"
              >
                <Download className="w-4 h-4" />
                <span className="text-xs hidden sm:inline">{isBn ? 'ডাউনলোড' : 'Download'}</span>
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
