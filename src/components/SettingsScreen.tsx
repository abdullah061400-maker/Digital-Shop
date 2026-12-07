import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Store,
  Sun,
  Moon,
  Calendar,
  Download,
  Upload,
  RotateCcw,
  Trash2,
  CheckCircle2,
  MapPin,
  Package,
  Users,
  Plus,
  Pencil,
  Search,
  Camera,
  X,
  Droplets,
  Scale,
  Lock,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import {
  BackgroundStyle,
  CatalogProduct,
  Party,
  ProductCategory,
  ShopDataExport,
  ShopSettings,
  WeatherCityKey,
} from '../types/shop';
import { BD_CITIES } from '../utils/weather';
import { formatBDT, toBengaliDigits } from '../utils/format';

interface SettingsScreenProps {
  settings: ShopSettings;
  products: CatalogProduct[];
  parties: Party[];
  onUpdateSettings: (patch: Partial<ShopSettings>) => void;
  onToggleTheme: () => void;
  onAddProduct: (
    payload: Omit<CatalogProduct, 'id' | 'keywords'> & { keywords?: string }
  ) => CatalogProduct;
  onUpdateProduct: (id: string, patch: Partial<Omit<CatalogProduct, 'id'>>) => void;
  onDeleteProduct: (id: string) => void;
  onUpdateParty: (
    id: string,
    patch: Partial<Pick<Party, 'name' | 'phone' | 'address' | 'photoUrl'>>
  ) => void;
  onExportData: () => ShopDataExport;
  onImportData: (data: ShopDataExport) => boolean;
  onResetDemoData: () => void;
  onClearAllData: () => void;
  onLockNow: () => void;
}

type SettingsSectionTab = 'shop' | 'products' | 'customers';

