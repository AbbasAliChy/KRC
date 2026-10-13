import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { FinancialTransaction, TransactionType } from '../../types';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';

interface AddTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (tx: Omit<FinancialTransaction, 'id'>) => void;
}

export const AddTransactionModal: React.FC<AddTransactionModalProps> = ({
  isOpen,
  onClose,
  onSave,
}) => {
  const { language } = useLanguage();
  const { currentUser } = useAuth();
  const isBn = language === 'bn';

  const [formData, setFormData] = useState({
    type: 'income' as TransactionType,
    category: 'সদস্য চাঁদা',
    categoryEn: 'Membership Fee',
    amount: '',
    description: '',
    descriptionEn: '',
    receiptNo: `REC-${Date.now().toString().slice(-4)}`,
  });

  const incomeCategories = [
    { bn: 'সদস্য চাঁদা', en: 'Membership Fee' },
    { bn: 'অনুদান', en: 'Donation' },
    { bn: 'অনুষ্ঠান ফান্ড', en: 'Event Fund' },
    { bn: 'অন্যান্য আয়', en: 'Other Income' },
  ];

  const expenseCategories = [
    { bn: 'সামাজিক সহায়তা ও ত্রাণ', en: 'Social Relief' },
    { bn: 'অনুষ্ঠান ও খেলাধুলা', en: 'Event & Sports' },
    { bn: 'অফিস ব্যয় ও বিদ্যুৎ', en: 'Office & Utilities' },
    { bn: 'স্টেশনারি ও মুদ্রণ', en: 'Stationery' },
    { bn: 'অন্যান্য ব্যয়', en: 'Other Expense' },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(formData.amount);
    if (isNaN(numAmount) || numAmount <= 0) return;

    onSave({
      type: formData.type,
      category: formData.category,
      categoryEn: formData.categoryEn,
      amount: numAmount,
      description: formData.description,
      descriptionEn: formData.descriptionEn || formData.description,
      receiptNo: formData.receiptNo,
      date: 'আজ, ২০২৬',
      dateEn: 'Today, 2026',
      recordedBy: currentUser ? `${currentUser.fullName} (${currentUser.designation || 'কোষাধ্যক্ষ'})` : 'কোষাধ্যক্ষ',
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isBn ? 'নতুন আর্থিক লেনদেন লিপিবদ্ধ করুন' : 'Add Financial Transaction'}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {isBn ? 'লেনদেনের ধরন *' : 'Transaction Type *'}
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setFormData({
                  ...formData,
                  type: 'income',
                  category: incomeCategories[0].bn,
                  categoryEn: incomeCategories[0].en,
                  receiptNo: `REC-${Date.now().toString().slice(-4)}`,
                });
              }}
              className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                formData.type === 'income'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-400 shadow-xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              <span>+ {isBn ? 'আয় (Income)' : 'Income'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFormData({
                  ...formData,
                  type: 'expense',
                  category: expenseCategories[0].bn,
                  categoryEn: expenseCategories[0].en,
                  receiptNo: `VOU-${Date.now().toString().slice(-4)}`,
                });
              }}
              className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                formData.type === 'expense'
                  ? 'bg-rose-50 text-rose-800 border-rose-400 shadow-xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              <span>- {isBn ? 'ব্যয় (Expense)' : 'Expense'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isBn ? 'খাত / ক্যাটাগরি *' : 'Category *'}
            </label>
            <select
              value={formData.category}
              onChange={e => {
                const selected = (formData.type === 'income' ? incomeCategories : expenseCategories).find(
                  c => c.bn === e.target.value
                );
                setFormData({
                  ...formData,
                  category: e.target.value,
                  categoryEn: selected?.en || e.target.value,
                });
              }}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white"
            >
              {(formData.type === 'income' ? incomeCategories : expenseCategories).map(cat => (
                <option key={cat.bn} value={cat.bn}>
                  {cat.bn} ({cat.en})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {isBn ? 'পরিমাণ (টাকা ৳) *' : 'Amount (BDT ৳) *'}
            </label>
            <input
              type="number"
              required
              min="1"
              step="any"
              value={formData.amount}
              onChange={e => setFormData({ ...formData, amount: e.target.value })}
              placeholder="5000"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-mono font-bold"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isBn ? 'বিবরণ / উদ্দেশ্য *' : 'Description / Remarks *'}
          </label>
          <input
            type="text"
            required
            value={formData.description}
            onChange={e => setFormData({ ...formData, description: e.target.value })}
            placeholder={isBn ? 'যেমন: ২০ জন সদস্যের মাসিক চাঁদা গ্রহণ' : 'e.g. Monthly dues for 20 members'}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isBn ? 'ভাউচার / রসিদ নম্বর' : 'Receipt / Voucher No'}
          </label>
          <input
            type="text"
            value={formData.receiptNo}
            onChange={e => setFormData({ ...formData, receiptNo: e.target.value })}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-mono"
          />
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
          >
            {isBn ? 'বাতিল' : 'Cancel'}
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-xl shadow-xs transition"
          >
            {isBn ? 'সংরক্ষণ করুন' : 'Record Transaction'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
