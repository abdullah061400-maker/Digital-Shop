import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  UserPlus,
  Phone,
  MapPin,
  Copy,
  Check,
  X,
  ArrowLeft,
  Camera,
  Trash2,
  BookOpen,
  Wallet,
  CalendarClock,
  ChevronRight,
  Receipt,
  AlertCircle,
} from 'lucide-react';
import { LedgerEntry, Party, PartyType, ShopSettings, Transaction } from '../types/shop';
import { formatBDT, formatBengaliPipeDateTime, toBengaliDigits } from '../utils/format';

interface LedgerScreenProps {
  settings: ShopSettings;
  parties: Party[];
  transactions: Transaction[];
  nextCustomerCode: string;
  onAddParty: (payload: {
    name: string;
    phone: string;
    address: string;
    type: PartyType;
    initialBalance?: number;
    photoUrl?: string;
    customerCode?: string;
  }) => Party;
  onAddPartyEntry: (
    partyId: string,
    entryType: 'debit' | 'credit',
    amount: number,
    note: string
  ) => void;
  onDeleteParty: (id: string) => void;
}

export const LedgerScreen: React.FC<LedgerScreenProps> = ({
  settings,
  parties,
  transactions,
  nextCustomerCode,
  onAddParty,
  onAddPartyEntry,
  onDeleteParty,
}) => {
  const [partyCategory, setPartyCategory] = useState<'customer' | 'supplier'>('customer');
  const [search, setSearch] = useState('');
  const [selectedVillage, setSelectedVillage] = useState<string>('সকল');
  const [selectedPartyId, setSelectedPartyId] = useState<string | null>(null);

  // Add Customer / Party Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newType, setNewType] = useState<PartyType>('customer');
  const [newBalance, setNewBalance] = useState('');
  const [newPhoto, setNewPhoto] = useState('');
  const [formError, setFormError] = useState('');
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Receive Payment ("জমা") Modal
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentNote, setPaymentNote] = useState('');

  // Date Drill-down Breakdown Modal
  const [drillEntry, setDrillEntry] = useState<LedgerEntry | null>(null);

  // Copy reminder & delete confirm
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const selectedParty = useMemo(
    () => parties.find((p) => p.id === selectedPartyId) || null,
    [parties, selectedPartyId]
  );

  // Dynamic Village Filter Chips from addresses
  const villageChips = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of parties) {
      if (p.type !== partyCategory) continue;
      const addr = p.address.trim();
      if (!addr) continue;
      counts.set(addr, (counts.get(addr) || 0) + 1);
    }
    const sorted = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name);
    return ['সকল', ...sorted];
  }, [parties, partyCategory]);

  const totals = useMemo(() => {
    let customerDue = 0;
    let supplierPayable = 0;
    for (const p of parties) {
      if (p.type === 'customer') customerDue += p.balance;
      else supplierPayable += p.balance;
    }
    return { customerDue, supplierPayable };
  }, [parties]);

  const filteredParties = useMemo(() => {
    const q = search.trim().toLowerCase();
    return parties.filter((p) => {
      if (p.type !== partyCategory) return false;
      if (selectedVillage !== 'সকল' && p.address.trim() !== selectedVillage) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        (p.customerCode && p.customerCode.toLowerCase().includes(q)) ||
        p.address.toLowerCase().includes(q)
      );
    });
  }, [parties, partyCategory, selectedVillage, search]);

  const matchedTransactionForDrill = useMemo(() => {
    if (!drillEntry) return null;
    if (drillEntry.transactionId) {
      return transactions.find((t) => t.id === drillEntry.transactionId) || null;
    }
    return null;
  }, [drillEntry, transactions]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setNewPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateParty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newAddress.trim() || !newPhone.trim()) {
      setFormError('দয়া করে নাম, গ্রাম/ঠিকানা এবং মোবাইল নাম্বার লিখুন।');
      return;
    }
    onAddParty({
      name: newName.trim(),
      phone: newPhone.trim(),
      address: newAddress.trim(),
      type: newType,
      initialBalance: Number(newBalance) || 0,
      photoUrl: newPhoto || undefined,
    });
    setNewName('');
    setNewPhone('');
    setNewAddress('');
    setNewBalance('');
    setNewPhoto('');
    setFormError('');
    setAddModalOpen(false);
  };

  const handleReceivePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParty) return;
    const amt = Number(paymentAmount);
    if (!amt || amt <= 0) return;
    onAddPartyEntry(
      selectedParty.id,
      'credit',
      amt,
      paymentNote.trim() || (selectedParty.type === 'customer' ? 'জমা' : 'পরিশোধ')
    );
    setPaymentAmount('');
    setPaymentNote('');
    setPaymentModalOpen(false);
  };

  const handleCopyReminder = async (party: Party) => {
    const msg = `আসসালামু আলাইকুম ${party.name}, ${settings.shopName}-এ আপনার বর্তমান বাকি ${formatBDT(party.balance)}। সুবিধামতো পরিশোধ করার অনুরোধ রইল। ধন্যবাদ।`;
    try {
      await navigator.clipboard.writeText(msg);
      setCopiedId(party.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-5">
      <AnimatePresence mode="wait">
        {!selectedParty ? (
          /* ================= 1. CUSTOMER DIRECTORY VIEW (SKETCH 5) ================= */
          <motion.div
            key="directory"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-5"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  ডিজিটাল বাকি খাতা
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  ক্রেতা, গ্রাম ও বাকি হিসাব অনুযায়ী সম্পূর্ণ তালিকা
                </p>
              </div>

              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  setFormError('');
                  setNewType(partyCategory);
                  setAddModalOpen(true);
                }}
                className="min-h-[44px] px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center gap-2 shadow-md shadow-emerald-600/20 whitespace-nowrap"
              >
                <UserPlus className="w-4 h-4" />
                <span>নতুন খাতা</span>
              </motion.button>
            </div>

            {/* Summary Totals & Category Toggle */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={() => {
                  setPartyCategory('customer');
                  setSelectedVillage('সকল');
                }}
                className={`text-left rounded-2xl p-4 backdrop-blur-xl border transition-all ${
                  partyCategory === 'customer'
                    ? 'bg-emerald-500/12 dark:bg-emerald-500/15 border-emerald-500/40'
                    : 'bg-white/65 dark:bg-white/[0.05] border-slate-900/10 dark:border-white/15'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    ক্রেতার খাতা (মোট বাকি পাবো)
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {toBengaliDigits(parties.filter((p) => p.type === 'customer').length)} জন
                  </span>
                </div>
                <div className="text-xl sm:text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
                  {formatBDT(totals.customerDue)}
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPartyCategory('supplier');
                  setSelectedVillage('সকল');
                }}
                className={`text-left rounded-2xl p-4 backdrop-blur-xl border transition-all ${
                  partyCategory === 'supplier'
                    ? 'bg-amber-500/12 dark:bg-amber-500/15 border-amber-500/40'
                    : 'bg-white/65 dark:bg-white/[0.05] border-slate-900/10 dark:border-white/15'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    মহাজনের খাতা (মোট দেবো)
                  </span>
                  <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                    {toBengaliDigits(parties.filter((p) => p.type === 'supplier').length)} জন
                  </span>
                </div>
                <div className="text-xl sm:text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400 mt-1">
                  {formatBDT(totals.supplierPayable)}
                </div>
              </button>
            </div>

            {/* Smart Search Bar */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="নাম, মোবাইল, ৪ সংখ্যার আইডি বা গ্রামের নাম (যেমন: ২৪ নগর, তালতলী, বাইপুর)..."
                className="w-full min-h-[48px] pl-11 pr-10 rounded-2xl backdrop-blur-2xl bg-white/75 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm sm:text-base text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="খোঁজা মুছুন"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Dynamic Village Quick Filter Chips */}
            {villageChips.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {villageChips.map((village) => {
                  const active = selectedVillage === village;
                  return (
                    <button
                      key={village}
                      type="button"
                      onClick={() => setSelectedVillage(village)}
                      className={`min-h-[38px] px-4 rounded-full text-xs sm:text-sm font-semibold border transition-all whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                          : 'backdrop-blur-xl bg-white/65 dark:bg-white/[0.05] border-slate-900/10 dark:border-white/15 text-slate-700 dark:text-slate-300 hover:border-emerald-500/40'
                      }`}
                    >
                      {village}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Clean Glass Directory List */}
            {filteredParties.length === 0 ? (
              <div className="rounded-3xl py-12 px-6 text-center backdrop-blur-2xl bg-white/65 dark:bg-white/[0.05] border border-slate-900/10 dark:border-white/15 space-y-3">
                <BookOpen className="w-10 h-10 mx-auto text-slate-400 dark:text-slate-500" />
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  এই সার্চ বা গ্রামে কোনো খাতা পাওয়া যায়নি।
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredParties.map((party, idx) => {
                  const isCustomer = party.type === 'customer';
                  const displayTitle = party.address
                    ? `${party.name} - ${party.address}`
                    : party.name;
                  return (
                    <motion.button
                      key={party.id}
                      type="button"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(idx * 0.03, 0.2) }}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => {
                        setConfirmDelete(false);
                        setSelectedPartyId(party.id);
                      }}
                      className="w-full text-left rounded-3xl p-4 sm:p-5 backdrop-blur-2xl bg-white/70 dark:bg-white/[0.055] border border-slate-900/10 dark:border-white/15 hover:border-emerald-500/40 dark:hover:border-emerald-400/35 flex items-center justify-between gap-4 transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {/* Serial / ID pill */}
                        <div className="w-11 h-11 rounded-2xl bg-slate-900/[0.05] dark:bg-white/[0.07] border border-slate-900/10 dark:border-white/15 flex flex-col items-center justify-center shrink-0">
                          <span className="text-[10px] text-slate-400 leading-none">আইডি</span>
                          <span className="font-mono-tabular text-xs font-bold text-slate-800 dark:text-white mt-0.5">
                            {party.customerCode || toBengaliDigits(idx + 1)}
                          </span>
                        </div>

                        {party.photoUrl ? (
                          <img
                            src={party.photoUrl}
                            alt={party.name}
                            className="w-11 h-11 rounded-full object-cover border border-emerald-500/30 shrink-0"
                          />
                        ) : null}

                        <div className="min-w-0">
                          <div className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                            {displayTitle}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {party.phone && (
                              <span className="font-mono-tabular">{party.phone}</span>
                            )}
                            {party.entries.length > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{toBengaliDigits(party.entries.length)}টি লেনদেন</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span
                          className={`px-3 py-1.5 rounded-full text-xs sm:text-sm font-bold tabular-nums border whitespace-nowrap ${
                            party.balance === 0
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                              : isCustomer
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/35'
                                : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/35'
                          }`}
                        >
                          {party.balance === 0
                            ? 'পরিশোধিত ✓'
                            : `${isCustomer ? 'বাকি' : 'দেবো'} ${formatBDT(party.balance)}`}
                        </span>
                        <ChevronRight className="w-4 h-4 text-slate-400 hidden sm:block" />
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            )}
          </motion.div>
        ) : (
          /* ================= 2. INDIVIDUAL CUSTOMER LEDGER PAGE (SKETCH 6) ================= */
          <motion.div
            key="detail"
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 16 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-5 pb-20"
          >
            {/* Top Back Button */}
            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => setSelectedPartyId(null)}
                className="min-h-[42px] px-3.5 rounded-2xl backdrop-blur-xl bg-white/70 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm font-semibold text-slate-800 dark:text-white flex items-center gap-2 hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>সকল খাতা</span>
              </button>

              <div className="flex items-center gap-2">
                {selectedParty.type === 'customer' && selectedParty.balance > 0 && (
                  <button
                    type="button"
                    onClick={() => handleCopyReminder(selectedParty)}
                    className="min-h-[40px] px-3 rounded-xl backdrop-blur-xl bg-white/70 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
                  >
                    {copiedId === selectedParty.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        <span>কপি হয়েছে</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>তাগাদা কপি</span>
                      </>
                    )}
                  </button>
                )}

                {confirmDelete ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteParty(selectedParty.id);
                        setSelectedPartyId(null);
                      }}
                      className="min-h-[40px] px-3 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                    >
                      নিশ্চিত মুছুন
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="min-h-[40px] px-3 rounded-xl bg-slate-200 dark:bg-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      বাতিল
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    aria-label="খাতা মুছুন"
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-rose-500 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Customer Profile Header Card */}
            <div className="rounded-3xl p-5 sm:p-6 backdrop-blur-2xl bg-white/75 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                {selectedParty.photoUrl ? (
                  <img
                    src={selectedParty.photoUrl}
                    alt={selectedParty.name}
                    className="w-16 h-16 rounded-full object-cover border-2 border-emerald-500/40 shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 flex items-center justify-center text-2xl font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                    {selectedParty.name.slice(0, 1)}
                  </div>
                )}

                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono-tabular text-xs font-bold px-2 py-0.5 rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                      ID: {selectedParty.customerCode || '0000'}
                    </span>
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate">
                      {selectedParty.name}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      {selectedParty.address || 'ঠিকানা নেই'}
                    </span>
                    {selectedParty.phone && (
                      <span className="inline-flex items-center gap-1 font-mono-tabular">
                        <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        {selectedParty.phone}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Prominent "জমা" (Receive Payment) Button */}
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  setPaymentAmount('');
                  setPaymentNote('');
                  setPaymentModalOpen(true);
                }}
                className="min-h-[48px] px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 shrink-0"
              >
                <Wallet className="w-4 h-4" />
                <span>{selectedParty.type === 'customer' ? 'জমা' : 'পরিশোধ'}</span>
              </motion.button>
            </div>

            {/* Ledger Timeline Table: তারিখ ও সময় | বিবরণ | টাকা */}
            <div className="rounded-3xl backdrop-blur-2xl bg-white/70 dark:bg-white/[0.05] border border-slate-900/10 dark:border-white/15 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-900/10 dark:border-white/10 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  হিসাবের টাইমলাইন
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  বিস্তারিত দেখতে যেকোনো সারিতে ক্লিক করুন
                </span>
              </div>

              {/* Table Header */}
              <div className="grid grid-cols-12 gap-2 px-5 py-2.5 text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-900/[0.02] dark:bg-white/[0.02] border-b border-slate-900/10 dark:border-white/10">
                <div className="col-span-5 sm:col-span-4">তারিখ ও সময়</div>
                <div className="col-span-4 sm:col-span-5">বিবরণ</div>
                <div className="col-span-3 text-right">টাকা</div>
              </div>

              {selectedParty.entries.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                  এই খাতায় এখনো কোনো লেনদেন যুক্ত হয়নি।
                </div>
              ) : (
                <div className="divide-y divide-slate-900/10 dark:divide-white/10">
                  {selectedParty.entries.map((entry) => {
                    const isCredit = entry.type === 'credit';
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => setDrillEntry(entry)}
                        className="w-full text-left grid grid-cols-12 gap-2 items-center px-5 py-4 hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.04] transition-colors"
                      >
                        <div className="col-span-5 sm:col-span-4 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 tabular-nums">
                          {formatBengaliPipeDateTime(entry.date)}
                        </div>

                        <div className="col-span-4 sm:col-span-5 min-w-0">
                          <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {entry.note}
                          </div>
                          <div
                            className={`text-[11px] font-medium mt-0.5 ${
                              isCredit
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {isCredit ? 'জমা / পরিশোধ' : 'পণ্য ক্রয় / বাকি'}
                          </div>
                        </div>

                        <div className="col-span-3 text-right">
                          <span
                            className={`text-sm sm:text-base font-bold tabular-nums ${
                              isCredit
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {isCredit ? `জমা ${formatBDT(entry.amount, false)}৳` : `${formatBDT(entry.amount, false)}৳`}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bottom Sticky Footer showing Grand Total বাকি */}
            <div className="sticky bottom-24 z-20 rounded-3xl px-5 py-4 backdrop-blur-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-900/10 dark:border-white/20 shadow-2xl flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  সর্বমোট {selectedParty.type === 'customer' ? 'বাকি' : 'দেনা'}
                </div>
                <div className="text-xl sm:text-2xl font-bold tabular-nums text-amber-600 dark:text-amber-400">
                  Total: {formatBDT(selectedParty.balance, false)}৳
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setPaymentAmount('');
                  setPaymentNote('');
                  setPaymentModalOpen(true);
                }}
                className="min-h-[44px] px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold shadow-md shadow-emerald-600/20 transition-colors whitespace-nowrap"
              >
                + {selectedParty.type === 'customer' ? 'জমা নিন' : 'পরিশোধ করুন'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= RECEIVE PAYMENT ("জমা") MODAL ================= */}
      <AnimatePresence>
        {paymentModalOpen && selectedParty && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPaymentModalOpen(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              onSubmit={handleReceivePayment}
              className="relative w-full max-w-md rounded-3xl p-6 backdrop-blur-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-900/10 dark:border-white/15 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    {selectedParty.type === 'customer' ? 'বাকি টাকা জমা নিন' : 'মহাজনকে পরিশোধ'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                    <CalendarClock className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{formatBengaliPipeDateTime(new Date().toISOString())}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPaymentModalOpen(false)}
                  aria-label="বন্ধ করুন"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="rounded-2xl p-3.5 bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-900/5 dark:border-white/10 flex items-center justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-300">বর্তমান বাকি</span>
                <span className="font-bold tabular-nums text-amber-600 dark:text-amber-400">
                  {formatBDT(selectedParty.balance)}
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    জমার পরিমাণ (৳) *
                  </label>
                  {selectedParty.balance > 0 && (
                    <button
                      type="button"
                      onClick={() => setPaymentAmount(String(selectedParty.balance))}
                      className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                    >
                      সম্পূর্ণ বাকি ({formatBDT(selectedParty.balance)})
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  min="1"
                  required
                  autoFocus
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="যেমন: ৫০০"
                  className="w-full min-h-[48px] px-4 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-base font-bold tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  মন্তব্য (ঐচ্ছিক)
                </label>
                <input
                  type="text"
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  placeholder="যেমন: নগদ জমা বা বিকাশ"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[46px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
              >
                জমা নিশ্চিত করুন
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* ================= INTERACTIVE DATE DRILL-DOWN BREAKDOWN MODAL ================= */}
      <AnimatePresence>
        {drillEntry && selectedParty && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrillEntry(null)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              className="relative w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-3xl p-6 backdrop-blur-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-900/10 dark:border-white/15 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-900/10 dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <Receipt className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                      তারিখ ভিত্তিক হিসাব বিবরণী
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                      {formatBengaliPipeDateTime(drillEntry.date)} · {selectedParty.name}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDrillEntry(null)}
                  aria-label="বন্ধ করুন"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {matchedTransactionForDrill ? (
                <div className="space-y-4 text-sm">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>রশিদ নং: #{matchedTransactionForDrill.invoiceNo}</span>
                    <span>মাধ্যম: {matchedTransactionForDrill.paymentMethod}</span>
                  </div>

                  {matchedTransactionForDrill.items &&
                  matchedTransactionForDrill.items.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs sm:text-sm">
                        <thead>
                          <tr className="border-b border-slate-900/10 dark:border-white/10 text-slate-500 dark:text-slate-400">
                            <th className="py-2 text-left font-medium">পণ্য</th>
                            <th className="py-2 text-center font-medium">পরিমাণ</th>
                            <th className="py-2 text-right font-medium">দর</th>
                            <th className="py-2 text-right font-medium">মোট</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-900/5 dark:divide-white/5">
                          {matchedTransactionForDrill.items.map((item) => (
                            <tr key={item.id}>
                              <td className="py-2.5 font-medium text-slate-900 dark:text-white">
                                {item.name}
                              </td>
                              <td className="py-2.5 text-center tabular-nums text-slate-600 dark:text-slate-300">
                                {toBengaliDigits(item.quantity)} × {item.unit}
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
                  ) : (
                    <div className="rounded-2xl p-3.5 bg-slate-900/[0.03] dark:bg-white/[0.04] text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                      বিবরণ: {matchedTransactionForDrill.description || drillEntry.note}
                    </div>
                  )}

                  <div className="pt-3 border-t border-slate-900/10 dark:border-white/10 space-y-1.5 text-sm">
                    <div className="flex justify-between text-slate-600 dark:text-slate-300">
                      <span>মোট বিল</span>
                      <span className="tabular-nums font-semibold">
                        {formatBDT(matchedTransactionForDrill.totalAmount)}
                      </span>
                    </div>
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                      <span>নগদ জমা</span>
                      <span className="tabular-nums font-semibold">
                        {formatBDT(matchedTransactionForDrill.paidAmount)}
                      </span>
                    </div>
                    {matchedTransactionForDrill.dueAmount > 0 && (
                      <div className="flex justify-between text-amber-600 dark:text-amber-400 font-bold">
                        <span>খাতায় বাকি</span>
                        <span className="tabular-nums">
                          {formatBDT(matchedTransactionForDrill.dueAmount)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-3 text-sm">
                  <div className="rounded-2xl p-4 bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-900/5 dark:border-white/10 space-y-2">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {drillEntry.type === 'credit' ? 'জমা / পরিশোধ বিবরণ' : 'বাকি এন্ট্রি বিবরণ'}
                    </div>
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {drillEntry.note}
                    </div>
                    <div
                      className={`text-xl font-bold tabular-nums ${
                        drillEntry.type === 'credit'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {drillEntry.type === 'credit' ? 'জমা: ' : 'বাকি: '}
                      {formatBDT(drillEntry.amount)}
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setDrillEntry(null)}
                className="w-full min-h-[44px] rounded-2xl bg-slate-900/5 dark:bg-white/10 hover:bg-slate-900/10 dark:hover:bg-white/15 text-sm font-semibold text-slate-800 dark:text-white transition-colors"
              >
                বন্ধ করুন
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ================= ADD NEW CUSTOMER / PARTY MODAL ================= */}
      <AnimatePresence>
        {addModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setAddModalOpen(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              onSubmit={handleCreateParty}
              className="relative w-full max-w-md rounded-3xl p-6 backdrop-blur-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-900/10 dark:border-white/15 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    নতুন খাতা যোগ করুন
                  </h2>
                  {newType === 'customer' && (
                    <p className="text-xs font-mono-tabular text-emerald-600 dark:text-emerald-400">
                      অটো আইডি: #{nextCustomerCode}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  aria-label="বন্ধ করুন"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-white/5">
                {(
                  [
                    { id: 'customer', label: 'ক্রেতা (গ্রাহক)' },
                    { id: 'supplier', label: 'মহাজন (সরবরাহকারী)' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setNewType(t.id)}
                    className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors ${
                      newType === t.id
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Photo Upload */}
              <div className="flex items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="w-14 h-14 rounded-full bg-slate-100 dark:bg-white/10 border border-dashed border-slate-400 dark:border-white/25 flex items-center justify-center overflow-hidden shrink-0"
                >
                  {newPhoto ? (
                    <img src={newPhoto} alt="প্রোফাইল ছবি" className="w-full h-full object-cover" />
                  ) : (
                    <Camera className="w-5 h-5 text-slate-500 dark:text-slate-300" />
                  )}
                </button>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    ছবি আপলোড করুন (ঐচ্ছিক)
                  </button>
                </div>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </div>

              {formError && (
                <div className="rounded-xl px-3.5 py-2 bg-rose-500/12 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  নাম *
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="যেমন: মোঃ আব্দুল্লাহ"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    গ্রাম / ঠিকানা *
                  </label>
                  <input
                    type="text"
                    value={newAddress}
                    onChange={(e) => {
                      setNewAddress(e.target.value);
                      if (formError) setFormError('');
                    }}
                    placeholder="যেমন: ২৪ নগর"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    মোবাইল নাম্বার *
                  </label>
                  <input
                    type="tel"
                    value={newPhone}
                    onChange={(e) => {
                      setNewPhone(e.target.value);
                      if (formError) setFormError('');
                    }}
                    placeholder="017XX-XXXXXX"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm font-mono-tabular text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  পূর্বের জের (৳)
                </label>
                <input
                  type="number"
                  min="0"
                  value={newBalance}
                  onChange={(e) => setNewBalance(e.target.value)}
                  placeholder="0"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm tabular-nums text-slate-900 dark:text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[46px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
              >
                খাতা সংরক্ষণ করুন
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