function ProductThumb({ product }: { product: CatalogProduct }) {
  const [imgErr, setImgErr] = useState(false);

  if (product.imageUrl && !imgErr) {
    return (
      <img
        src={product.imageUrl}
        alt={product.name}
        referrerPolicy="no-referrer"
        onError={() => setImgErr(true)}
        className="w-12 h-12 rounded-2xl object-cover border border-slate-900/10 dark:border-white/15 shrink-0 bg-slate-100 dark:bg-slate-800"
      />
    );
  }

  return (
    <div className="w-12 h-12 rounded-2xl bg-slate-900/[0.05] dark:bg-white/[0.07] border border-slate-900/10 dark:border-white/15 flex items-center justify-center shrink-0">
      {product.category === 'liquid' ? (
        <Droplets className="w-5 h-5 text-amber-500 dark:text-amber-300" />
      ) : product.category === 'packet' ? (
        <Package className="w-5 h-5 text-sky-500 dark:text-sky-300" />
      ) : (
        <Scale className="w-5 h-5 text-emerald-500 dark:text-emerald-300" />
      )}
    </div>
  );
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  products,
  parties,
  onUpdateSettings,
  onToggleTheme,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onUpdateParty,
  onExportData,
  onImportData,
  onResetDemoData,
  onClearAllData,
  onLockNow,
}) => {
  const [sectionTab, setSectionTab] = useState<SettingsSectionTab>('products');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'reset' | 'clear' | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // 1. Product Manager State
  const [prodSearch, setProdSearch] = useState('');
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<CatalogProduct | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState<ProductCategory>('loose');
  const [prodUnit, setProdUnit] = useState('কেজি');
  const [prodMrp, setProdMrp] = useState('');
  const [prodPackPrice, setProdPackPrice] = useState('');
  const [prodImage, setProdImage] = useState('');
  const [confirmDeleteProdId, setConfirmDeleteProdId] = useState<string | null>(null);
  const prodPhotoInputRef = useRef<HTMLInputElement | null>(null);

  // 2. Customer Profile Manager State
  const [custSearch, setCustSearch] = useState('');
  const [editingCustomer, setEditingCustomer] = useState<Party | null>(null);
  const [editCustName, setEditCustName] = useState('');
  const [editCustAddress, setEditCustAddress] = useState('');
  const [editCustPhone, setEditCustPhone] = useState('');
  const [editCustPhoto, setEditCustPhoto] = useState('');
  const [custEditError, setCustEditError] = useState('');
  const custPhotoInputRef = useRef<HTMLInputElement | null>(null);

  // 3. Security PIN Setup Modal State
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinDraft, setPinDraft] = useState('');
  const [pinError, setPinError] = useState('');

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 2600);
  };

  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.keywords.toLowerCase().includes(q)
    );
  }, [products, prodSearch]);

  const savedCustomers = useMemo(() => {
    const q = custSearch.trim().toLowerCase();
    return parties.filter((p) => {
      if (p.type !== 'customer') return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        (p.customerCode && p.customerCode.toLowerCase().includes(q))
      );
    });
  }, [parties, custSearch]);

  // Product Handlers
  const openAddProductModal = () => {
    setEditingProduct(null);
    setProdName('');
    setProdCategory('loose');
    setProdUnit('কেজি');
    setProdMrp('');
    setProdPackPrice('');
    setProdImage('');
    setProdModalOpen(true);
  };

  const openEditProductModal = (prod: CatalogProduct) => {
    setEditingProduct(prod);
    setProdName(prod.name);
    setProdCategory(prod.category);
    setProdUnit(prod.baseUnitLabel);
    setProdMrp(String(prod.mrp));
    setProdPackPrice(prod.packPrice ? String(prod.packPrice) : '');
    setProdImage(prod.imageUrl || '');
    setProdModalOpen(true);
  };

  const handleProdPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setProdImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const mrpVal = Number(prodMrp);
    if (!prodName.trim() || !mrpVal || mrpVal <= 0) return;

    const payload = {
      name: prodName.trim(),
      category: prodCategory,
      baseUnitLabel: prodUnit.trim() || 'কেজি',
      mrp: mrpVal,
      packPrice: prodPackPrice ? Number(prodPackPrice) : undefined,
      imageUrl: prodImage || undefined,
    };

    if (editingProduct) {
      onUpdateProduct(editingProduct.id, payload);
      showToast('পণ্যের তথ্য হালনাগাদ হয়েছে');
    } else {
      onAddProduct(payload);
      showToast('নতুন পণ্য যুক্ত হয়েছে');
    }
    setProdModalOpen(false);
  };

  // Customer Profile Editor Handlers
  const openEditCustomerModal = (party: Party) => {
    setEditingCustomer(party);
    setEditCustName(party.name);
    setEditCustAddress(party.address);
    setEditCustPhone(party.phone);
    setEditCustPhoto(party.photoUrl || '');
    setCustEditError('');
  };

  const handleCustPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setEditCustPhoto(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveCustomerEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer) return;
    if (!editCustName.trim() || !editCustAddress.trim() || !editCustPhone.trim()) {
      setCustEditError('নাম, গ্রাম/ঠিকানা ও মোবাইল নাম্বার পূরণ করুন।');
      return;
    }
    onUpdateParty(editingCustomer.id, {
      name: editCustName.trim(),
      address: editCustAddress.trim(),
      phone: editCustPhone.trim(),
      photoUrl: editCustPhoto || undefined,
    });
    setEditingCustomer(null);
    showToast('ক্রেতার প্রোফাইল আপডেট হয়েছে');
  };

  // Security PIN Handlers
  const handlePinToggle = () => {
    if (settings.pinEnabled) {
      onUpdateSettings({ pinEnabled: false });
      showToast('সিকিউরিটি পিন লক বন্ধ করা হয়েছে');
    } else {
      setPinDraft(settings.pinCode || '');
      setPinError('');
      setPinModalOpen(true);
    }
  };

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinDraft)) {
      setPinError('দয়া করে ইংরেজি ৪ সংখ্যার পিন দিন (যেমন: 1234)');
      return;
    }
    onUpdateSettings({ pinEnabled: true, pinCode: pinDraft });
    setPinModalOpen(false);
    showToast('৪ সংখ্যার পিন লক চালু হয়েছে');
  };

  // Backup Handlers
  const handleExport = () => {
    const payload = onExportData();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `abdullah-traders-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('ব্যাকআপ ফাইল ডাউনলোড হয়েছে');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as ShopDataExport;
      const ok = onImportData(parsed);
      showToast(ok ? 'ব্যাকআপ সফলভাবে রিস্টোর হয়েছে' : 'সঠিক ব্যাকআপ ফাইল নয়');
    } catch {
      showToast('ফাইল পড়তে সমস্যা হয়েছে');
    } finally {
      e.target.value = '';
    }
  };

  const isDark = settings.theme === 'dark';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            সেটিংস ও ম্যানেজমেন্ট
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            পণ্য ও দাম, ক্রেতা প্রোফাইল, দোকানের তথ্য, থিম এবং ব্যাকআপ
          </p>
        </div>

        {statusMessage && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{statusMessage}</span>
          </motion.div>
        )}
      </div>

      {/* 3-Tab Segmented Navigation */}
      <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl backdrop-blur-xl bg-white/65 dark:bg-white/[0.05] border border-slate-900/10 dark:border-white/15">
        {(
          [
            { id: 'products', label: 'পণ্য ম্যানেজমেন্ট', icon: Package },
            { id: 'customers', label: 'কাস্টমার প্রোফাইল', icon: Users },
            { id: 'shop', label: 'দোকান ও থিম', icon: Store },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = sectionTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSectionTab(tab.id)}
              className={`min-h-[44px] px-2.5 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                active
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/5'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {/* ================= TAB 1: PRODUCT & PRICE MANAGER ================= */}
        {sectionTab === 'products' && (
          <motion.div
            key="tab-products"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  placeholder="পণ্যের নাম দিয়ে খুঁজুন..."
                  className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl backdrop-blur-xl bg-white/75 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                onClick={openAddProductModal}
                className="min-h-[44px] px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>নতুন পণ্য যোগ করুন</span>
              </motion.button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredProducts.map((product) => {
                const catLabel =
                  product.category === 'liquid'
                    ? 'তরল'
                    : product.category === 'packet'
                      ? 'প্যাকেট'
                      : 'খোলা';
                return (
                  <div
                    key={product.id}
                    className="rounded-3xl p-4 backdrop-blur-2xl bg-white/70 dark:bg-white/[0.055] border border-slate-900/10 dark:border-white/15 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ProductThumb product={product} />
                      <div className="min-w-0">
                        <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                          {product.name}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          <span>{catLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {formatBDT(product.mrp)} / {product.baseUnitLabel}
                          </span>
                          {product.packPrice && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">পিস {formatBDT(product.packPrice)}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditProductModal(product)}
                        aria-label="পণ্য সম্পাদনা"
                        className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-900/5 dark:bg-white/10 hover:bg-emerald-500/15 text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>

                      {confirmDeleteProdId === product.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteProduct(product.id);
                            setConfirmDeleteProdId(null);
                            showToast('পণ্য মুছে ফেলা হয়েছে');
                          }}
                          className="min-h-[40px] px-2.5 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                        >
                          মুছুন
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteProdId(product.id)}
                          aria-label="পণ্য মুছুন"
                          className="min-h-[40px] min-w-[40px] rounded-xl text-rose-500 hover:bg-rose-500/10 flex items-center justify-center transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* ================= TAB 2: CUSTOMER PROFILE MANAGER ================= */}
        {sectionTab === 'customers' && (
          <motion.div
            key="tab-customers"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="space-y-4"
          >
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={custSearch}
                onChange={(e) => setCustSearch(e.target.value)}
                placeholder="ক্রেতার নাম, গ্রাম, মোবাইল বা আইডি দিয়ে খুঁজুন..."
                className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl backdrop-blur-xl bg-white/75 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            {savedCustomers.length === 0 ? (
              <div className="rounded-3xl py-10 text-center backdrop-blur-2xl bg-white/65 dark:bg-white/[0.05] border border-slate-900/10 dark:border-white/15 text-sm text-slate-500 dark:text-slate-400">
                কোনো সংরক্ষিত ক্রেতা পাওয়া যায়নি।
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {savedCustomers.map((customer) => (
                  <div
                    key={customer.id}
                    className="rounded-3xl p-4 backdrop-blur-2xl bg-white/70 dark:bg-white/[0.055] border border-slate-900/10 dark:border-white/15 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {customer.photoUrl ? (
                        <img
                          src={customer.photoUrl}
                          alt={customer.name}
                          className="w-12 h-12 rounded-full object-cover border border-emerald-500/35 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-full bg-emerald-600/15 dark:bg-emerald-400/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 flex items-center justify-center font-bold text-base shrink-0">
                          {customer.name.slice(0, 1)}
                        </div>
                      )}

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            #{customer.customerCode || '0000'}
                          </span>
                          <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                            {customer.name}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {customer.address || 'ঠিকানা নেই'} · {customer.phone || 'নম্বর নেই'}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openEditCustomerModal(customer)}
                      className="min-h-[40px] px-3.5 rounded-xl bg-slate-900/5 dark:bg-white/10 hover:bg-emerald-500/15 text-xs font-semibold text-slate-800 dark:text-white flex items-center gap-1.5 transition-colors shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>সম্পাদনা</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* ================= TAB 3: SHOP INFO, APPEARANCE, PIN & BACKUP ================= */}
        {sectionTab === 'shop' && (
          <motion.div
            key="tab-shop"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-5"
          >
            {/* Shop Information */}
            <section className="rounded-3xl p-5 sm:p-6 backdrop-blur-2xl bg-white/65 dark:bg-white/[0.05] border border-slate-900/10 dark:border-white/15 space-y-4">
              <div className="flex items-center gap-2.5">
                <Store className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  দোকানের তথ্য (হোম ও প্রিন্ট রশিদ)
                </h2>
              </div>

              <div className="space-y-3.5">
                <div>
                  <label
                    htmlFor="setting-shop-name"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                  >
                    দোকানের নাম
                  </label>
                  <input
                    id="setting-shop-name"
                    type="text"
                    value={settings.shopName}
                    onChange={(e) => onUpdateSettings({ shopName: e.target.value })}
                    placeholder="মেসার্স আব্দুল্লাহ ট্রেডার্স"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="setting-owner-name"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                    >
                      প্রোপ্রাইটর / মালিক
                    </label>
                    <input
                      id="setting-owner-name"
                      type="text"
                      value={settings.ownerName}
                      onChange={(e) => onUpdateSettings({ ownerName: e.target.value })}
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="setting-phone"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                    >
                      মোবাইল নম্বর
                    </label>
                    <input
                      id="setting-phone"
                      type="tel"
                      value={settings.phone}
                      onChange={(e) => onUpdateSettings({ phone: e.target.value })}
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="setting-address"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                  >
                    দোকানের ঠিকানা
                  </label>
                  <input
                    id="setting-address"
                    type="text"
                    value={settings.address}
                    onChange={(e) => onUpdateSettings({ address: e.target.value })}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label
                      htmlFor="setting-weather-city"
                      className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                    >
                      <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                      <span>আবহাওয়ার শহর</span>
                    </label>
                    <select
                      id="setting-weather-city"
                      value={settings.weatherCity}
                      onChange={(e) =>
                        onUpdateSettings({ weatherCity: e.target.value as WeatherCityKey })
                      }
                      className="w-full min-h-[42px] px-3 rounded-xl bg-white/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-xs sm:text-sm text-slate-900 dark:text-white"
                    >
                      {Object.values(BD_CITIES).map((c) => (
                        <option key={c.key} value={c.key} className="bg-white dark:bg-slate-900">
                          {c.nameBn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      <Calendar className="w-3.5 h-3.5 text-emerald-500" />
                      <span>হিজরি তারিখ সমন্বয়</span>
                    </label>
                    <div className="grid grid-cols-3 gap-1">
                      {([-1, 0, 1] as const).map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => onUpdateSettings({ hijriOffset: val })}
                          className={`min-h-[42px] rounded-xl text-xs font-semibold transition-colors ${
                            settings.hijriOffset === val
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-900/5 dark:bg-white/5 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {val === 0 ? '০' : val === 1 ? '+১' : '-১'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Appearance, Background Animation & Security PIN */}
            <section className="rounded-3xl p-5 sm:p-6 backdrop-blur-2xl bg-white/65 dark:bg-white/[0.05] border border-slate-900/10 dark:border-white/15 space-y-5">
              {/* Dark / Light Mode Toggle */}
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-slate-900/5 dark:bg-white/10 flex items-center justify-center text-amber-500 dark:text-emerald-400">
                    {isDark ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      থিম মোড ({isDark ? 'ডার্ক মোড' : 'লাইট মোড'})
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      রাত ও দিনের ব্যবহার অনুযায়ী পরিবর্তন করুন
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isDark}
                  aria-label="ডার্ক বা লাইট মোড পরিবর্তন"
                  onClick={onToggleTheme}
                  className={`relative w-14 h-8 rounded-full transition-colors p-1 shrink-0 ${
                    isDark ? 'bg-emerald-600' : 'bg-slate-300'
                  }`}
                >
                  <motion.span
                    layout
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    className={`block w-6 h-6 rounded-full bg-white shadow-md ${
                      isDark ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="h-px bg-slate-900/10 dark:bg-white/10" />

              {/* Background Animation Style Selector */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>ব্যাকগ্রাউন্ড অ্যানিমেশন স্টাইল</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'aurora', label: 'Aurora Glow' },
                      { id: 'particles', label: 'Subtle Particles' },
                      { id: 'minimal', label: 'Minimal Dark' },
                    ] as { id: BackgroundStyle; label: string }[]
                  ).map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => onUpdateSettings({ bgStyle: bg.id })}
                      className={`min-h-[42px] px-2 rounded-xl text-xs font-semibold transition-colors ${
                        settings.bgStyle === bg.id
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-slate-900/5 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-900/10 dark:hover:bg-white/10'
                      }`}
                    >
                      {bg.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-px bg-slate-900/10 dark:bg-white/10" />

              {/* 4-Digit Security PIN Lock Toggle */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-slate-900/5 dark:bg-white/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                      <Lock className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        ৪ সংখ্যার সিকিউরিটি পিন লক
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {settings.pinEnabled
                          ? 'চালু আছে — হিসাব সুরক্ষিত থাকবে'
                          : 'দোকানের হিসাব সুরক্ষিত রাখতে চালু করুন'}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.pinEnabled}
                    aria-label="পিন লক চালু বা বন্ধ করুন"
                    onClick={handlePinToggle}
                    className={`relative w-14 h-8 rounded-full transition-colors p-1 shrink-0 ${
                      settings.pinEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <motion.span
                      layout
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      className={`block w-6 h-6 rounded-full bg-white shadow-md ${
                        settings.pinEnabled ? 'translate-x-6' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {settings.pinEnabled && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPinDraft('');
                        setPinError('');
                        setPinModalOpen(true);
                      }}
                      className="min-h-[38px] px-3 rounded-xl bg-slate-900/5 dark:bg-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      পিন পরিবর্তন করুন
                    </button>
                    <button
                      type="button"
                      onClick={onLockNow}
                      className="min-h-[38px] px-3 rounded-xl bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 text-xs font-semibold"
                    >
                      এখনই লক করুন
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* Backup & Data Management */}
            <section className="lg:col-span-2 rounded-3xl p-5 sm:p-6 backdrop-blur-2xl bg-white/65 dark:bg-white/[0.05] border border-slate-900/10 dark:border-white/15 space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  ডেটা ব্যাকআপ ও রিস্টোর
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  পণ্য, ক্রেতার খাতা, লেনদেন এবং দোকানের সকল তথ্য JSON ফাইল হিসেবে সংরক্ষণ করুন।
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleExport}
                  className="min-h-[44px] px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Export JSON ব্যাকআপ</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[44px] px-4 rounded-2xl bg-slate-900/5 dark:bg-white/10 hover:bg-slate-900/10 dark:hover:bg-white/15 text-slate-800 dark:text-white text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  <span>Import JSON রিস্টোর</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportFile}
                  className="hidden"
                />

                {confirmAction === 'reset' ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onResetDemoData();
                        setConfirmAction(null);
                        showToast('নমুনা তথ্য পুনঃস্থাপিত হয়েছে');
                      }}
                      className="min-h-[44px] px-3.5 rounded-2xl bg-amber-600 text-white text-xs font-semibold"
                    >
                      নিশ্চিত রিসেট করুন
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction(null)}
                      className="min-h-[44px] px-3.5 rounded-2xl bg-slate-200 dark:bg-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      বাতিল
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmAction('reset')}
                    className="min-h-[44px] px-4 rounded-2xl bg-slate-900/5 dark:bg-white/10 hover:bg-amber-500/15 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>নমুনা ডেটা ফিরিয়ে আনুন</span>
                  </button>
                )}

                {confirmAction === 'clear' ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClearAllData();
                        setConfirmAction(null);
                        showToast('সকল হিসাব ও নোট মুছে ফেলা হয়েছে');
                      }}
                      className="min-h-[44px] px-3.5 rounded-2xl bg-rose-600 text-white text-xs font-semibold"
                    >
                      নিশ্চিত সব মুছুন
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction(null)}
                      className="min-h-[44px] px-3.5 rounded-2xl bg-slate-200 dark:bg-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      বাতিল
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmAction('clear')}
                    className="min-h-[44px] px-4 rounded-2xl text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>সব হিসাব পরিষ্কার করুন</span>
                  </button>
                )}
              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= ADD / EDIT PRODUCT MODAL ================= */}
      <AnimatePresence>
        {prodModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setProdModalOpen(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              onSubmit={handleSaveProduct}
              className="relative w-full max-w-md rounded-3xl p-6 backdrop-blur-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-900/10 dark:border-white/15 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {editingProduct ? 'পণ্য সম্পাদনা করুন' : 'নতুন পণ্য যোগ করুন'}
                </h2>
                <button
                  type="button"
                  onClick={() => setProdModalOpen(false)}
                  aria-label="বন্ধ করুন"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Product Photo Upload */}
              <div className="flex items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => prodPhotoInputRef.current?.click()}
                  className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-white/10 border border-dashed border-slate-400 dark:border-white/25 flex items-center justify-center overflow-hidden shrink-0"
                >
                  {prodImage ? (
                    <img src={prodImage} alt="পণ্যের ছবি" className="w-full h-full object-cover" />
                  ) : (
                    <Camera className="w-5 h-5 text-slate-500 dark:text-slate-300" />
                  )}
                </button>
                <div className="text-xs">
                  <button
                    type="button"
                    onClick={() => prodPhotoInputRef.current?.click()}
                    className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    পণ্যের ছবি আপলোড করুন (ঐচ্ছিক)
                  </button>
                </div>
                <input
                  ref={prodPhotoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleProdPhotoUpload}
                  className="hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  পণ্যের নাম *
                </label>
                <input
                  type="text"
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="যেমন: মিনিকেট চাল"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  ধরন (Category)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'liquid', label: 'তরল', defaultUnit: 'লিটার' },
                      { id: 'packet', label: 'প্যাকেট', defaultUnit: 'কেজি' },
                      { id: 'loose', label: 'খোলা', defaultUnit: 'কেজি' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setProdCategory(cat.id);
                        setProdUnit(cat.defaultUnit);
                      }}
                      className={`min-h-[38px] rounded-xl text-xs font-semibold transition-colors ${
                        prodCategory === cat.id
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    মূল একক
                  </label>
                  <input
                    type="text"
                    required
                    value={prodUnit}
                    onChange={(e) => setProdUnit(e.target.value)}
                    placeholder="কেজি / লিটার / পিস"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    দর / MRP (৳) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={prodMrp}
                    onChange={(e) => setProdMrp(e.target.value)}
                    placeholder="0"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm font-bold tabular-nums text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {prodCategory === 'packet' && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    প্যাকেট / পিস মূল্য (৳) (ঐচ্ছিক)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={prodPackPrice}
                    onChange={(e) => setProdPackPrice(e.target.value)}
                    placeholder="যেমন: ৮০"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm tabular-nums text-slate-900 dark:text-white"
                  />
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[46px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
              >
                {editingProduct ? 'পরিবর্তন সেভ করুন' : 'পণ্য যুক্ত করুন'}
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* ================= EDIT CUSTOMER PROFILE MODAL ================= */}
      <AnimatePresence>
        {editingCustomer && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingCustomer(null)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              onSubmit={handleSaveCustomerEdit}
              className="relative w-full max-w-md rounded-3xl p-6 backdrop-blur-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-900/10 dark:border-white/15 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    ক্রেতার প্রোফাইল সম্পাদনা
                  </h2>
                  <p className="text-xs font-mono-tabular text-emerald-600 dark:text-emerald-400">
                    আইডি: #{editingCustomer.customerCode || '0000'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingCustomer(null)}
                  aria-label="বন্ধ করুন"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => custPhotoInputRef.current?.click()}
                  className="w-16 h-16 rounded-full bg-slate-100 dark:bg-white/10 border border-dashed border-slate-400 dark:border-white/25 flex items-center justify-center overflow-hidden shrink-0"
                >
                  {editCustPhoto ? (
                    <img
                      src={editCustPhoto}
                      alt="ক্রেতার ছবি"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Camera className="w-6 h-6 text-slate-500 dark:text-slate-300" />
                  )}
                </button>
                <div className="text-xs">
                  <button
                    type="button"
                    onClick={() => custPhotoInputRef.current?.click()}
                    className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    {editCustPhoto ? 'ছবি পরিবর্তন করুন' : 'ছবি আপলোড করুন'}
                  </button>
                </div>
                <input
                  ref={custPhotoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleCustPhotoUpload}
                  className="hidden"
                />
              </div>

              {custEditError && (
                <div className="rounded-xl px-3.5 py-2 bg-rose-500/12 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{custEditError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  নাম *
                </label>
                <input
                  type="text"
                  value={editCustName}
                  onChange={(e) => setEditCustName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  গ্রাম / ঠিকানা *
                </label>
                <input
                  type="text"
                  value={editCustAddress}
                  onChange={(e) => setEditCustAddress(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  মোবাইল নাম্বার *
                </label>
                <input
                  type="tel"
                  value={editCustPhone}
                  onChange={(e) => setEditCustPhone(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-sm font-mono-tabular text-slate-900 dark:text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[46px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
              >
                প্রোফাইল সেভ করুন
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* ================= SET 4-DIGIT SECURITY PIN MODAL ================= */}
      <AnimatePresence>
        {pinModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPinModalOpen(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              onSubmit={handleSavePin}
              className="relative w-full max-w-sm rounded-3xl p-6 backdrop-blur-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-900/10 dark:border-white/15 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  ৪ সংখ্যার পিন সেট করুন
                </h2>
                <button
                  type="button"
                  onClick={() => setPinModalOpen(false)}
                  aria-label="বন্ধ করুন"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {pinError && (
                <div className="rounded-xl px-3.5 py-2 bg-rose-500/12 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-semibold">
                  {pinError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  ৪ সংখ্যার গোপন পিন (ইংরেজি অঙ্ক, যেমন: 1234)
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  autoFocus
                  value={pinDraft}
                  onChange={(e) => {
                    const clean = e.target.value.replace(/\D/g, '').slice(0, 4);
                    setPinDraft(clean);
                    setPinError('');
                  }}
                  placeholder="••••"
                  className="w-full min-h-[48px] px-4 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 text-center text-2xl tracking-[0.6em] font-mono-tabular text-slate-900 dark:text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full min-h-[46px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
              >
                পিন চালু করুন ({toBengaliDigits(pinDraft.length)}/৪)
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
