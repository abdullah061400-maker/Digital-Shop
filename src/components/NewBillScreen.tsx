import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  UserPlus,
  UserCheck,
  Camera,
  X,
  ArrowLeft,
  Printer,
  MessageCircle,
  CheckCircle2,
  Package,
  Droplets,
  Scale,
  ShoppingBag,
  AlertCircle,
} from 'lucide-react';
import {
  BillItem,
  CatalogProduct,
  Party,
  PartyType,
  PaymentMethod,
  ProductCategory,
  ShopSettings,
  TransactionType,
} from '../types/shop';
import { formatBDT, formatRegistryDateTime, toBengaliDigits } from '../utils/format';

interface NewBillScreenProps {
  settings: ShopSettings;
  parties: Party[];
  products: CatalogProduct[];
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
  onCreateTransaction: (payload: {
    type: TransactionType;
    partyId?: string;
    customerCode?: string;
    partyName: string;
    partyPhone?: string;
    partyAddress?: string;
    description: string;
    items?: BillItem[];
    subtotal: number;
    discount: number;
    paidAmount: number;
    paymentMethod: PaymentMethod;
    receiptPrinted?: boolean;
  }) => { invoiceNo: string };
  onSuccessNavigate: () => void;
}

interface SelectedCustomer {
  isWalkIn: boolean;
  partyId?: string;
  customerCode: string;
  name: string;
  address: string;
  phone: string;
  photoUrl?: string;
}

interface QuickChip {
  label: string;
  unitLabel: string;
  multiplier: number; // multiplier against product.mrp (or use packPrice)
  usePackPrice?: boolean;
}

const LIQUID_CHIPS: QuickChip[] = [
  { label: '25ml', unitLabel: '২৫ মি.লি.', multiplier: 0.025 },
  { label: '50ml', unitLabel: '৫০ মি.লি.', multiplier: 0.05 },
  { label: '100ml', unitLabel: '১০০ মি.লি.', multiplier: 0.1 },
  { label: '250ml', unitLabel: '২৫০ মি.লি.', multiplier: 0.25 },
  { label: '500ml', unitLabel: '৫০০ মি.লি.', multiplier: 0.5 },
  { label: '1 Liter', unitLabel: '১ লিটার', multiplier: 1 },
];

const PACKET_CHIPS: QuickChip[] = [
  { label: '50g', unitLabel: '৫০ গ্রাম', multiplier: 0.05 },
  { label: '100g', unitLabel: '১০০ গ্রাম', multiplier: 0.1 },
  { label: '250g', unitLabel: '২৫০ গ্রাম', multiplier: 0.25 },
  { label: '500g', unitLabel: '৫০০ গ্রাম', multiplier: 0.5 },
  { label: '1 Kg', unitLabel: '১ কেজি', multiplier: 1 },
  { label: '1 Pc', unitLabel: '১ পিস', multiplier: 1, usePackPrice: true },
];

const LOOSE_CHIPS: QuickChip[] = [
  { label: '250g', unitLabel: '২৫০ গ্রাম', multiplier: 0.25 },
  { label: '500g', unitLabel: '৫০০ গ্রাম', multiplier: 0.5 },
  { label: '1 Kg', unitLabel: '১ কেজি', multiplier: 1 },
  { label: '5 Kg', unitLabel: '৫ কেজি', multiplier: 5 },
  { label: '1 বস্তা (50 Kg)', unitLabel: '১ বস্তা (৫০ কেজি)', multiplier: 50 },
];

