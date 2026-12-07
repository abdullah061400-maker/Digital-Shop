export type TabId = 'home' | 'transactions' | 'new-bill' | 'ledger' | 'settings';

export type ThemeMode = 'dark' | 'light';

export type PaymentMethod = 'নগদ' | 'বিকাশ' | 'নগদ অ্যাপ' | 'ব্যাংক' | 'বাকি';

export type TransactionType = 'sale' | 'expense' | 'collection' | 'payment';

export interface BillItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  total: number;
}

export interface Transaction {
  id: string;
  invoiceNo: string;
  customerCode?: string;
  type: TransactionType;
  partyId?: string;
  partyName: string;
  partyPhone?: string;
  partyAddress?: string;
  description: string;
  items?: BillItem[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  paymentMethod: PaymentMethod;
  receiptPrinted?: boolean;
  createdAt: string; // ISO string
}

export type PartyType = 'customer' | 'supplier';

export interface LedgerEntry {
  id: string;
  type: 'debit' | 'credit'; // debit = bill/due added, credit = payment received/given
  amount: number;
  note: string;
  date: string; // ISO string
  transactionId?: string;
}

export interface Party {
  id: string;
  customerCode?: string;
  name: string;
  phone: string;
  address: string;
  photoUrl?: string;
  type: PartyType;
  /**
   * For customer: positive balance = দোকানদার পাবে (Receivable)
   * For supplier: positive balance = দোকানদার দেবে (Payable)
   */
  balance: number;
  updatedAt: string;
  entries: LedgerEntry[];
}

export type ProductCategory = 'liquid' | 'packet' | 'loose';

export interface CatalogProduct {
  id: string;
  name: string;
  keywords: string;
  category: ProductCategory;
  mrp: number; // Price per base unit (1 Liter for liquid, 1 Kg for loose/packet weight, or per Pc)
  baseUnitLabel: string; // e.g., 'লিটার' | 'কেজি' | 'পিস'
  packPrice?: number; // Optional per-piece price for packet items (e.g. 1 Pc)
  imageUrl?: string;
}

export interface ShopNote {
  id: string;
  text: string;
  completed: boolean;
  createdAt: string;
}

export type WeatherCityKey =
  | 'dhaka'
  | 'chattogram'
  | 'sylhet'
  | 'rajshahi'
  | 'khulna'
  | 'barishal'
  | 'rangpur'
  | 'mymensingh';

export type BackgroundStyle = 'aurora' | 'particles' | 'minimal';

export interface ShopSettings {
  shopName: string;
  ownerName: string;
  phone: string;
  address: string;
  tagline: string;
  theme: ThemeMode;
  bgStyle: BackgroundStyle;
  hijriOffset: -1 | 0 | 1;
  weatherCity: WeatherCityKey;
  pinEnabled: boolean;
  pinCode: string;
}

export interface ShopDataExport {
  version: number;
  exportedAt: string;
  settings: ShopSettings;
  notes: ShopNote[];
  transactions: Transaction[];
  parties: Party[];
  products?: CatalogProduct[];
}
