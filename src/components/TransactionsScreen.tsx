import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Printer,
  Trash2,
  X,
  FileText,
  Plus,
  Clock,
  Phone,
  MapPin,
} from 'lucide-react';
import { ShopSettings, Transaction } from '../types/shop';
import {
  formatBDT,
  formatDisplayDateKey,
  formatRegistryDateTime,
  toBengaliDigits,
  toLocalDateKey,
} from '../utils/format';

interface TransactionsScreenProps {
  settings: ShopSettings;
  transactions: Transaction[];
  onMarkPaid: (txId: string) => void;
  onMarkReceiptPrinted: (txId: string) => void;
  onDeleteTransaction: (txId: string) => void;
  onOpenNewBill: () => void;
}

export const TransactionsScreen: React.FC<TransactionsScreenProps> = ({
  settings,
  transactions,
  onMarkPaid,
  onMarkReceiptPrinted,
  onDeleteTransaction,
  onOpenNewBill,
}) => {
  const [search, setSearch] = useState('');
  const [selectedDate, setSelectedDate] = useState<string>(() => toLocalDateKey(new Date()));
  const [showAllDates, setShowAllDates] = useState<boolean>(false);
  const [selectedTxId, setSelectedTxId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const dateInputRef = useRef<HTMLInputElement | null>(null);

  const selectedTx = useMemo(
    () => transactions.find((t) => t.id === selectedTxId) || null,
    [transactions, selectedTxId]
  );

  // Filter by selected date (unless user switches to all dates) and smart search query
  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (!showAllDates && selectedDate) {
        const txDateKey = toLocalDateKey(tx.createdAt);
        if (txDateKey !== selectedDate) return false;
      }

      if (!q) return true;
      return (
        tx.partyName.toLowerCase().includes(q) ||
        (tx.partyPhone && tx.partyPhone.toLowerCase().includes(q)) ||
        (tx.customerCode && tx.customerCode.toLowerCase().includes(q)) ||
        (tx.partyAddress && tx.partyAddress.toLowerCase().includes(q)) ||
        tx.invoiceNo.toLowerCase().includes(q) ||
        tx.description.toLowerCase().includes(q)
      );
    });
  }, [transactions, selectedDate, showAllDates, search]);

  const dailyTotals = useMemo(() => {
    let totalBill = 0;
    let totalPaid = 0;
    let totalDue = 0;
    let unprintedCount = 0;

    for (const tx of filteredTransactions) {
      totalBill += tx.totalAmount;
      totalPaid += tx.paidAmount;
      totalDue += tx.dueAmount;
      if (!tx.receiptPrinted) unprintedCount += 1;
    }

    return { totalBill, totalPaid, totalDue, unprintedCount };
  }, [filteredTransactions]);

  const handleOpenDatePicker = () => {
    const input = dateInputRef.current;
    if (!input) return;
    if (typeof input.showPicker === 'function') {
      input.showPicker();
    } else {
      input.focus();
      input.click();
    }
  };

  const handlePrintReceipt = (tx: Transaction) => {
    onMarkReceiptPrinted(tx.id);
    setTimeout(() => {
      window.print();
    }, 120);
  };

  return (
    <div className="space-y-5">
      {/* 1. Smart Search Bar at the very top */}
      <div className="pt-1 flex items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ক্রেতার নাম, মোবাইল নম্বর বা কাস্টমার আইডি (CID) দিয়ে খুঁজুন..."
            className="w-full min-h-[48px] pl-11 pr-10 rounded-2xl backdrop-blur-2xl bg-white/75 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm sm:text-base text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40 transition-all"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="সার্চ মুছুন"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          onClick={onOpenNewBill}
          aria-label="নতুন বিল"
          className="min-h-[48px] px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center gap-1.5 shadow-md shadow-emerald-600/20 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">নতুন বিল</span>
        </motion.button>
      </div>

      {/* Title "প্রতিদিনের খাতা" alongside interactive Date Picker Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            প্রতিদিনের খাতা
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {showAllDates
              ? `সকল তারিখের লেনদেন · মোট ${toBengaliDigits(filteredTransactions.length)}টি এন্ট্রি`
              : `${formatDisplayDateKey(selectedDate)} তারিখের লেনদেন · মোট ${toBengaliDigits(filteredTransactions.length)}টি এন্ট্রি`}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Interactive Date Picker Pill */}
          <div className="relative">
            <input
              ref={dateInputRef}
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) {
                  setSelectedDate(e.target.value);
                  setShowAllDates(false);
                }
              }}
              aria-label="তারিখ নির্বাচন করুন"
              className="sr-only"
            />
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleOpenDatePicker}
              className={`min-h-[42px] px-4 rounded-full backdrop-blur-xl border text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all shadow-sm whitespace-nowrap ${
                !showAllDates
                  ? 'bg-emerald-600/15 dark:bg-emerald-500/20 border-emerald-500/40 text-emerald-800 dark:text-emerald-200'
                  : 'bg-white/70 dark:bg-white/[0.06] border-slate-900/10 dark:border-white/15 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="font-mono-tabular">{formatDisplayDateKey(selectedDate)}</span>
            </motion.button>
          </div>

          <button
            type="button"
            onClick={() => setShowAllDates((prev) => !prev)}
            className={`min-h-[42px] px-3.5 rounded-full backdrop-blur-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
              showAllDates
                ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                : 'bg-white/65 dark:bg-white/[0.05] border-slate-900/10 dark:border-white/15 text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/10'
            }`}
          >
            {showAllDates ? 'সব তারিখ ✓' : 'সব তারিখ দেখুন'}
          </button>
        </div>
      </div>

      {/* Compact Daily Totals Strip */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="rounded-2xl p-3.5 sm:p-4 backdrop-blur-xl bg-white/65 dark:bg-white/[0.05] border border-slate-900/10 dark:border-white/15">
          <div className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
            মোট বিল
          </div>
          <div className="text-base sm:text-xl font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
            {formatBDT(dailyTotals.totalBill)}
          </div>
        </div>

        <div className="rounded-2xl p-3.5 sm:p-4 backdrop-blur-xl bg-white/65 dark:bg-white/[0.05] border border-slate-900/10 dark:border-white/15">
          <div className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
            মোট জমা
          </div>
          <div className="text-base sm:text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
            {formatBDT(dailyTotals.totalPaid)}
          </div>
        </div>

        <div className="rounded-2xl p-3.5 sm:p-4 backdrop-blur-xl bg-white/65 dark:bg-white/[0.05] border border-slate-900/10 dark:border-white/15">
          <div className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
            মোট বাকি
          </div>
          <div className="text-base sm:text-xl font-bold tabular-nums text-amber-600 dark:text-amber-400 mt-0.5">
            {formatBDT(dailyTotals.totalDue)}
          </div>
        </div>
      </div>

      {/* 2. Daily Transaction List (Registry Rows) */}
      {filteredTransactions.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl py-12 px-6 text-center backdrop-blur-2xl bg-white/65 dark:bg-white/[0.05] border border-slate-900/10 dark:border-white/15 space-y-3"
        >
          <FileText className="w-10 h-10 mx-auto text-slate-400 dark:text-slate-500" />
          <p className="text-sm sm:text-base font-medium text-slate-700 dark:text-slate-200">
            {showAllDates
              ? 'খোঁজার ফলাফলে কোনো লেনদেন পাওয়া যায়নি।'
              : `${formatDisplayDateKey(selectedDate)} তারিখে কোনো লেনদেন লিপিবদ্ধ নেই।`}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {!showAllDates && (
              <button
                type="button"
                onClick={() => setShowAllDates(true)}
                className="min-h-[40px] px-4 rounded-xl bg-slate-900/5 dark:bg-white/10 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-900/10 dark:hover:bg-white/15 transition-colors"
              >
                সকল তারিখের খাতা দেখুন
              </button>
            )}
            <button
              type="button"
              onClick={onOpenNewBill}
              className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              নতুন বিল যোগ করুন
            </button>
          </div>
        </motion.div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {filteredTransactions.map((tx, idx) => {
              const serialBn = toBengaliDigits(idx + 1);
              const isPrinted = Boolean(tx.receiptPrinted);
              const customerDisplay = tx.partyAddress
                ? `${tx.partyName} - ${tx.partyAddress}`
                : tx.partyName;

              return (
                <motion.button
                  key={tx.id}
                  layout
                  type="button"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{
                    type: 'spring',
                    stiffness: 340,
                    damping: 28,
                    delay: Math.min(idx * 0.03, 0.2),
                  }}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => {
                    setConfirmDeleteId(null);
                    setSelectedTxId(tx.id);
                  }}
                  className="w-full text-left rounded-3xl p-4 sm:p-5 backdrop-blur-2xl bg-white/70 dark:bg-white/[0.055] border border-slate-900/10 dark:border-white/15 hover:border-emerald-500/40 dark:hover:border-emerald-400/35 shadow-sm transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                    {/* Left: Serial + Customer + Date & Time */}
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-slate-900/[0.06] dark:bg-white/[0.08] border border-slate-900/10 dark:border-white/15 flex items-center justify-center text-sm font-bold tabular-nums text-slate-800 dark:text-white shrink-0">
                        {serialBn}
                      </div>

                      <div className="min-w-0 space-y-1">
                        <div className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                          {customerDisplay}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1 font-mono-tabular text-slate-600 dark:text-slate-300">
                            <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            {formatRegistryDateTime(tx.createdAt)}
                          </span>
                          {tx.customerCode && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-tabular">{tx.customerCode}</span>
                            </>
                          )}
                          {tx.partyPhone && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-tabular">{tx.partyPhone}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right: Bill Summary + Receipt Print Status Badge */}
                    <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between gap-2 pl-13 sm:pl-0 shrink-0">
                      {/* Bill Summary (মোট বিল, জমা, বাকি) */}
                      <div className="text-left sm:text-right space-y-0.5">
                        <div className="text-sm sm:text-base font-bold tabular-nums text-slate-900 dark:text-white">
                          মোট বিল: {formatBDT(tx.totalAmount)}
                        </div>
                        <div className="flex flex-wrap sm:justify-end items-center gap-x-2.5 text-xs tabular-nums">
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                            জমা: {formatBDT(tx.paidAmount)}
                          </span>
                          <span aria-hidden="true" className="text-slate-400">
                            ·
                          </span>
                          <span
                            className={
                              tx.dueAmount > 0
                                ? 'text-amber-600 dark:text-amber-400 font-semibold'
                                : 'text-slate-500 dark:text-slate-400'
                            }
                          >
                            বাকি: {formatBDT(tx.dueAmount)}
                          </span>
                        </div>
                      </div>

                      {/* Receipt Print Status Badge */}
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap ${
                          isPrinted
                            ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35'
                        }`}
                      >
                        {isPrinted ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>রশিদ প্রিন্ট ✓</span>
                          </>
                        ) : (
                          <>
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>প্রিন্ট বাকি</span>
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* 3. Transaction Detail Modal */}
      <AnimatePresence>
        {selectedTx && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedTxId(null)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm no-print"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              role="dialog"
              aria-modal="true"
              aria-label="লেনদেনের বিস্তারিত বিবরণ"
              className="relative w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-3xl p-6 backdrop-blur-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-900/10 dark:border-white/15 shadow-2xl"
            >
              {/* Modal Top Shop Header */}
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-900/10 dark:border-white/10">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    {settings.shopName}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {settings.address} · মোবাইল: {settings.phone}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTxId(null)}
                  aria-label="বন্ধ করুন"
                  className="no-print min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-900/5 dark:hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="py-4 space-y-4 text-sm">
                {/* Invoice & Timestamp Row */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      রশিদ নং · কাস্টমার আইডি
                    </div>
                    <div className="font-mono-tabular font-semibold text-slate-900 dark:text-white mt-0.5">
                      #{selectedTx.invoiceNo}
                      {selectedTx.customerCode ? ` · ${selectedTx.customerCode}` : ''}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-500 dark:text-slate-400">তারিখ ও সময়</div>
                    <div className="font-mono-tabular font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                      {formatRegistryDateTime(selectedTx.createdAt)}
                    </div>
                  </div>
                </div>

                {/* Customer Info Block */}
                <div className="rounded-2xl p-4 bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-900/5 dark:border-white/10 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs text-slate-500 dark:text-slate-400">ক্রেতার তথ্য</div>
                    <div className="text-base font-bold text-slate-900 dark:text-white">
                      {selectedTx.partyName}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                      {selectedTx.partyAddress && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          {selectedTx.partyAddress}
                        </span>
                      )}
                      {selectedTx.partyPhone && (
                        <span className="inline-flex items-center gap-1 font-mono-tabular">
                          <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          {selectedTx.partyPhone}
                        </span>
                      )}
                    </div>
                    {selectedTx.description && (
                      <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                        বিবরণ: {selectedTx.description}
                      </div>
                    )}
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border shrink-0 ${
                      selectedTx.receiptPrinted
                        ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35'
                    }`}
                  >
                    {selectedTx.receiptPrinted ? 'রশিদ প্রিন্ট ✓' : 'প্রিন্ট বাকি'}
                  </span>
                </div>

                {/* Purchased Items Table */}
                {selectedTx.items && selectedTx.items.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-slate-900/10 dark:border-white/10 text-slate-500 dark:text-slate-400">
                          <th className="py-2 text-left font-medium">পণ্যের নাম</th>
                          <th className="py-2 text-right font-medium">পরিমাণ</th>
                          <th className="py-2 text-right font-medium">একক দর</th>
                          <th className="py-2 text-right font-medium">মোট</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-900/5 dark:divide-white/5">
                        {selectedTx.items.map((item) => (
                          <tr key={item.id}>
                            <td className="py-2.5 font-medium text-slate-900 dark:text-white">
                              {item.name}
                            </td>
                            <td className="py-2.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                              {toBengaliDigits(item.quantity)} {item.unit}
                            </td>
                            <td className="py-2.5 text-right tabular-nums text-slate-600 dark:text-slate-300">
                              {formatBDT(item.unitPrice)}
                            </td>
                            <td className="py-2.5 text-right tabular-nums font-semibold text-slate-900 dark:text-white">
                              {formatBDT(item.total)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Totals Breakdown */}
                <div className="pt-3 border-t border-slate-900/10 dark:border-white/10 space-y-1.5">
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>উপমোট</span>
                    <span className="tabular-nums">{formatBDT(selectedTx.subtotal)}</span>
                  </div>
                  {selectedTx.discount > 0 && (
                    <div className="flex justify-between text-slate-600 dark:text-slate-300">
                      <span>ছাড়</span>
                      <span className="tabular-nums">- {formatBDT(selectedTx.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-bold text-slate-900 dark:text-white pt-1">
                    <span>সর্বমোট বিল</span>
                    <span className="tabular-nums">{formatBDT(selectedTx.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                    <span>জমা ({selectedTx.paymentMethod})</span>
                    <span className="tabular-nums">{formatBDT(selectedTx.paidAmount)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-amber-600 dark:text-amber-400">
                    <span>অবশিষ্ট বাকি</span>
                    <span className="tabular-nums">{formatBDT(selectedTx.dueAmount)}</span>
                  </div>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="no-print pt-4 border-t border-slate-900/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handlePrintReceipt(selectedTx)}
                    className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-md shadow-emerald-600/20 transition-colors"
                  >
                    <Printer className="w-4 h-4" />
                    <span>রশিদ প্রিন্ট করুন</span>
                  </motion.button>

                  {selectedTx.dueAmount > 0 && (
                    <button
                      type="button"
                      onClick={() => onMarkPaid(selectedTx.id)}
                      className="min-h-[44px] px-3.5 rounded-xl bg-slate-900/5 dark:bg-white/10 hover:bg-slate-900/10 dark:hover:bg-white/15 text-slate-800 dark:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      <span>বাকি পরিশোধ</span>
                    </button>
                  )}
                </div>

                {confirmDeleteId === selectedTx.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteTransaction(selectedTx.id);
                        setSelectedTxId(null);
                      }}
                      className="min-h-[40px] px-3 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                    >
                      নিশ্চিত মুছুন
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="min-h-[40px] px-3 rounded-xl bg-slate-200 dark:bg-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      বাতিল
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(selectedTx.id)}
                    aria-label="লেনদেন মুছুন"
                    className="min-h-[40px] px-3 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>মুছুন</span>
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
