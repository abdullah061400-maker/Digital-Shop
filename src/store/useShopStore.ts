import { useState, useEffect, useCallback } from 'react';
import {
  ShopSettings,
  ShopNote,
  Transaction,
  Party,
  BillItem,
  PaymentMethod,
  TransactionType,
  PartyType,
  ShopDataExport,
  CatalogProduct,
} from '../types/shop';
import { SHOP_PRODUCTS } from '../data/products';

const STORAGE_KEY = 'abdullah_traders_ledger_v4';

const DEFAULT_SETTINGS: ShopSettings = {
  shopName: 'মেসার্স আব্দুল্লাহ ট্রেডার্স',
  ownerName: 'মোঃ আব্দুল্লাহ',
  phone: '০১৭০০-০০০০০০',
  address: 'মেইন রোড, চকবাজার, ঢাকা',
  tagline: 'বিশ্বস্ততা ও সততার সাথে পাইকারি ও খুচরা বিক্রয়',
  theme: 'dark',
  bgStyle: 'aurora',
  hijriOffset: 0,
  weatherCity: 'dhaka',
  pinEnabled: false,
  pinCode: '',
};

const nowDate = new Date();
const todayAt = (hour: number, minute: number) => {
  const d = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate(), hour, minute, 0, 0);
  return d.toISOString();
};
const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();
const daysAgo = (d: number) => new Date(now - d * 86400 * 1000).toISOString();

const INITIAL_NOTES: ShopNote[] = [
  {
    id: 'note-1',
    text: 'মিনিকেট চাল ৫০ বস্তা অর্ডার দিতে হবে',
    completed: false,
    createdAt: hoursAgo(2),
  },
  {
    id: 'note-2',
    text: 'সয়াবিন তেলের কার্টন মিলিয়ে দেখা',
    completed: false,
    createdAt: hoursAgo(5),
  },
  {
    id: 'note-3',
    text: 'দোকানের মাসিক বিদ্যুৎ বিল পরিশোধ',
    completed: true,
    createdAt: daysAgo(1),
  },
];

const INITIAL_PARTIES: Party[] = [
  {
    id: 'party-1',
    customerCode: '0001',
    name: 'আব্দুল্লাহ',
    phone: '01711-234567',
    address: '২৪ নগর',
    type: 'customer',
    balance: 2500,
    updatedAt: todayAt(9, 15),
    entries: [
      {
        id: 'le-1',
        type: 'debit',
        amount: 2500,
        note: 'মিনিকেট চাল ও ডাল (বিল #INV-১০০৫)',
        date: todayAt(9, 15),
        transactionId: 'tx-5',
      },
    ],
  },
  {
    id: 'party-2',
    customerCode: '0002',
    name: 'মাতিন',
    phone: '01819-876543',
    address: 'মহিপুর',
    type: 'customer',
    balance: 1850,
    updatedAt: todayAt(10, 5),
    entries: [
      {
        id: 'le-2',
        type: 'debit',
        amount: 1850,
        note: 'সয়াবিন তেল ও চিনি (বিল #INV-১০০৬)',
        date: todayAt(10, 5),
        transactionId: 'tx-6',
      },
    ],
  },
  {
    id: 'party-3',
    customerCode: '0003',
    name: 'হাজী করিম স্টোর',
    phone: '01912-345678',
    address: 'নয়াবাজার',
    type: 'customer',
    balance: 14500,
    updatedAt: daysAgo(1),
    entries: [
      {
        id: 'le-3',
        type: 'debit',
        amount: 24500,
        note: 'চাল ও ডাল ক্রয় (বিল #INV-১০০১)',
        date: daysAgo(2),
        transactionId: 'tx-1',
      },
      {
        id: 'le-4',
        type: 'credit',
        amount: 10000,
        note: 'নগদ জমা',
        date: daysAgo(1),
        transactionId: 'tx-2',
      },
    ],
  },
  {
    id: 'party-4',
    customerCode: '0004',
    name: 'রহিম উদ্দিন',
    phone: '01722-556677',
    address: 'তালতলী',
    type: 'customer',
    balance: 5400,
    updatedAt: daysAgo(1),
    entries: [
      {
        id: 'le-7',
        type: 'debit',
        amount: 5400,
        note: 'সরিষার তেল, চাল ও মসুর ডাল (বিল #INV-১০০৮)',
        date: daysAgo(1),
        transactionId: 'tx-8',
      },
      {
        id: 'le-8',
        type: 'credit',
        amount: 300,
        note: 'নগদ জমা',
        date: daysAgo(2),
      },
    ],
  },
  {
    id: 'party-5',
    customerCode: '0005',
    name: 'করিম মিয়া',
    phone: '01833-445566',
    address: 'বাইপুর',
    type: 'customer',
    balance: 3200,
    updatedAt: daysAgo(2),
    entries: [
      {
        id: 'le-9',
        type: 'debit',
        amount: 3200,
        note: 'চিনি, আটা ও চা পাতা (বিল #INV-১০০৯)',
        date: daysAgo(2),
        transactionId: 'tx-9',
      },
    ],
  },
  {
    id: 'party-6',
    customerCode: 'SUP-01',
    name: 'বিসমিল্লাহ অটো রাইস মিল',
    phone: '01612-998877',
    address: 'দিনাজপুর রোড',
    type: 'supplier',
    balance: 32000,
    updatedAt: daysAgo(3),
    entries: [
      {
        id: 'le-5',
        type: 'debit',
        amount: 82000,
        note: 'মিনিকেট ও নাজিরশাইল চাল ক্রয়',
        date: daysAgo(4),
      },
      {
        id: 'le-6',
        type: 'credit',
        amount: 50000,
        note: 'ব্যাংক ট্রান্সফার পরিশোধ',
        date: daysAgo(3),
      },
    ],
  },
];

