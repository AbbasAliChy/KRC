import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { CommitteeTerm } from '../types';
import { MemberAvatar } from '../components/common/MemberAvatar';
import { Phone, Users2, History, ChevronRight, ChevronDown } from 'lucide-react';

interface CommitteePageProps {
  terms: CommitteeTerm[];
  onSelectMember: (memberId: string) => void;
}

export const CommitteePage: React.FC<CommitteePageProps> = ({ terms, onSelectMember }) => {
  const { language } = useLanguage();
  const isBn = language === 'bn';

  const currentTerm = terms.find(t => t.isCurrent) || terms[0];
  const formerTerms = terms.filter(t => !t.isCurrent);

  const [expandedFormerTerm, setExpandedFormerTerm] = useState<string | null>(null);

  const toggleFormerTerm = (term: string) => {
    setExpandedFormerTerm(expandedFormerTerm === term ? null : term);
  };

  return (
    <div className="space-y-6 pb-20 px-1 sm:px-0 animate-in fade-in duration-150">
      {/* Current Committee Header Banner */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white p-5 rounded-3xl shadow-md border border-blue-800 space-y-1">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold border border-emerald-400/30">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
          <span>{isBn ? 'বর্তমান কার্যকরী পরিষদ' : 'Active Tenure'}</span>
        </div>
        <h2 className="text-xl font-black tracking-tight text-white">
          {isBn ? currentTerm?.title || 'কার্যনির্বাহী পরিষদ (২০২৬–২০২৮)' : currentTerm?.titleEn || 'Executive Committee (2026-2028)'}
        </h2>
        <p className="text-xs text-blue-200">
          {isBn
            ? 'কাঞ্চনা রেনেসাঁ ক্লাবের সার্বিক পরিচালনা ও উন্নয়ন কমিটি'
            : 'Executive body responsible for club administration'}
        </p>
      </div>

      {/* Current Committee Members List */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
          {isBn ? 'কমিটি সদস্যবৃন্দ' : 'Committee Members'}
        </h3>

        {currentTerm && currentTerm.members && currentTerm.members.length > 0 ? (
          <div className="space-y-2.5">
            {currentTerm.members.map(member => (
              <div
                key={member.id}
                className="bg-white rounded-2xl p-3.5 border border-slate-200/90 shadow-xs hover:border-blue-400 hover:shadow-sm transition flex items-center justify-between gap-3"
              >
                <div
                  onClick={() => onSelectMember(member.memberId)}
                  className="flex items-center gap-3.5 min-w-0 cursor-pointer flex-1"
                >
                  <div className="relative w-14 h-14 rounded-full overflow-hidden shrink-0 border-2 border-blue-600/40 bg-slate-800 shadow-xs">
                    <MemberAvatar
                      src={member.avatarUrl}
                      name={member.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="min-w-0">
                    <span className="text-[11px] font-black text-blue-700 uppercase tracking-wider block">
                      {isBn ? member.position : member.positionEn}
                    </span>
                    <h4 className="font-bold text-sm text-slate-900 truncate">
                      {isBn ? member.name : member.nameEn}
                    </h4>
                    <span className="text-xs text-slate-400 font-mono">{member.memberId}</span>
                  </div>
                </div>

                {member.phone && (
                  <a
                    href={`tel:${member.phone}`}
                    className="p-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 transition cursor-pointer shrink-0 shadow-xs"
                    title={`${isBn ? 'কল করুন' : 'Call'} ${member.phone}`}
                    aria-label="Call"
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-6 text-center border border-slate-200/90 shadow-xs space-y-2">
            <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 mx-auto flex items-center justify-center">
              <Users2 className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-slate-800">
              {isBn ? 'কার্যনির্বাহী কমিটি তালিকা সংকলনাধীন' : 'Committee under preparation'}
            </h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
              {isBn
                ? 'কাঞ্চনা রেনেসাঁ ক্লাবের ২০২৬–২০২৮ মেয়াদের পূর্ণাঙ্গ কার্যনির্বাহী পরিষদ তালিকা চূড়ান্ত অনুমোদনের পর এখানে আনুষ্ঠানিকভাবে প্রকাশিত হবে।'
                : 'The official full executive committee will be published here upon final authorization.'}
            </p>
          </div>
        )}
      </div>

      {/* Former Committees Historical Section */}
      {formerTerms.length > 0 && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center gap-2 px-1">
            <History className="w-4 h-4 text-slate-500" />
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {isBn ? 'পূর্ববর্তী কমিটির ইতিহাস' : 'Former Committees'}
            </h3>
          </div>

          <div className="space-y-2">
            {formerTerms.map(term => {
              const isExpanded = expandedFormerTerm === term.term;

              return (
                <div
                  key={term.term}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs transition"
                >
                  <button
                    onClick={() => toggleFormerTerm(term.term)}
                    className="w-full p-4 flex items-center justify-between text-left hover:bg-slate-50 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-xl bg-slate-100 text-slate-600">
                        <Users2 className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="font-bold text-xs sm:text-sm text-slate-900">
                          {isBn ? term.title : term.titleEn}
                        </h4>
                        <span className="text-[11px] text-slate-500 font-mono">{term.term}</span>
                      </div>
                    </div>

                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="p-4 bg-slate-50 border-t border-slate-100 space-y-2 text-xs">
                      {term.members.map(m => (
                        <div
                          key={m.id}
                          onClick={() => onSelectMember(m.memberId)}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-slate-200/80 hover:border-blue-400 transition cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5">
                            <MemberAvatar src={m.avatarUrl} name={m.name} className="w-8 h-8 rounded-full object-cover text-xs" />
                            <div>
                              <span className="font-bold text-slate-800">{isBn ? m.name : m.nameEn}</span>
                              <span className="text-slate-400 text-[10px] block font-mono">{m.memberId}</span>
                            </div>
                          </div>
                          <span className="text-blue-700 font-semibold">{isBn ? m.position : m.positionEn}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
