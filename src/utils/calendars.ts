import { toBengaliDigits } from './format';

const BENGALI_MONTHS = [
  'বৈশাখ',
  'জ্যৈষ্ঠ',
  'আষাঢ়',
  'শ্রাবণ',
  'ভাদ্র',
  'আশ্বিন',
  'কার্তিক',
  'অগ্রহায়ণ',
  'পৌষ',
  'মাঘ',
  'ফাল্গুন',
  'চৈত্র',
];

const BENGALI_WEEKDAYS = [
  'রবিবার',
  'সোমবার',
  'মঙ্গলবার',
  'বুধবার',
  'বৃহস্পতিবার',
  'শুক্রবার',
  'শনিবার',
];

const HIJRI_MONTHS = [
  'মহররম',
  'সফর',
  'রবিউল আউয়াল',
  'রবিউস সানি',
  'জমাদিউল আউয়াল',
  'জমাদিউস সানি',
  'রজব',
  'শাবান',
  'রমজান',
  'শাওয়াল',
  'জিলকদ',
  'জিলহজ',
];

function isGregorianLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export interface BengaliDateResult {
  day: number;
  monthIndex: number;
  monthName: string;
  year: number;
  weekday: string;
  formatted: string;
}

/**
 * Revised Bangladesh Bengali Calendar (Bangla Academy 2019 standard).
 * Boishakh 1 is always April 14.
 */
export function getBengaliDate(date: Date): BengaliDateResult {
  const gYear = date.getFullYear();
  const gMonth = date.getMonth(); // 0-11
  const gDay = date.getDate();

  const localMid = new Date(gYear, gMonth, gDay);
  const pohelaCurrentYear = new Date(gYear, 3, 14); // April 14

  let bYear: number;
  let startOfBengaliYear: Date;
  let leapYearForFalgun: number;

  if (localMid >= pohelaCurrentYear) {
    bYear = gYear - 593;
    startOfBengaliYear = pohelaCurrentYear;
    leapYearForFalgun = gYear + 1;
  } else {
    bYear = gYear - 594;
    startOfBengaliYear = new Date(gYear - 1, 3, 14);
    leapYearForFalgun = gYear;
  }

  const diffDays = Math.round(
    (localMid.getTime() - startOfBengaliYear.getTime()) / (1000 * 60 * 60 * 24)
  );

  const monthLengths = [
    31, // Boishakh
    31, // Joishtho
    31, // Asharh
    31, // Srabon
    31, // Bhadro
    31, // Ashwin
    30, // Kartik
    30, // Ograhayon
    30, // Poush
    30, // Magh
    isGregorianLeapYear(leapYearForFalgun) ? 30 : 29, // Falgun
    30, // Choitro
  ];

  let remaining = diffDays;
  let monthIndex = 0;
  for (let i = 0; i < monthLengths.length; i++) {
    if (remaining < monthLengths[i]) {
      monthIndex = i;
      break;
    }
    remaining -= monthLengths[i];
  }

  const day = remaining + 1;
  const monthName = BENGALI_MONTHS[monthIndex];
  const weekday = BENGALI_WEEKDAYS[date.getDay()];

  return {
    day,
    monthIndex,
    monthName,
    year: bYear,
    weekday,
    formatted: `${toBengaliDigits(day)} ${monthName} ${toBengaliDigits(bYear)}`,
  };
}

export interface HijriDateResult {
  day: number;
  monthIndex: number; // 0-11
  monthName: string;
  year: number;
  formatted: string;
}

/**
 * Fallback Kuwaiti tabular Islamic calendar algorithm in case Intl Islamic calendar is unavailable.
 */
function gregorianToHijriFallback(date: Date): { day: number; month: number; year: number } {
  const gDay = date.getDate();
  const gMonth = date.getMonth();
  const gYear = date.getFullYear();

  let m = gMonth + 1;
  let y = gYear;
  if (m < 3) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  let b = 2 - a + Math.floor(a / 4);
  if (y < 1583) b = 0;
  if (y === 1582) {
    if (m > 10) b = -10;
    if (m === 10) {
      b = 0;
      if (gDay > 4) b = -10;
    }
  }
  const jd =
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    gDay +
    b -
    1524;

  const iEpoch = 1948084;
  const days = jd - iEpoch;
  const cyc = Math.floor(days / 10631);
  const rem = days - cyc * 10631;
  const j = Math.floor((rem - 0.1335) / 354.36667);
  const year = cyc * 30 + j;
  const k = rem - Math.floor(j * 354.36667 + 0.5);
  let month = Math.floor((k + 28.5001) / 29.5);
  if (month === 13) month = 12;
  const day = k - Math.floor(29.5001 * month - 29);

  return {
    day: Math.max(1, Math.min(30, day)),
    month: Math.max(1, Math.min(12, month)),
    year,
  };
}

export function getHijriDate(date: Date, dayOffset: number = 0): HijriDateResult {
  const adjusted = new Date(date);
  adjusted.setDate(adjusted.getDate() + dayOffset);

  let day = 1;
  let month = 1;
  let year = 1448;
  let parsed = false;

  try {
    const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    const parts = formatter.formatToParts(adjusted);
    const dPart = parts.find((p) => p.type === 'day')?.value;
    const mPart = parts.find((p) => p.type === 'month')?.value;
    const yPart = parts.find((p) => p.type === 'year')?.value;
    if (dPart && mPart && yPart) {
      const dNum = parseInt(dPart, 10);
      const mNum = parseInt(mPart, 10);
      const yNum = parseInt(yPart, 10);
      if (!Number.isNaN(dNum) && !Number.isNaN(mNum) && !Number.isNaN(yNum) && yNum < 1700) {
        day = dNum;
        month = mNum;
        year = yNum;
        parsed = true;
      }
    }
  } catch {
    parsed = false;
  }

  if (!parsed) {
    const fb = gregorianToHijriFallback(adjusted);
    day = fb.day;
    month = fb.month;
    year = fb.year;
  }

  const monthIndex = Math.max(0, Math.min(11, month - 1));
  const monthName = HIJRI_MONTHS[monthIndex];

  return {
    day,
    monthIndex,
    monthName,
    year,
    formatted: `${toBengaliDigits(day)} ${monthName} ${toBengaliDigits(year)}`,
  };
}

export function getEnglishDateFormatted(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}