const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-5',
    invoiceNo: 'INV-১০০৫',
    customerCode: '0001',
    type: 'sale',
    partyId: 'party-1',
    partyName: 'আব্দুল্লাহ',
    partyPhone: '01711-234567',
    partyAddress: '২৪ নগর',
    description: 'মিনিকেট চাল ৩ বস্তা ও মসুর ডাল ১০ কেজি',
    items: [
      {
        id: 'item-51',
        name: 'মিনিকেট চাল (২৫ কেজি)',
        quantity: 3,
        unit: 'বস্তা',
        unitPrice: 1850,
        total: 5550,
      },
      {
        id: 'item-52',
        name: 'মসুর ডাল (দেশি)',
        quantity: 10,
        unit: 'কেজি',
        unitPrice: 120,
        total: 1200,
      },
    ],
    subtotal: 6750,
    discount: 250,
    totalAmount: 6500,
    paidAmount: 4000,
    dueAmount: 2500,
    paymentMethod: 'নগদ',
    receiptPrinted: true,
    createdAt: todayAt(9, 15),
  },
  {
    id: 'tx-6',
    invoiceNo: 'INV-১০০৬',
    customerCode: '0002',
    type: 'sale',
    partyId: 'party-2',
    partyName: 'মাতিন',
    partyPhone: '01819-876543',
    partyAddress: 'মহিপুর',
    description: 'সয়াবিন তেল ৫ লিটার ও চিনি ১৫ কেজি',
    items: [
      {
        id: 'item-61',
        name: 'সয়াবিন তেল (৫ লিটার)',
        quantity: 4,
        unit: 'বোতল',
        unitPrice: 850,
        total: 3400,
      },
      {
        id: 'item-62',
        name: 'সাদা চিনি',
        quantity: 15,
        unit: 'কেজি',
        unitPrice: 130,
        total: 1950,
      },
    ],
    subtotal: 5350,
    discount: 0,
    totalAmount: 5350,
    paidAmount: 3500,
    dueAmount: 1850,
    paymentMethod: 'বিকাশ',
    receiptPrinted: false,
    createdAt: todayAt(10, 5),
  },
  {
    id: 'tx-7',
    invoiceNo: 'INV-১০০৭',
    customerCode: '0004',
    type: 'sale',
    partyName: 'রফিকুল ইসলাম',
    partyPhone: '01755-112233',
    partyAddress: 'শিবগঞ্জ বাজার',
    description: 'আটা, লবণ ও আলু',
    items: [
      {
        id: 'item-71',
        name: 'তীর আটা (২ কেজি)',
        quantity: 10,
        unit: 'প্যাকেট',
        unitPrice: 115,
        total: 1150,
      },
      {
        id: 'item-72',
        name: 'আয়োডিন লবণ',
        quantity: 12,
        unit: 'কেজি',
        unitPrice: 40,
        total: 480,
      },
    ],
    subtotal: 1630,
    discount: 30,
    totalAmount: 1600,
    paidAmount: 1600,
    dueAmount: 0,
    paymentMethod: 'নগদ',
    receiptPrinted: false,
    createdAt: todayAt(10, 22),
  },
  {
    id: 'tx-1',
    invoiceNo: 'INV-১০০১',
    customerCode: '0003',
    type: 'sale',
    partyId: 'party-3',
    partyName: 'হাজী করিম স্টোর',
    partyPhone: '01912-345678',
    partyAddress: 'নয়াবাজার',
    description: 'মিনিকেট চাল ১০ বস্তা, মসুর ডাল ২ বস্তা',
    items: [
      {
        id: 'item-1',
        name: 'মিনিকেট চাল (২৫ কেজি)',
        quantity: 10,
        unit: 'বস্তা',
        unitPrice: 1850,
        total: 18500,
      },
      {
        id: 'item-2',
        name: 'মসুর ডাল (দেশি)',
        quantity: 50,
        unit: 'কেজি',
        unitPrice: 120,
        total: 6000,
      },
    ],
    subtotal: 24500,
    discount: 0,
    totalAmount: 24500,
    paidAmount: 0,
    dueAmount: 24500,
    paymentMethod: 'বাকি',
    receiptPrinted: true,
    createdAt: daysAgo(2),
  },
  {
    id: 'tx-2',
    invoiceNo: 'COL-১০০২',
    customerCode: '0003',
    type: 'collection',
    partyId: 'party-3',
    partyName: 'হাজী করিম স্টোর',
    partyPhone: '01912-345678',
    partyAddress: 'নয়াবাজার',
    description: 'বকেয়া বিল থেকে আংশিক নগদ আদায়',
    subtotal: 10000,
    discount: 0,
    totalAmount: 10000,
    paidAmount: 10000,
    dueAmount: 0,
    paymentMethod: 'নগদ',
    receiptPrinted: true,
    createdAt: daysAgo(1),
  },
  {
    id: 'tx-8',
    invoiceNo: 'INV-১০০৮',
    customerCode: '0004',
    type: 'sale',
    partyId: 'party-4',
    partyName: 'রহিম উদ্দিন',
    partyPhone: '01722-556677',
    partyAddress: 'তালতলী',
    description: 'সরিষার তেল, মিনিকেট চাল ও মসুর ডাল',
    items: [
      {
        id: 'item-81',
        name: 'খাঁটি সরিষার তেল',
        quantity: 2,
        unit: '৫ লিটার',
        unitPrice: 1300,
        total: 2600,
      },
      {
        id: 'item-82',
        name: 'মিনিকেট চাল (প্রিমিয়াম)',
        quantity: 2,
        unit: '২০ কেজি',
        unitPrice: 1400,
        total: 2800,
      },
    ],
    subtotal: 5400,
    discount: 0,
    totalAmount: 5400,
    paidAmount: 0,
    dueAmount: 5400,
    paymentMethod: 'বাকি',
    receiptPrinted: true,
    createdAt: daysAgo(1),
  },
  {
    id: 'tx-9',
    invoiceNo: 'INV-১০০৯',
    customerCode: '0005',
    type: 'sale',
    partyId: 'party-5',
    partyName: 'করিম মিয়া',
    partyPhone: '01833-445566',
    partyAddress: 'বাইপুর',
    description: 'সাদা চিনি ও তীর আটা',
    items: [
      {
        id: 'item-91',
        name: 'সাদা চিনি (ফ্রেশ)',
        quantity: 1,
        unit: '২০ কেজি',
        unitPrice: 2700,
        total: 2700,
      },
      {
        id: 'item-92',
        name: 'তীর / ফ্রেশ আটা',
        quantity: 1,
        unit: '১০ কেজি',
        unitPrice: 500,
        total: 500,
      },
    ],
    subtotal: 3200,
    discount: 0,
    totalAmount: 3200,
    paidAmount: 0,
    dueAmount: 3200,
    paymentMethod: 'বাকি',
    receiptPrinted: false,
    createdAt: daysAgo(2),
  },
];