function ProductThumbnail({ product }: { product: CatalogProduct }) {
  const [imgError, setImgError] = useState(false);

  if (product.imageUrl && !imgError) {
    return (
      <img
        src={product.imageUrl}
        alt={product.name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="w-12 h-12 rounded-2xl object-cover border border-slate-900/10 dark:border-white/15 shrink-0 bg-slate-100 dark:bg-slate-800"
      />
    );
  }

  const iconMap: Record<ProductCategory, React.ReactNode> = {
    liquid: <Droplets className="w-5 h-5 text-amber-500 dark:text-amber-300" />,
    packet: <Package className="w-5 h-5 text-sky-500 dark:text-sky-300" />,
    loose: <Scale className="w-5 h-5 text-emerald-500 dark:text-emerald-300" />,
  };

  return (
    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-slate-900/[0.06] to-slate-900/[0.02] dark:from-white/10 dark:to-white/[0.03] border border-slate-900/10 dark:border-white/15 flex items-center justify-center shrink-0">
      {iconMap[product.category]}
    </div>
  );
}

export const NewBillScreen: React.FC<NewBillScreenProps> = ({
  settings,
  parties,
  products,
  nextCustomerCode,
  onAddParty,
  onCreateTransaction,
  onSuccessNavigate,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<SelectedCustomer | null>(null);

  // Quick New Customer Modal State
  const [newCustomerModalOpen, setNewCustomerModalOpen] = useState(false);
  const [custName, setCustName] = useState('');
  const [custAddress, setCustAddress] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custPhoto, setCustPhoto] = useState<string>('');
  const [custError, setCustError] = useState<string>('');
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Step 2: Product Search & Quantity Modal State
  const [productQuery, setProductQuery] = useState('');
  const [activeProduct, setActiveProduct] = useState<CatalogProduct | null>(null);
  const [selectedChip, setSelectedChip] = useState<QuickChip | null>(null);
  const [customQtyInput, setCustomQtyInput] = useState<string>('');
  const [customUnit, setCustomUnit] = useState<'g' | 'kg' | 'ml' | 'liter' | 'pc' | 'bosta'>('kg');

  // Custom Manual Product Modal
  const [customProdOpen, setCustomProdOpen] = useState(false);
  const [customProdName, setCustomProdName] = useState('');
  const [customProdUnit, setCustomProdUnit] = useState('পিস');
  const [customProdQty, setCustomProdQty] = useState('1');
  const [customProdPrice, setCustomProdPrice] = useState('');

  // Live Memo State
  const [memoItems, setMemoItems] = useState<BillItem[]>([]);
  const [discountInput, setDiscountInput] = useState<string>('0');
  const [paidInput, setPaidInput] = useState<string>('');
  const [liveTime, setLiveTime] = useState<string>(() => new Date().toISOString());
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [lastInvoiceNo, setLastInvoiceNo] = useState<string>('INV-নতুন');

  useEffect(() => {
    const timer = setInterval(() => {
      setLiveTime(new Date().toISOString());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const customers = useMemo(
    () => parties.filter((p) => p.type === 'customer'),
    [parties]
  );

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.customerCode && c.customerCode.toLowerCase().includes(q)) ||
        c.address.toLowerCase().includes(q)
    );
  }, [customers, customerSearch]);

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.keywords.toLowerCase().includes(q)
    );
  }, [productQuery, products]);

  // Memo Totals
  const subtotal = useMemo(
    () => memoItems.reduce((sum, item) => sum + item.total, 0),
    [memoItems]
  );
  const discountNum = Math.max(0, Math.min(subtotal, Number(discountInput) || 0));
  const netTotal = Math.max(0, subtotal - discountNum);

  const paidNum = useMemo(() => {
    if (selectedCustomer?.isWalkIn) return netTotal;
    if (paidInput === '') return netTotal;
    return Math.max(0, Math.min(netTotal, Number(paidInput) || 0));
  }, [selectedCustomer, paidInput, netTotal]);

  const dueNum = Math.max(0, netTotal - paidNum);

  const handleSelectExistingCustomer = (party: Party) => {
    setSelectedCustomer({
      isWalkIn: false,
      partyId: party.id,
      customerCode: party.customerCode || '0000',
      name: party.name,
      address: party.address || 'ঠিকানা উল্লেখ নেই',
      phone: party.phone || 'নম্বর নেই',
      photoUrl: party.photoUrl,
    });
    setStep(2);
  };

  const handleSelectWalkIn = () => {
    setSelectedCustomer({
      isWalkIn: true,
      customerCode: 'নগদ',
      name: 'নগদ কাস্টমার',
      address: 'দোকান কাউন্টার',
      phone: '-',
    });
    setPaidInput('');
    setStep(2);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateNewCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!custName.trim() || !custAddress.trim() || !custPhone.trim()) {
      setCustError('দয়া করে নাম, ঠিকানা/গ্রাম এবং মোবাইল নাম্বার পূরণ করুন।');
      return;
    }
    const created = onAddParty({
      name: custName.trim(),
      address: custAddress.trim(),
      phone: custPhone.trim(),
      photoUrl: custPhoto || undefined,
      type: 'customer',
      customerCode: nextCustomerCode,
    });
    setCustName('');
    setCustAddress('');
    setCustPhone('');
    setCustPhoto('');
    setCustError('');
    setNewCustomerModalOpen(false);
    handleSelectExistingCustomer(created);
  };

  // Open Quantity Popup for selected product
  const openProductPopup = (product: CatalogProduct) => {
    setActiveProduct(product);
    setCustomQtyInput('');
    if (product.category === 'liquid') {
      setSelectedChip(LIQUID_CHIPS[5]); // 1 Liter default
      setCustomUnit('ml');
    } else if (product.category === 'packet') {
      setSelectedChip(PACKET_CHIPS[4]); // 1 Kg default
      setCustomUnit('g');
    } else {
      setSelectedChip(LOOSE_CHIPS[2]); // 1 Kg default
      setCustomUnit('kg');
    }
  };

  const getChipsForCategory = (cat: ProductCategory): QuickChip[] => {
    if (cat === 'liquid') return LIQUID_CHIPS;
    if (cat === 'packet') return PACKET_CHIPS;
    return LOOSE_CHIPS;
  };

  const computedPopupItem = useMemo(() => {
    if (!activeProduct) return { unitLabel: '', unitPrice: 0 };

    const customVal = Number(customQtyInput);
    if (customQtyInput.trim() && customVal > 0) {
      let mult = customVal;
      let unitLabel = `${toBengaliDigits(customVal)}`;
      let usePack = false;

      if (customUnit === 'g') {
        mult = customVal / 1000;
        unitLabel = `${toBengaliDigits(customVal)} গ্রাম`;
      } else if (customUnit === 'kg') {
        mult = customVal;
        unitLabel = `${toBengaliDigits(customVal)} কেজি`;
      } else if (customUnit === 'ml') {
        mult = customVal / 1000;
        unitLabel = `${toBengaliDigits(customVal)} মি.লি.`;
      } else if (customUnit === 'liter') {
        mult = customVal;
        unitLabel = `${toBengaliDigits(customVal)} লিটার`;
      } else if (customUnit === 'bosta') {
        mult = customVal * 50;
        unitLabel = `${toBengaliDigits(customVal)} বস্তা`;
      } else if (customUnit === 'pc') {
        mult = customVal;
        unitLabel = `${toBengaliDigits(customVal)} পিস`;
        usePack = true;
      }

      const rate = usePack && activeProduct.packPrice ? activeProduct.packPrice : activeProduct.mrp;
      return {
        unitLabel,
        unitPrice: Math.round(rate * mult),
      };
    }

    if (selectedChip) {
      const rate =
        selectedChip.usePackPrice && activeProduct.packPrice
          ? activeProduct.packPrice
          : activeProduct.mrp;
      return {
        unitLabel: selectedChip.unitLabel,
        unitPrice: Math.round(rate * selectedChip.multiplier),
      };
    }

    return { unitLabel: activeProduct.baseUnitLabel, unitPrice: activeProduct.mrp };
  }, [activeProduct, selectedChip, customQtyInput, customUnit]);

  const handleAddProductToMemo = () => {
    if (!activeProduct || computedPopupItem.unitPrice <= 0) return;
    const newItem: BillItem = {
      id: `memo-item-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: activeProduct.name,
      quantity: 1,
      unit: computedPopupItem.unitLabel,
      unitPrice: computedPopupItem.unitPrice,
      total: computedPopupItem.unitPrice,
    };
    setMemoItems((prev) => [...prev, newItem]);
    setActiveProduct(null);
    setProductQuery('');
  };

  const handleAddCustomProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Math.max(1, Number(customProdQty) || 1);
    const price = Math.max(1, Number(customProdPrice) || 0);
    if (!customProdName.trim() || price <= 0) return;

    const newItem: BillItem = {
      id: `memo-item-${Date.now()}`,
      name: customProdName.trim(),
      quantity: qty,
      unit: customProdUnit.trim() || 'পিস',
      unitPrice: price,
      total: qty * price,
    };
    setMemoItems((prev) => [...prev, newItem]);
    setCustomProdName('');
    setCustomProdQty('1');
    setCustomProdPrice('');
    setCustomProdOpen(false);
  };

  const adjustMemoItemQty = (itemId: string, delta: number) => {
    setMemoItems((prev) =>
      prev
        .map((item) => {
          if (item.id !== itemId) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          return {
            ...item,
            quantity: nextQty,
            total: nextQty * item.unitPrice,
          };
        })
        .filter((x): x is BillItem => x !== null)
    );
  };

  const removeMemoItem = (itemId: string) => {
    setMemoItems((prev) => prev.filter((i) => i.id !== itemId));
  };

  const handleSaveBill = (shouldPrint: boolean) => {
    if (!selectedCustomer || memoItems.length === 0 || netTotal <= 0) return;

    const paymentMethod: PaymentMethod =
      dueNum === 0 ? 'নগদ' : paidNum === 0 ? 'বাকি' : 'নগদ';

    const desc = memoItems
      .map((i) => `${i.name} (${toBengaliDigits(i.quantity)}×${i.unit})`)
      .join(', ');

    const created = onCreateTransaction({
      type: 'sale',
      partyId: selectedCustomer.partyId,
      customerCode: selectedCustomer.customerCode,
      partyName: selectedCustomer.name,
      partyPhone: selectedCustomer.phone === '-' ? '' : selectedCustomer.phone,
      partyAddress: selectedCustomer.address,
      description: desc,
      items: memoItems,
      subtotal,
      discount: discountNum,
      paidAmount: paidNum,
      paymentMethod,
      receiptPrinted: shouldPrint,
    });

    setLastInvoiceNo(created.invoiceNo);
    setSavedBanner(shouldPrint ? 'বিল সংরক্ষণ ও প্রিন্ট প্রস্তুত হচ্ছে...' : 'বিল সফলভাবে সংরক্ষিত হয়েছে!');

    if (shouldPrint) {
      setTimeout(() => {
        window.print();
        setSavedBanner(null);
        onSuccessNavigate();
      }, 220);
    } else {
      setTimeout(() => {
        setSavedBanner(null);
        onSuccessNavigate();
      }, 900);
    }
  };

  const whatsappHref = useMemo(() => {
    if (!selectedCustomer) return '#';
    const lines = [
      `*${settings.shopName}*`,
      `ক্রেতা: ${selectedCustomer.name} (আইডি: ${selectedCustomer.customerCode})`,
      `ঠিকানা: ${selectedCustomer.address}`,
      `তারিখ: ${formatRegistryDateTime(liveTime)}`,
      '----------------',
      ...memoItems.map(
        (i, idx) =>
          `${toBengaliDigits(idx + 1)}. ${i.name} (${toBengaliDigits(i.quantity)}×${i.unit}) = ${formatBDT(i.total)}`
      ),
      '----------------',
      `মোট বিল: ${formatBDT(subtotal)}`,
      ...(discountNum > 0 ? [`ডিসকাউন্ট: ${formatBDT(discountNum)}`] : []),
      `সর্বমোট: ${formatBDT(netTotal)}`,
      `নগদ জমা: ${formatBDT(paidNum)}`,
      `বাকি: ${formatBDT(dueNum)}`,
      '',
      'ধন্যবাদ।',
    ];
    const cleanPhone = selectedCustomer.phone.replace(/[^\d]/g, '');
    const waPhone =
      cleanPhone.startsWith('01') && cleanPhone.length === 11
        ? `88${cleanPhone}`
        : cleanPhone;
    const base = waPhone ? `https://wa.me/${waPhone}` : 'https://wa.me/';
    return `${base}?text=${encodeURIComponent(lines.join('\n'))}`;
  }, [selectedCustomer, settings.shopName, liveTime, memoItems, subtotal, discountNum, netTotal, paidNum, dueNum]);

  return (
    <>
      {/* Interactive Screen UI (Hidden during print) */}
      <div className="no-print space-y-5">
        {/* Top Title & 2-Step Indicator */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3">
            {step === 2 && (
              <button
                type="button"
                onClick={() => setStep(1)}
                aria-label="ক্রেতা পরিবর্তন করুন"
                className="min-h-[42px] min-w-[42px] rounded-2xl backdrop-blur-xl bg-white/70 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                নতুন বিল তৈরি
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                {step === 1
                  ? 'ধাপ ১/২ · ক্রেতা নির্বাচন বা নতুন প্রোফাইল তৈরি করুন'
                  : 'ধাপ ২/২ · পণ্য যোগ ও লাইভ ক্যাশ মেমো তৈরি করুন'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={`px-3 py-1.5 rounded-full border transition-colors ${
                step === 1
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'bg-white/60 dark:bg-white/[0.05] border-slate-900/10 dark:border-white/15 text-slate-600 dark:text-slate-300'
              }`}
            >
              ১. ক্রেতা
            </button>
            <span className="text-slate-400">→</span>
            <span
              className={`px-3 py-1.5 rounded-full border transition-colors ${
                step === 2
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'bg-white/60 dark:bg-white/[0.05] border-slate-900/10 dark:border-white/15 text-slate-500 dark:text-slate-400'
              }`}
            >
              ২. বিল ও মেমো
            </span>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {step === 1 ? (
            /* ================= STEP 1: CUSTOMER SELECTION ================= */
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className="space-y-5"
            >
              {/* Searchable Customer Input + Quick "+" New Customer Button */}
              <div className="rounded-3xl p-5 sm:p-6 backdrop-blur-2xl bg-white/65 dark:bg-white/[0.05] border border-slate-900/10 dark:border-white/15 space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      placeholder="ক্রেতার নাম, মোবাইল নাম্বার বা ৪ সংখ্যার আইডি (0001) লিখুন..."
                      className="w-full min-h-[48px] pl-11 pr-4 rounded-2xl bg-white/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm sm:text-base text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                  </div>

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.94 }}
                    onClick={() => {
                      setCustError('');
                      setNewCustomerModalOpen(true);
                    }}
                    aria-label="নতুন ক্রেতা প্রোফাইল তৈরি করুন"
                    title="নতুন ক্রেতা প্রোফাইল"
                    className="min-h-[48px] px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center gap-1.5 shadow-md shadow-emerald-600/20 shrink-0"
                  >
                    <Plus className="w-5 h-5" />
                    <span className="hidden sm:inline">নতুন ক্রেতা</span>
                  </motion.button>
                </div>

                {/* Walk-in Cash Customer Option */}
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={handleSelectWalkIn}
                  className="w-full min-h-[54px] px-4 py-3 rounded-2xl bg-gradient-to-r from-emerald-500/15 via-teal-500/10 to-sky-500/10 dark:from-emerald-500/20 dark:via-teal-500/10 dark:to-transparent border border-emerald-500/30 hover:border-emerald-500/50 flex items-center justify-between gap-3 transition-all"
                >
                  <div className="flex items-center gap-3 text-left">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                        নগদ কাস্টমার (Walk-in)
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300">
                        প্রোফাইল সেভ না করে সরাসরি সম্পূর্ণ নগদ বিক্রি করুন
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap shrink-0">
                    বেছে নিন →
                  </span>
                </motion.button>
              </div>

              {/* Matching Customers Grid */}
              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    নিবন্ধিত ক্রেতা তালিকা ({toBengaliDigits(filteredCustomers.length)} জন)
                  </h2>
                </div>

                {filteredCustomers.length === 0 ? (
                  <div className="rounded-3xl py-10 px-6 text-center backdrop-blur-xl bg-white/60 dark:bg-white/[0.04] border border-slate-900/10 dark:border-white/15 space-y-3">
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      কোনো ক্রেতা খুঁজে পাওয়া যায়নি। পাশে থাকা <span className="font-bold">+</span> বাটনে ক্লিক করে নতুন ক্রেতা যোগ করুন।
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {filteredCustomers.map((party) => (
                      <motion.button
                        key={party.id}
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.99 }}
                        onClick={() => handleSelectExistingCustomer(party)}
                        className="text-left rounded-3xl p-4 backdrop-blur-2xl bg-white/70 dark:bg-white/[0.055] border border-slate-900/10 dark:border-white/15 hover:border-emerald-500/40 flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {party.photoUrl ? (
                            <img
                              src={party.photoUrl}
                              alt={party.name}
                              className="w-11 h-11 rounded-full object-cover border border-emerald-500/30 shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-full bg-emerald-600/15 dark:bg-emerald-400/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 flex items-center justify-center font-bold text-sm shrink-0">
                              {party.name.slice(0, 1)}
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-mono-tabular text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                #{party.customerCode || '0000'}
                              </span>
                              <span className="text-base font-bold text-slate-900 dark:text-white truncate">
                                {party.name}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {party.address || 'ঠিকানা নেই'} · {party.phone || 'নম্বর নেই'}
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          {party.balance > 0 ? (
                            <div className="text-xs font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                              বাকি {formatBDT(party.balance)}
                            </div>
                          ) : (
                            <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                              পরিশোধিত
                            </div>
                          )}
                        </div>
                      </motion.button>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          ) : (
            /* ================= STEP 2: PRODUCT SEARCH + LIVE MEMO ================= */
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
            >
              {/* LEFT COLUMN: Product Search Bar & Catalog */}
              <div className="lg:col-span-6 space-y-4">
                <div className="rounded-3xl p-4 sm:p-5 backdrop-blur-2xl bg-white/65 dark:bg-white/[0.05] border border-slate-900/10 dark:border-white/15 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                      পণ্য খুঁজুন ও যোগ করুন
                    </h2>
                    <button
                      type="button"
                      onClick={() => setCustomProdOpen(true)}
                      className="min-h-[36px] px-3 rounded-xl bg-emerald-600/10 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-600/20 transition-colors whitespace-nowrap"
                    >
                      + কাস্টম পণ্য
                    </button>
                  </div>

                  {/* Product Search Bar */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={productQuery}
                      onChange={(e) => setProductQuery(e.target.value)}
                      placeholder="পণ্যের নাম লিখুন (যেমন: চাল, তেল, ডাল, আটা, চিনি)..."
                      className="w-full min-h-[46px] pl-10 pr-9 rounded-2xl bg-white/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                    {productQuery && (
                      <button
                        type="button"
                        onClick={() => setProductQuery('')}
                        aria-label="খোঁজা মুছুন"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 min-h-[34px] min-w-[34px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Matching Products with Thumbnail & MRP */}
                  <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                    {filteredProducts.length === 0 ? (
                      <div className="py-8 text-center space-y-2">
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                          "{productQuery}" নামে কোনো পণ্য তালিকায় নেই।
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setCustomProdName(productQuery);
                            setCustomProdOpen(true);
                          }}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                        >
                          "{productQuery}" কাস্টম পণ্য হিসেবে যোগ করুন
                        </button>
                      </div>
                    ) : (
                      filteredProducts.map((product) => {
                        const categoryLabel =
                          product.category === 'liquid'
                            ? 'তরল'
                            : product.category === 'packet'
                              ? 'প্যাকেট'
                              : 'খোলা';
                        return (
                          <motion.button
                            key={product.id}
                            type="button"
                            whileHover={{ x: 2 }}
                            whileTap={{ scale: 0.99 }}
                            onClick={() => openProductPopup(product)}
                            className="w-full text-left p-3 rounded-2xl bg-white/75 dark:bg-white/[0.045] hover:bg-emerald-500/10 dark:hover:bg-emerald-500/15 border border-slate-900/10 dark:border-white/10 hover:border-emerald-500/35 flex items-center justify-between gap-3 transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <ProductThumbnail product={product} />
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                  {product.name}
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                  <span>{categoryLabel}</span>
                                  <span aria-hidden="true"> · </span>
                                  <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                                    MRP {formatBDT(product.mrp)} / {product.baseUnitLabel}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <span className="w-8 h-8 rounded-xl bg-emerald-600/10 dark:bg-emerald-400/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                              <Plus className="w-4 h-4" />
                            </span>
                          </motion.button>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN: Live Memo Card (Sketch 4 layout) */}
              <div className="lg:col-span-6 rounded-3xl p-5 sm:p-6 backdrop-blur-2xl bg-white/75 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 shadow-xl space-y-4">
                {/* Memo Customer & Date Header */}
                <div className="pb-4 border-b border-slate-900/10 dark:border-white/10 flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {selectedCustomer?.photoUrl ? (
                      <img
                        src={selectedCustomer.photoUrl}
                        alt={selectedCustomer.name}
                        className="w-11 h-11 rounded-full object-cover border border-emerald-500/30 shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-emerald-600/15 dark:bg-emerald-400/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                        <UserCheck className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0 space-y-0.5 text-xs sm:text-sm">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular font-bold text-emerald-600 dark:text-emerald-400">
                          আইডি: {selectedCustomer?.customerCode}
                        </span>
                        <span aria-hidden="true" className="text-slate-400">·</span>
                        <span className="font-bold text-slate-900 dark:text-white truncate">
                          {selectedCustomer?.name}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 truncate">
                        ঠিকানা: {selectedCustomer?.address} · নাম্বার: {selectedCustomer?.phone}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">তারিখ ও সময়</div>
                    <div className="font-mono-tabular text-xs font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                      {formatRegistryDateTime(liveTime)}
                    </div>
                  </div>
                </div>

                {/* Itemized List: ক্রম | পণ্য | পরিমাণ | টাকা */}
                {memoItems.length === 0 ? (
                  <div className="py-10 text-center space-y-2">
                    <ShoppingBag className="w-9 h-9 mx-auto text-slate-400 dark:text-slate-500" />
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      এখনো কোনো পণ্য মেমোতে যোগ করা হয়নি। বাম পাশ থেকে পণ্য নির্বাচন করুন।
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-12 gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-1 pb-1 border-b border-slate-900/10 dark:border-white/10">
                      <div className="col-span-1">ক্রম</div>
                      <div className="col-span-5">পণ্য</div>
                      <div className="col-span-3 text-center">পরিমাণ</div>
                      <div className="col-span-3 text-right">টাকা</div>
                    </div>

                    <div className="divide-y divide-slate-900/5 dark:divide-white/5 max-h-64 overflow-y-auto">
                      <AnimatePresence initial={false}>
                        {memoItems.map((item, idx) => (
                          <motion.div
                            key={item.id}
                            layout
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, x: 16 }}
                            className="grid grid-cols-12 gap-2 items-center py-2.5 px-1 text-xs sm:text-sm"
                          >
                            <div className="col-span-1 font-mono-tabular text-slate-500 dark:text-slate-400">
                              {toBengaliDigits(idx + 1)}
                            </div>

                            <div className="col-span-5 min-w-0">
                              <div className="font-semibold text-slate-900 dark:text-white truncate">
                                {item.name}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {item.unit} ({formatBDT(item.unitPrice)})
                              </div>
                            </div>

                            <div className="col-span-3 flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => adjustMemoItemQty(item.id, -1)}
                                aria-label="পরিমাণ কমান"
                                className="w-7 h-7 rounded-lg bg-slate-900/5 dark:bg-white/10 hover:bg-slate-900/10 flex items-center justify-center text-slate-700 dark:text-slate-200"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-6 text-center font-semibold tabular-nums text-slate-900 dark:text-white">
                                {toBengaliDigits(item.quantity)}
                              </span>
                              <button
                                type="button"
                                onClick={() => adjustMemoItemQty(item.id, 1)}
                                aria-label="পরিমাণ বাড়ান"
                                className="w-7 h-7 rounded-lg bg-slate-900/5 dark:bg-white/10 hover:bg-slate-900/10 flex items-center justify-center text-slate-700 dark:text-slate-200"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="col-span-3 flex items-center justify-end gap-1.5">
                              <span className="font-bold tabular-nums text-slate-900 dark:text-white">
                                {formatBDT(item.total)}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeMemoItem(item.id)}
                                aria-label="পণ্য মুছুন"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  </div>
                )}

                {/* Bottom Calculation: মোট বিল, ডিসকাউন্ট, নগদ জমা, বাকি */}
                <div className="pt-3 border-t border-slate-900/10 dark:border-white/10 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between text-slate-700 dark:text-slate-200">
                    <span>মোট বিল</span>
                    <span className="font-bold tabular-nums">{formatBDT(subtotal)}</span>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <label
                      htmlFor="memo-discount"
                      className="text-slate-600 dark:text-slate-300"
                    >
                      ডিসকাউন্ট (৳)
                    </label>
                    <input
                      id="memo-discount"
                      type="number"
                      min="0"
                      max={subtotal}
                      value={discountInput}
                      onChange={(e) => setDiscountInput(e.target.value)}
                      className="w-28 min-h-[38px] px-3 rounded-xl bg-white/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-right font-semibold tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <label
                      htmlFor="memo-cash-paid"
                      className="text-emerald-700 dark:text-emerald-400 font-medium"
                    >
                      নগদ জমা (৳)
                    </label>
                    <input
                      id="memo-cash-paid"
                      type="number"
                      min="0"
                      max={netTotal}
                      disabled={selectedCustomer?.isWalkIn}
                      value={selectedCustomer?.isWalkIn ? String(netTotal) : paidInput}
                      placeholder={String(netTotal)}
                      onChange={(e) => setPaidInput(e.target.value)}
                      className="w-28 min-h-[38px] px-3 rounded-xl bg-white/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-right font-bold tabular-nums text-emerald-700 dark:text-emerald-300 disabled:opacity-65 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-900/10 dark:border-white/10 text-base font-bold">
                    <span className="text-amber-600 dark:text-amber-400">বাকি</span>
                    <span className="tabular-nums text-amber-600 dark:text-amber-400">
                      {formatBDT(dueNum)}
                    </span>
                  </div>
                </div>

                {savedBanner && (
                  <div className="rounded-xl px-3.5 py-2.5 bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{savedBanner}</span>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="space-y-2.5 pt-1">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    disabled={memoItems.length === 0 || netTotal <= 0}
                    onClick={() => handleSaveBill(true)}
                    className="w-full min-h-[48px] px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 disabled:pointer-events-none text-white text-sm sm:text-base font-semibold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 transition-colors"
                  >
                    <Printer className="w-4 h-4" />
                    <span>সেভ ও রশিদ প্রিন্ট করুন</span>
                  </motion.button>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <a
                      href={memoItems.length > 0 ? whatsappHref : undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-disabled={memoItems.length === 0}
                      onClick={(e) => {
                        if (memoItems.length === 0) e.preventDefault();
                      }}
                      className={`min-h-[44px] px-4 rounded-2xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/35 text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                        memoItems.length === 0 ? 'opacity-45 pointer-events-none' : ''
                      }`}
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>হোয়াটসঅ্যাপে পাঠান</span>
                    </a>

                    <button
                      type="button"
                      disabled={memoItems.length === 0 || netTotal <= 0}
                      onClick={() => handleSaveBill(false)}
                      className="min-h-[44px] px-4 rounded-2xl bg-slate-900/5 dark:bg-white/10 hover:bg-slate-900/10 dark:hover:bg-white/15 disabled:opacity-45 disabled:pointer-events-none text-slate-800 dark:text-white text-xs sm:text-sm font-semibold transition-colors"
                    >
                      শুধু সেভ করুন (প্রিন্ট ছাড়া)
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ================= NEW CUSTOMER PROFILE MODAL ================= */}
        <AnimatePresence>
          {newCustomerModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setNewCustomerModalOpen(false)}
                className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
              />
              <motion.form
                initial={{ opacity: 0, scale: 0.94, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 16 }}
                onSubmit={handleCreateNewCustomer}
                className="relative w-full max-w-md rounded-3xl p-6 backdrop-blur-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-900/10 dark:border-white/15 shadow-2xl space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      নতুন ক্রেতা প্রোফাইল
                    </h2>
                    <p className="text-xs font-mono-tabular text-emerald-600 dark:text-emerald-400 mt-0.5">
                      অটো আইডি: #{nextCustomerCode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNewCustomerModalOpen(false)}
                    aria-label="বন্ধ করুন"
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-900/5 dark:hover:bg-white/10"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Optional Circular Photo Upload */}
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="relative w-16 h-16 rounded-full bg-slate-100 dark:bg-white/10 border border-dashed border-slate-400 dark:border-white/25 flex items-center justify-center overflow-hidden shrink-0 hover:border-emerald-500 transition-colors"
                  >
                    {custPhoto ? (
                      <img
                        src={custPhoto}
                        alt="ক্রেতার ছবি"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Camera className="w-6 h-6 text-slate-500 dark:text-slate-300" />
                    )}
                  </button>
                  <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                    <div className="font-semibold text-slate-700 dark:text-slate-200">
                      ক্রেতার ছবি (ঐচ্ছিক)
                    </div>
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
                    >
                      {custPhoto ? 'ছবি পরিবর্তন করুন' : 'ছবি আপলোড করুন'}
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

                {custError && (
                  <div className="rounded-xl px-3.5 py-2.5 bg-rose-500/12 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{custError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    নাম *
                  </label>
                  <input
                    type="text"
                    value={custName}
                    onChange={(e) => {
                      setCustName(e.target.value);
                      if (custError) setCustError('');
                    }}
                    placeholder="যেমন: মোঃ আব্দুল্লাহ"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    ঠিকানা / গ্রাম *
                  </label>
                  <input
                    type="text"
                    value={custAddress}
                    onChange={(e) => {
                      setCustAddress(e.target.value);
                      if (custError) setCustError('');
                    }}
                    placeholder="যেমন: ২৪ নগর বা মহিপুর"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    মোবাইল নাম্বার *
                  </label>
                  <input
                    type="tel"
                    value={custPhone}
                    onChange={(e) => {
                      setCustPhone(e.target.value);
                      if (custError) setCustError('');
                    }}
                    placeholder="017XX-XXXXXX"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm font-mono-tabular text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[46px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>প্রোফাইল সেভ করে বিলে যান</span>
                </button>
              </motion.form>
            </div>
          )}
        </AnimatePresence>

        {/* ================= QUANTITY & UNIT SELECTOR POPUP ================= */}
        <AnimatePresence>
          {activeProduct && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setActiveProduct(null)}
                className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.93, y: 18 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.93, y: 18 }}
                transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                className="relative w-full max-w-md rounded-3xl p-6 backdrop-blur-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-900/10 dark:border-white/15 shadow-2xl space-y-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <ProductThumbnail product={activeProduct} />
                    <div className="min-w-0">
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                        {activeProduct.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {activeProduct.category === 'liquid'
                          ? 'তরল পণ্য'
                          : activeProduct.category === 'packet'
                            ? 'প্যাকেট পণ্য'
                            : 'খোলা পণ্য'}{' '}
                        · MRP {formatBDT(activeProduct.mrp)} / {activeProduct.baseUnitLabel}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveProduct(null)}
                    aria-label="বন্ধ করুন"
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-900/5 dark:hover:bg-white/10"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Quick-Select Chips */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    পরিমাণ নির্বাচন করুন
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {getChipsForCategory(activeProduct.category).map((chip) => {
                      const isChipSelected = !customQtyInput.trim() && selectedChip?.label === chip.label;
                      return (
                        <button
                          key={chip.label}
                          type="button"
                          onClick={() => {
                            setSelectedChip(chip);
                            setCustomQtyInput('');
                          }}
                          className={`min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold border transition-all ${
                            isChipSelected
                              ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                              : 'bg-slate-100/80 dark:bg-white/[0.06] border-slate-900/10 dark:border-white/15 text-slate-800 dark:text-slate-200 hover:border-emerald-500/40'
                          }`}
                        >
                          {chip.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Weight / Quantity Input */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    কাস্টম পরিমাণ লিখুন (ঐচ্ছিক)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0.1"
                      step="any"
                      value={customQtyInput}
                      onChange={(e) => setCustomQtyInput(e.target.value)}
                      placeholder="যেমন: 750 বা 2.5"
                      className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm font-semibold tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                    <select
                      value={customUnit}
                      onChange={(e) =>
                        setCustomUnit(
                          e.target.value as 'g' | 'kg' | 'ml' | 'liter' | 'pc' | 'bosta'
                        )
                      }
                      className="min-h-[44px] px-3 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    >
                      {activeProduct.category === 'liquid' ? (
                        <>
                          <option value="ml" className="bg-white dark:bg-slate-900">ml</option>
                          <option value="liter" className="bg-white dark:bg-slate-900">Liter</option>
                        </>
                      ) : activeProduct.category === 'packet' ? (
                        <>
                          <option value="g" className="bg-white dark:bg-slate-900">g (গ্রাম)</option>
                          <option value="kg" className="bg-white dark:bg-slate-900">Kg</option>
                          <option value="pc" className="bg-white dark:bg-slate-900">Pc (পিস)</option>
                        </>
                      ) : (
                        <>
                          <option value="g" className="bg-white dark:bg-slate-900">g (গ্রাম)</option>
                          <option value="kg" className="bg-white dark:bg-slate-900">Kg</option>
                          <option value="bosta" className="bg-white dark:bg-slate-900">বস্তা (৫০ কেজি)</option>
                        </>
                      )}
                    </select>
                  </div>
                </div>

                {/* Live Price Preview & Confirm */}
                <div className="rounded-2xl p-3.5 bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-600 dark:text-slate-300">নির্বাচিত পরিমাণ</div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {computedPopupItem.unitLabel}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-600 dark:text-slate-300">মূল্য</div>
                    <div className="text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {formatBDT(computedPopupItem.unitPrice)}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={computedPopupItem.unitPrice <= 0}
                  onClick={handleAddProductToMemo}
                  className="w-full min-h-[46px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-sm font-semibold transition-colors"
                >
                  মেমোতে যোগ করুন
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* ================= CUSTOM MANUAL PRODUCT MODAL ================= */}
        <AnimatePresence>
          {customProdOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setCustomProdOpen(false)}
                className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
              />
              <motion.form
                initial={{ opacity: 0, scale: 0.94, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 16 }}
                onSubmit={handleAddCustomProduct}
                className="relative w-full max-w-md rounded-3xl p-6 backdrop-blur-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-900/10 dark:border-white/15 shadow-2xl space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    কাস্টম পণ্য যোগ করুন
                  </h3>
                  <button
                    type="button"
                    onClick={() => setCustomProdOpen(false)}
                    aria-label="বন্ধ করুন"
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    পণ্যের নাম *
                  </label>
                  <input
                    type="text"
                    required
                    value={customProdName}
                    onChange={(e) => setCustomProdName(e.target.value)}
                    placeholder="যেমন: জিরা / বিস্কুট"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      পরিমাণ
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={customProdQty}
                      onChange={(e) => setCustomProdQty(e.target.value)}
                      className="w-full min-h-[42px] px-3 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm tabular-nums text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      একক
                    </label>
                    <input
                      type="text"
                      value={customProdUnit}
                      onChange={(e) => setCustomProdUnit(e.target.value)}
                      placeholder="পিস / কেজি"
                      className="w-full min-h-[42px] px-3 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      দর (৳) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={customProdPrice}
                      onChange={(e) => setCustomProdPrice(e.target.value)}
                      placeholder="0"
                      className="w-full min-h-[42px] px-3 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm tabular-nums text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[46px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
                >
                  মেমোতে যোগ করুন
                </button>
              </motion.form>
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* ================= FORMAL PRINTABLE B&W SHOP MEMO (@media print) ================= */}
      <div className="hidden print:block bg-white text-black p-6 max-w-2xl mx-auto">
        <div className="text-center border-b-2 border-black pb-3 mb-4">
          <h1 className="text-2xl font-bold">{settings.shopName}</h1>
          <p className="text-xs mt-1">{settings.tagline}</p>
          <p className="text-xs mt-0.5">
            {settings.address} · মোবাইল: {settings.phone}
          </p>
          <div className="inline-block border border-black px-3 py-0.5 text-xs font-bold mt-2">
            ক্যাশ মেমো / বিক্রয় রশিদ
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-xs mb-4 border-b border-black pb-3">
          <div className="space-y-1">
            <div>
              <strong>ক্রেতা আইডি:</strong> {selectedCustomer?.customerCode || '-'}
            </div>
            <div>
              <strong>নাম:</strong> {selectedCustomer?.name || '-'}
            </div>
            <div>
              <strong>ঠিকানা:</strong> {selectedCustomer?.address || '-'}
            </div>
            <div>
              <strong>মোবাইল:</strong> {selectedCustomer?.phone || '-'}
            </div>
          </div>
          <div className="text-right space-y-1">
            <div>
              <strong>মেমো নং:</strong> #{lastInvoiceNo}
            </div>
            <div>
              <strong>তারিখ ও সময়:</strong> {formatRegistryDateTime(liveTime)}
            </div>
            <div>
              <strong>বিক্রেতা:</strong> {settings.ownerName}
            </div>
          </div>
        </div>

        <table className="w-full border-collapse border border-black text-xs mb-4">
          <thead>
            <tr className="border-b border-black">
              <th className="border-r border-black p-2 text-center w-10">ক্রম</th>
              <th className="border-r border-black p-2 text-left">পণ্যের বিবরণ</th>
              <th className="border-r border-black p-2 text-center">পরিমাণ</th>
              <th className="border-r border-black p-2 text-right">দর</th>
              <th className="p-2 text-right">টাকা</th>
            </tr>
          </thead>
          <tbody>
            {memoItems.map((item, idx) => (
              <tr key={item.id} className="border-b border-black/40">
                <td className="border-r border-black p-2 text-center">
                  {toBengaliDigits(idx + 1)}
                </td>
                <td className="border-r border-black p-2">{item.name}</td>
                <td className="border-r border-black p-2 text-center">
                  {toBengaliDigits(item.quantity)} × {item.unit}
                </td>
                <td className="border-r border-black p-2 text-right tabular-nums">
                  {formatBDT(item.unitPrice)}
                </td>
                <td className="p-2 text-right font-semibold tabular-nums">
                  {formatBDT(item.total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex justify-end mb-10">
          <div className="w-56 text-xs space-y-1.5 border border-black p-3">
            <div className="flex justify-between">
              <span>মোট বিল:</span>
              <span className="tabular-nums">{formatBDT(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>ডিসকাউন্ট:</span>
              <span className="tabular-nums">{formatBDT(discountNum)}</span>
            </div>
            <div className="flex justify-between font-bold border-t border-black pt-1">
              <span>সর্বমোট:</span>
              <span className="tabular-nums">{formatBDT(netTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>নগদ জমা:</span>
              <span className="tabular-nums">{formatBDT(paidNum)}</span>
            </div>
            <div className="flex justify-between font-bold border-t border-black pt-1">
              <span>বাকি:</span>
              <span className="tabular-nums">{formatBDT(dueNum)}</span>
            </div>
          </div>
        </div>

        {/* Signature Lines */}
        <div className="grid grid-cols-2 gap-12 pt-10 text-xs">
          <div className="text-center">
            <div className="border-t border-black pt-1.5 font-semibold">
              ক্রেতার স্বাক্ষর
            </div>
          </div>
          <div className="text-center">
            <div className="border-t border-black pt-1.5 font-semibold">
              বিক্রেতার স্বাক্ষর
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
