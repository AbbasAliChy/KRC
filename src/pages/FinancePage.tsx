import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { FinancialSummary, FinancialTransaction } from '../types';
import { dataService } from '../services/dataService';
import { AddTransactionModal } from '../components/forms/AddTransactionModal';
import {
  CircleDollarSign,
  TrendingUp,
  TrendingDown,
  Wallet,
  Receipt,
  Plus,
  Lock,
  ShieldCheck,
  Calendar,
  FileSpreadsheet,
} from 'lucide-react';

interface FinancePageProps {
  summary: FinancialSummary;
  transactions: FinancialTransaction[];
  onAddTransaction: (tx: Omit<FinancialTransaction, 'id'>) => void;
}

export const FinancePage: React.FC<FinancePageProps> = ({
  summary,
  transactions,
  onAddTransaction,
}) => {
  const { language } = useLanguage();
  const { hasPermission, loginAsDemoUser, isDemoMode, currentRole } = useAuth();
  const isBn = language === 'bn';

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState(summary.period);

  const canAccessFinance = hasPermission(['super_admin', 'admin', 'treasurer']);

  if (!canAccessFinance) {
    return (
      <div className="py-12 px-4 text-center max-w-sm mx-auto space-y-4">
        <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto shadow-inner">
          <Lock className="w-8 h-8" />
        </div>

        <div className="space-y-1.5">
          <h2 className="text-lg font-black text-slate-900">
            {isBn ? 'আর্থিক হিসাব সংরক্ষিত' : 'Restricted Access'}
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {isBn
              ? 'ক্লাবের গঠনতন্ত্র ও বিধিমালা অনুযায়ী আর্থিক হিসাব বিবরণী কেবলমাত্র কোষাধ্যক্ষ, সভাপতি ও অনুমোদিত পরিচালনা পর্ষদের জন্য উন্মুক্ত।'
              : 'Financial records are restricted to the Treasurer and executive board members.'}
          </p>
        </div>

        {isDemoMode ? (
          <div className="p-3 bg-blue-50 rounded-2xl border border-blue-200 text-xs text-blue-900 space-y-2">
            <p className="font-semibold">
              {isBn ? 'স্যান্ডবক্স ডেমো মোডে পরীক্ষার জন্য:' : 'Sandbox Demo Mode Testing:'}
            </p>
            <button
              onClick={() => loginAsDemoUser('treasurer')}
              className="w-full py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl transition cursor-pointer shadow-xs"
            >
              💰 {isBn ? 'কোষাধ্যক্ষ (Treasurer) হিসেবে প্রবেশ করুন' : 'Test as Treasurer'}
            </button>
          </div>
        ) : (
          <div className="p-3 bg-slate-100 rounded-2xl border border-slate-200 text-xs text-slate-700">
            <span className="font-semibold block text-slate-900">🔒 {isBn ? 'লাইভ প্রোডাকশন মোড' : 'Live Production Mode'}</span>
            <span>{isBn ? 'আর্থিক তথ্য দেখতে অনুমোদিত কোষাধ্যক্ষ বা অ্যাডমিন অ্যাকাউন্ট প্রয়োজন।' : 'Requires authorized Treasurer or Admin credentials.'}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-20 px-3 sm:px-0 animate-in fade-in duration-150">
      {/* Top Header & Period Selector (Matches Prototype Screen 13) */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <h2 className="text-lg font-black text-slate-900 tracking-tight">
              {isBn ? 'আর্থিক সারসংক্ষেপ' : 'Finance Dashboard'}
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
              {isBn ? 'অডিট ভেরিফাইড' : 'Audited'}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            {isBn ? 'ক্লাব তহবিল, চাঁদা ও উন্নয়ন ব্যয়ের হিসাব' : 'Funds, dues & expenditure statements'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const csv = dataService.exportTransactionsToCSV(currentRole);
              const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `krc_finance_${new Date().toISOString().slice(0, 10)}.csv`;
              a.click();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs font-bold transition shadow-2xs cursor-pointer"
            title={isBn ? 'এক্সেল বা সিএসভি ডাউনলোড' : 'Download Excel/CSV'}
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span className="hidden sm:inline">{isBn ? 'এক্সেল ডাউনলোড' : 'Export CSV'}</span>
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold transition shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'নতুন এন্ট্রি' : 'Add Entry'}</span>
          </button>
        </div>
      </div>

      {/* Month Selector Dropdown (Matches Prototype Screen 13) */}
      <div className="flex items-center justify-between bg-white p-3 rounded-2xl border border-slate-200/90 shadow-xs">
        <span className="text-xs font-bold text-slate-500">
          {isBn ? 'হিসাব কাল:' : 'Period:'}
        </span>
        <select
          value={selectedPeriod}
          onChange={e => setSelectedPeriod(e.target.value)}
          className="px-3 py-1 text-xs font-bold text-blue-800 bg-slate-100 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600 focus:outline-hidden cursor-pointer"
        >
          <option value="আগস্ট, ২০২৬">আগস্ট, ২০২৬ (চলতি মাস)</option>
          <option value="জুলাই, ২০২৬">জুলাই, ২০২৬</option>
          <option value="২০২৬ অর্থবছর">২০২৬ অর্থবছর (সার্বিক)</option>
        </select>
      </div>

      {/* 3 Summary Stat Cards (Matches Prototype Screen 13: মোট আয়, মোট ব্যয়, অবশিষ্ট) */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {/* Total Income */}
        <div className="bg-emerald-50/70 border border-emerald-200/90 rounded-2xl p-3 text-center shadow-xs">
          <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-emerald-800 uppercase tracking-wider mb-1">
            <TrendingUp className="w-3 h-3 text-emerald-600" />
            <span>{isBn ? 'মোট আয়' : 'Income'}</span>
          </div>
          <span className="text-sm sm:text-base font-black text-emerald-950 font-mono block">
            ৳ {summary.totalIncome.toLocaleString()}
          </span>
        </div>

        {/* Total Expense */}
        <div className="bg-rose-50/70 border border-rose-200/90 rounded-2xl p-3 text-center shadow-xs">
          <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-rose-800 uppercase tracking-wider mb-1">
            <TrendingDown className="w-3 h-3 text-rose-600" />
            <span>{isBn ? 'মোট ব্যয়' : 'Expense'}</span>
          </div>
          <span className="text-sm sm:text-base font-black text-rose-950 font-mono block">
            ৳ {summary.totalExpense.toLocaleString()}
          </span>
        </div>

        {/* Net Balance */}
        <div className="bg-blue-50/70 border border-blue-200/90 rounded-2xl p-3 text-center shadow-xs">
          <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-blue-800 uppercase tracking-wider mb-1">
            <Wallet className="w-3 h-3 text-blue-600" />
            <span>{isBn ? 'অবশিষ্ট তহবিল' : 'Balance'}</span>
          </div>
          <span className="text-sm sm:text-base font-black text-blue-950 font-mono block">
            ৳ {summary.balance.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Income & Expense Breakdown Categories (Matches Prototype Screen 13) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Income Categories */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-xs font-bold text-emerald-800 flex items-center gap-1.5 uppercase tracking-wider">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <span>{isBn ? 'আয়ের খাতসমূহ' : 'Income Sources'}</span>
            </h3>
            <span className="text-xs font-mono font-bold text-slate-700">
              ৳ {summary.totalIncome.toLocaleString()}
            </span>
          </div>

          <div className="space-y-2">
            {summary.incomeCategories.map((cat, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs">
                <span className="text-slate-600">{isBn ? cat.category : cat.categoryEn}</span>
                <span className="font-mono font-bold text-emerald-700">
                  ৳ {cat.amount.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Expense Categories */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-xs font-bold text-rose-800 flex items-center gap-1.5 uppercase tracking-wider">
              <TrendingDown className="w-4 h-4 text-rose-600" />
              <span>{isBn ? 'ব্যয়ের খাতসমূহ' : 'Expense Allocations'}</span>
            </h3>
            <span className="text-xs font-mono font-bold text-slate-700">
              ৳ {summary.totalExpense.toLocaleString()}
            </span>
          </div>

          <div className="space-y-2">
            {summary.expenseCategories.map((cat, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs">
                <span className="text-slate-600">{isBn ? cat.category : cat.categoryEn}</span>
                <span className="font-mono font-bold text-rose-700">
                  ৳ {cat.amount.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Transactions Ledger */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-xs space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
            <Receipt className="w-4 h-4 text-slate-400" />
            <span>{isBn ? 'সাম্প্রতিক লেনদেন খতিয়ান' : 'Recent Transactions'}</span>
          </h3>
          <span className="text-xs text-slate-400 font-mono">
            {transactions.length} {isBn ? 'টি এন্ট্রি' : 'Entries'}
          </span>
        </div>

        <div className="space-y-2.5">
          {transactions.map(tx => (
            <div
              key={tx.id}
              className="p-3 rounded-xl bg-slate-50/70 border border-slate-100 flex items-center justify-between gap-3 text-xs"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`font-bold px-1.5 py-0.2 rounded-md text-[10px] ${
                      tx.type === 'income'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {isBn ? tx.category : tx.categoryEn}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">{tx.receiptNo}</span>
                </div>

                <p className="font-semibold text-slate-800 truncate">{tx.description}</p>
                <span className="text-[10px] text-slate-400 font-mono block">
                  {isBn ? tx.date : tx.dateEn} • {tx.recordedBy}
                </span>
              </div>

              <div className="text-right shrink-0">
                <span
                  className={`font-mono font-black text-sm ${
                    tx.type === 'income' ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {tx.type === 'income' ? '+' : '-'} ৳ {tx.amount.toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <AddTransactionModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSave={onAddTransaction}
      />
    </div>
  );
};