interface PersistedState {
  settings: ShopSettings;
  notes: ShopNote[];
  transactions: Transaction[];
  parties: Party[];
  products: CatalogProduct[];
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        settings: DEFAULT_SETTINGS,
        notes: INITIAL_NOTES,
        transactions: INITIAL_TRANSACTIONS,
        parties: INITIAL_PARTIES,
        products: SHOP_PRODUCTS,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      notes: Array.isArray(parsed.notes) ? parsed.notes : INITIAL_NOTES,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : INITIAL_TRANSACTIONS,
      parties: Array.isArray(parsed.parties) ? parsed.parties : INITIAL_PARTIES,
      products:
        Array.isArray(parsed.products) && parsed.products.length > 0
          ? parsed.products
          : SHOP_PRODUCTS,
    };
  } catch {
    return {
      settings: DEFAULT_SETTINGS,
      notes: INITIAL_NOTES,
      transactions: INITIAL_TRANSACTIONS,
      parties: INITIAL_PARTIES,
      products: SHOP_PRODUCTS,
    };
  }
}

export function useShopStore() {
  const [state, setState] = useState<PersistedState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  // Sync html.dark class with settings.theme
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.theme]);

  const updateSettings = useCallback((patch: Partial<ShopSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  }, []);

  // Notes CRUD
  const addNote = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const newNote: ShopNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: trimmed,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      notes: [newNote, ...prev.notes],
    }));
  }, []);

  const toggleNote = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === id ? { ...n, completed: !n.completed } : n)),
    }));
  }, []);

  const deleteNote = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
  }, []);

  const clearCompletedNotes = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => !n.completed),
    }));
  }, []);

  const getNextCustomerCode = useCallback((partiesList: Party[]): string => {
    let maxNum = 0;
    for (const p of partiesList) {
      if (p.type === 'customer' && p.customerCode && /^\d+$/.test(p.customerCode)) {
        const val = parseInt(p.customerCode, 10);
        if (val > maxNum) maxNum = val;
      }
    }
    const customerCount = partiesList.filter((p) => p.type === 'customer').length;
    const next = Math.max(maxNum, customerCount) + 1;
    return String(next).padStart(4, '0');
  }, []);

  // Parties CRUD
  const addParty = useCallback(
    (payload: {
      name: string;
      phone: string;
      address: string;
      type: PartyType;
      initialBalance?: number;
      photoUrl?: string;
      customerCode?: string;
    }): Party => {
      const initialBal = Math.max(0, Number(payload.initialBalance) || 0);
      const nowIso = new Date().toISOString();
      const assignedCode =
        payload.customerCode ||
        (payload.type === 'customer'
          ? getNextCustomerCode(state.parties)
          : `SUP-${String(state.parties.filter((p) => p.type === 'supplier').length + 1).padStart(2, '0')}`);

      const newParty: Party = {
        id: `party-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        customerCode: assignedCode,
        name: payload.name.trim(),
        phone: payload.phone.trim(),
        address: payload.address.trim(),
        photoUrl: payload.photoUrl,
        type: payload.type,
        balance: initialBal,
        updatedAt: nowIso,
        entries:
          initialBal > 0
            ? [
                {
                  id: `le-${Date.now()}`,
                  type: 'debit',
                  amount: initialBal,
                  note: 'পূর্বের জের (প্রারম্ভিক হিসাব)',
                  date: nowIso,
                },
              ]
            : [],
      };
      setState((prev) => ({
        ...prev,
        parties: [newParty, ...prev.parties],
      }));
      return newParty;
    },
    [getNextCustomerCode, state.parties]
  );

  const updateParty = useCallback(
    (
      id: string,
      patch: Partial<Pick<Party, 'name' | 'phone' | 'address' | 'photoUrl'>>
    ) => {
      setState((prev) => ({
        ...prev,
        parties: prev.parties.map((p) =>
          p.id === id
            ? {
                ...p,
                ...patch,
                updatedAt: new Date().toISOString(),
              }
            : p
        ),
      }));
    },
    []
  );

  // Products CRUD
  const addProduct = useCallback(
    (payload: Omit<CatalogProduct, 'id' | 'keywords'> & { keywords?: string }): CatalogProduct => {
      const newProd: CatalogProduct = {
        id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        name: payload.name.trim(),
        keywords: payload.keywords?.trim() || payload.name.trim(),
        category: payload.category,
        mrp: Math.max(1, Number(payload.mrp) || 1),
        baseUnitLabel: payload.baseUnitLabel,
        packPrice: payload.packPrice ? Math.max(1, Number(payload.packPrice)) : undefined,
        imageUrl: payload.imageUrl,
      };
      setState((prev) => ({
        ...prev,
        products: [newProd, ...prev.products],
      }));
      return newProd;
    },
    []
  );

  const updateProduct = useCallback(
    (id: string, patch: Partial<Omit<CatalogProduct, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        products: prev.products.map((prod) =>
          prod.id === id
            ? {
                ...prod,
                ...patch,
                keywords: patch.name ? `${patch.name} ${prod.keywords}` : prod.keywords,
              }
            : prod
        ),
      }));
    },
    []
  );

  const deleteProduct = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.filter((prod) => prod.id !== id),
    }));
  }, []);

  const deleteParty = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      parties: prev.parties.filter((p) => p.id !== id),
    }));
  }, []);

  const addPartyEntry = useCallback(
    (partyId: string, entryType: 'debit' | 'credit', amount: number, note: string) => {
      if (amount <= 0) return;
      const nowIso = new Date().toISOString();
      const entryId = `le-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      setState((prev) => {
        const targetParty = prev.parties.find((p) => p.id === partyId);
        if (!targetParty) return prev;

        const isCredit = entryType === 'credit';
        const isCustomer = targetParty.type === 'customer';
        const newTxId = isCredit ? `tx-${Date.now()}` : undefined;
        const txNo = isCredit
          ? `${isCustomer ? 'COL' : 'PAY'}-${String(prev.transactions.length + 1001)}`
          : undefined;

        const updatedParties = prev.parties.map((p) => {
          if (p.id !== partyId) return p;
          const delta = entryType === 'debit' ? amount : -amount;
          return {
            ...p,
            balance: Math.max(0, p.balance + delta),
            updatedAt: nowIso,
            entries: [
              {
                id: entryId,
                type: entryType,
                amount,
                note: note.trim() || (entryType === 'debit' ? 'নতুন বাকি/হিসাব' : 'নগদ জমা'),
                date: nowIso,
                transactionId: newTxId,
              },
              ...p.entries,
            ],
          };
        });

        let updatedTransactions = prev.transactions;
        if (isCredit && newTxId && txNo) {
          const newTx: Transaction = {
            id: newTxId,
            invoiceNo: txNo,
            customerCode: targetParty.customerCode,
            type: isCustomer ? 'collection' : 'payment',
            partyId: targetParty.id,
            partyName: targetParty.name,
            partyPhone: targetParty.phone,
            partyAddress: targetParty.address,
            description: note.trim() || (isCustomer ? 'বকেয়া জমা' : 'মহাজন পরিশোধ'),
            subtotal: amount,
            discount: 0,
            totalAmount: amount,
            paidAmount: amount,
            dueAmount: 0,
            paymentMethod: 'নগদ',
            receiptPrinted: false,
            createdAt: nowIso,
          };
          updatedTransactions = [newTx, ...prev.transactions];
        }

        return {
          ...prev,
          parties: updatedParties,
          transactions: updatedTransactions,
        };
      });
    },
    []
  );

  // Create Bill / Transaction
  const createTransaction = useCallback(
    (payload: {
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
    }): Transaction => {
      const nowIso = new Date().toISOString();
      const totalAmount = Math.max(0, payload.subtotal - payload.discount);
      const paidAmount = Math.max(0, Math.min(totalAmount, payload.paidAmount));
      const dueAmount = Math.max(0, totalAmount - paidAmount);

      const prefixMap: Record<TransactionType, string> = {
        sale: 'INV',
        expense: 'EXP',
        collection: 'COL',
        payment: 'PAY',
      };

      const invoiceNo = `${prefixMap[payload.type]}-${1001 + state.transactions.length}`;
      const txId = `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const matchedParty = payload.partyId
        ? state.parties.find((p) => p.id === payload.partyId)
        : undefined;
      const resolvedCode =
        payload.customerCode ||
        matchedParty?.customerCode ||
        (payload.partyName.trim() === 'নগদ কাস্টমার' ? 'নগদ' : getNextCustomerCode(state.parties));

      const createdTx: Transaction = {
        id: txId,
        invoiceNo,
        customerCode: resolvedCode,
        type: payload.type,
        partyId: payload.partyId,
        partyName: payload.partyName.trim() || 'নগদ কাস্টমার',
        partyPhone: payload.partyPhone?.trim() || matchedParty?.phone,
        partyAddress: payload.partyAddress?.trim() || matchedParty?.address,
        description: payload.description.trim(),
        items: payload.items,
        subtotal: payload.subtotal,
        discount: payload.discount,
        totalAmount,
        paidAmount,
        dueAmount,
        paymentMethod: payload.paymentMethod,
        receiptPrinted: Boolean(payload.receiptPrinted),
        createdAt: nowIso,
      };

      setState((prev) => {
        let updatedParties = prev.parties;
        let targetPartyId = payload.partyId;

        // If sale has dueAmount and no existing partyId, optionally match by name or create customer
        if (payload.type === 'sale' && dueAmount > 0 && !targetPartyId && payload.partyName.trim()) {
          const existing = prev.parties.find(
            (p) => p.type === 'customer' && p.name.trim() === payload.partyName.trim()
          );
          if (existing) {
            targetPartyId = existing.id;
          } else {
            const newParty: Party = {
              id: `party-${Date.now()}`,
              customerCode: resolvedCode,
              name: payload.partyName.trim(),
              phone: payload.partyPhone?.trim() || '',
              address: payload.partyAddress?.trim() || '',
              type: 'customer',
              balance: dueAmount,
              updatedAt: nowIso,
              entries: [
                {
                  id: `le-${Date.now()}`,
                  type: 'debit',
                  amount: dueAmount,
                  note: `বিক্রয় বিল #${invoiceNo} (${payload.description || 'পণ্য ক্রয়'})`,
                  date: nowIso,
                  transactionId: txId,
                },
              ],
            };
            updatedParties = [newParty, ...updatedParties];
            createdTx.partyId = newParty.id;
          }
        }

        if (targetPartyId) {
          updatedParties = updatedParties.map((p) => {
            if (p.id !== targetPartyId) return p;

            if (payload.type === 'sale' && dueAmount > 0) {
              return {
                ...p,
                balance: p.balance + dueAmount,
                updatedAt: nowIso,
                entries: [
                  {
                    id: `le-${Date.now()}`,
                    type: 'debit',
                    amount: dueAmount,
                    note: `বিক্রয় বিল #${invoiceNo} বাকি`,
                    date: nowIso,
                    transactionId: txId,
                  },
                  ...p.entries,
                ],
              };
            }

            if (payload.type === 'collection' || payload.type === 'payment') {
              return {
                ...p,
                balance: Math.max(0, p.balance - totalAmount),
                updatedAt: nowIso,
                entries: [
                  {
                    id: `le-${Date.now()}`,
                    type: 'credit',
                    amount: totalAmount,
                    note: payload.description || `জমা/পরিশোধ #${invoiceNo}`,
                    date: nowIso,
                    transactionId: txId,
                  },
                  ...p.entries,
                ],
              };
            }

            return p;
          });
        }

        return {
          ...prev,
          transactions: [createdTx, ...prev.transactions],
          parties: updatedParties,
        };
      });

      return createdTx;
    },
    [getNextCustomerCode, state.parties, state.transactions.length]
  );

  const markTransactionPaid = useCallback((txId: string) => {
    setState((prev) => {
      const target = prev.transactions.find((t) => t.id === txId);
      if (!target || target.dueAmount <= 0) return prev;
      const settled = target.dueAmount;
      const nowIso = new Date().toISOString();

      const updatedTransactions = prev.transactions.map((t) =>
        t.id === txId
          ? {
              ...t,
              paidAmount: t.totalAmount,
              dueAmount: 0,
              paymentMethod: (t.paymentMethod === 'বাকি' ? 'নগদ' : t.paymentMethod) as PaymentMethod,
            }
          : t
      );

      const updatedParties = target.partyId
        ? prev.parties.map((p) => {
            if (p.id !== target.partyId) return p;
            return {
              ...p,
              balance: Math.max(0, p.balance - settled),
              updatedAt: nowIso,
              entries: [
                {
                  id: `le-${Date.now()}`,
                  type: 'credit' as const,
                  amount: settled,
                  note: `বিল #${target.invoiceNo} বকেয়া পরিশোধ`,
                  date: nowIso,
                  transactionId: target.id,
                },
                ...p.entries,
              ],
            };
          })
        : prev.parties;

      return {
        ...prev,
        transactions: updatedTransactions,
        parties: updatedParties,
      };
    });
  }, []);

  const markReceiptPrinted = useCallback((txId: string) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) =>
        t.id === txId ? { ...t, receiptPrinted: true } : t
      ),
    }));
  }, []);

  const deleteTransaction = useCallback((txId: string) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== txId),
    }));
  }, []);

  const exportAllData = useCallback((): ShopDataExport => {
    return {
      version: 2,
      exportedAt: new Date().toISOString(),
      settings: state.settings,
      notes: state.notes,
      transactions: state.transactions,
      parties: state.parties,
      products: state.products,
    };
  }, [state]);

  const importAllData = useCallback((data: ShopDataExport): boolean => {
    if (!data || typeof data !== 'object' || !data.settings) return false;
    setState({
      settings: { ...DEFAULT_SETTINGS, ...data.settings },
      notes: Array.isArray(data.notes) ? data.notes : [],
      transactions: Array.isArray(data.transactions) ? data.transactions : [],
      parties: Array.isArray(data.parties) ? data.parties : [],
      products:
        Array.isArray(data.products) && data.products.length > 0
          ? data.products
          : SHOP_PRODUCTS,
    });
    return true;
  }, []);

  const resetToDemoData = useCallback(() => {
    setState({
      settings: {
        ...DEFAULT_SETTINGS,
        theme: state.settings.theme,
        bgStyle: state.settings.bgStyle,
      },
      notes: INITIAL_NOTES,
      transactions: INITIAL_TRANSACTIONS,
      parties: INITIAL_PARTIES,
      products: SHOP_PRODUCTS,
    });
  }, [state.settings.theme, state.settings.bgStyle]);

  const clearAllBusinessData = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notes: [],
      transactions: [],
      parties: [],
    }));
  }, []);

  return {
    settings: state.settings,
    notes: state.notes,
    transactions: state.transactions,
    parties: state.parties,
    products: state.products,
    nextCustomerCode: getNextCustomerCode(state.parties),
    updateSettings,
    toggleTheme,
    addNote,
    toggleNote,
    deleteNote,
    clearCompletedNotes,
    addParty,
    updateParty,
    deleteParty,
    addPartyEntry,
    addProduct,
    updateProduct,
    deleteProduct,
    createTransaction,
    markTransactionPaid,
    markReceiptPrinted,
    deleteTransaction,
    exportAllData,
    importAllData,
    resetToDemoData,
    clearAllBusinessData,
  };
}
