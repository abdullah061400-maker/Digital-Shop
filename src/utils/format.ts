const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBengaliDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)] ?? d);
}

export function formatBDT(amount: number, withSymbol = true): string {
  const isNegative = amount < 0;
  const abs = Math.round(Math.abs(amount));
  // Indian/Bangladeshi numbering system: 1,23,456
  const formatted = new Intl.NumberFormat('en-IN').format(abs);
  const bn = toBengaliDigits(formatted);
  const prefix = isNegative ? '-' : '';
  return withSymbol ? `${prefix}৳ ${bn}` : `${prefix}${bn}`;
}

export function formatBengaliDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const months = [
    'জানুয়ারি',
    'ফেব্রুয়ারি',
    'মার্চ',
    'এপ্রিল',
    'মে',
    'জুন',
    'জুলাই',
    'আগস্ট',
    'সেপ্টেম্বর',
    'অক্টোবর',
    'নভেম্বর',
    'ডিসেম্বর',
  ];
  const day = toBengaliDigits(date.getDate());
  const month = months[date.getMonth()];
  const year = toBengaliDigits(date.getFullYear());
  const hours24 = date.getHours();
  const period = hours24 >= 12 ? 'বিকাল' : 'সকাল';
  const hours12 = hours24 % 12 || 12;
  const mins = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${period} ${toBengaliDigits(hours12)}:${toBengaliDigits(mins)}`;
}

export function formatShortBengaliDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const months = [
    'জানু',
    'ফেব্রু',
    'মার্চ',
    'এপ্রি',
    'মে',
    'জুন',
    'জুলা',
    'আগ',
    'সেপ্টে',
    'অক্টো',
    'নভে',
    'ডিসে',
  ];
  return `${toBengaliDigits(date.getDate())} ${months[date.getMonth()]} ${toBengaliDigits(date.getFullYear())}`;
}

export function formatRegistryDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yy = String(date.getFullYear()).slice(-2);
  const hours24 = date.getHours();
  const ampm = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = String(hours24 % 12 || 12).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  return `${dd}-${mm}-${yy} — ${hours12}:${mins} ${ampm}`;
}

export function toLocalDateKey(input: Date | string): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDateKey(dateKey: string): string {
  if (!dateKey || !dateKey.includes('-')) return dateKey;
  const [y, m, d] = dateKey.split('-');
  return `${d}-${m}-${y}`;
}

export function formatBengaliPipeDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const dd = toBengaliDigits(String(date.getDate()).padStart(2, '0'));
  const mm = toBengaliDigits(String(date.getMonth() + 1).padStart(2, '0'));
  const yy = toBengaliDigits(String(date.getFullYear()).slice(-2));
  const hours24 = date.getHours();
  const ampm = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = toBengaliDigits(String(hours24 % 12 || 12).padStart(2, '0'));
  const mins = toBengaliDigits(String(date.getMinutes()).padStart(2, '0'));
  return `${dd}-${mm}-${yy} | ${hours12}:${mins} ${ampm}`;
}
