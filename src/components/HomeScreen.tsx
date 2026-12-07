import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CloudSun, Plus, Check, Trash2, StickyNote } from 'lucide-react';
import { ShopNote, ShopSettings, WeatherCityKey } from '../types/shop';
import { getBengaliDate, getEnglishDateFormatted, getHijriDate } from '../utils/calendars';
import { ShopLogo } from './ShopLogo';
import { WeatherModal } from './WeatherModal';
import { fetchCityWeather, WeatherData } from '../utils/weather';
import { toBengaliDigits } from '../utils/format';

interface HomeScreenProps {
  settings: ShopSettings;
  notes: ShopNote[];
  onAddNote: (text: string) => void;
  onToggleNote: (id: string) => void;
  onDeleteNote: (id: string) => void;
  onClearCompletedNotes: () => void;
  onUpdateCity: (city: WeatherCityKey) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  settings,
  notes,
  onAddNote,
  onToggleNote,
  onDeleteNote,
  onClearCompletedNotes,
  onUpdateCity,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [noteInput, setNoteInput] = useState('');
  const [weatherOpen, setWeatherOpen] = useState(false);
  const [quickWeather, setQuickWeather] = useState<WeatherData | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    fetchCityWeather(settings.weatherCity)
      .then((data) => {
        if (active) setQuickWeather(data);
      })
      .catch(() => {
        // Silent fallback: button remains fully usable
      });
    return () => {
      active = false;
    };
  }, [settings.weatherCity]);

  const hours24 = now.getHours();
  const ampm = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = String(hours24 % 12 || 12).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');

  const englishDate = getEnglishDateFormatted(now);
  const bengaliDate = getBengaliDate(now);
  const hijriDate = getHijriDate(now, settings.hijriOffset);

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    onAddNote(noteInput);
    setNoteInput('');
  };

  const completedCount = notes.filter((n) => n.completed).length;

  return (
    <div className="space-y-6 md:space-y-8">
      {/* Top Header: Shop Logo + Shop Name (Left) | Weather Button (Right) */}
      <header className="flex items-center justify-between gap-4 pt-1">
        <div className="flex items-center gap-3 min-w-0">
          <ShopLogo size={42} />
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
            {settings.shopName}
          </h1>
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setWeatherOpen(true)}
          aria-label="আবহাওয়া দেখুন"
          className="min-h-[44px] px-3.5 py-2 rounded-2xl backdrop-blur-xl bg-white/70 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 hover:border-emerald-500/40 dark:hover:border-emerald-400/35 flex items-center gap-2 text-slate-800 dark:text-slate-100 shadow-sm transition-colors shrink-0"
        >
          <CloudSun className="w-5 h-5 text-amber-500 dark:text-amber-300" />
          <span className="text-sm font-medium tabular-nums whitespace-nowrap">
            {quickWeather ? `${toBengaliDigits(quickWeather.temperature)}°সে` : 'আবহাওয়া'}
          </span>
        </motion.button>
      </header>

      {/* Hero Clock & Multi-Calendar Section */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 280, damping: 26 }}
        className="relative rounded-3xl px-5 py-8 sm:px-10 sm:py-11 backdrop-blur-2xl bg-white/65 dark:bg-white/[0.05] border border-slate-900/10 dark:border-white/15 shadow-xl shadow-slate-900/[0.04] dark:shadow-black/30 text-center overflow-hidden"
      >
        {/* Subtle inner glass highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/70 dark:via-white/30 to-transparent"
        />

        {/* Large Live Digital Clock */}
        <div className="inline-flex items-baseline justify-center gap-2 sm:gap-3 select-none">
          <span className="font-mono-tabular text-6xl sm:text-7xl md:text-8xl font-bold tracking-tight text-slate-900 dark:text-white leading-none">
            {hours12}:{minutes}
          </span>
          <div className="flex flex-col items-start justify-end pb-1 sm:pb-2">
            <span className="font-mono-tabular text-lg sm:text-2xl font-semibold text-emerald-600 dark:text-emerald-400 leading-none">
              :{seconds}
            </span>
            <span className="font-mono-tabular text-xs sm:text-sm font-semibold tracking-wider text-slate-500 dark:text-slate-400 mt-1">
              {ampm}
            </span>
          </div>
        </div>

        {/* English Day, Date, Month & Year */}
        <p className="mt-4 text-base sm:text-lg font-medium tracking-wide text-slate-700 dark:text-slate-200">
          {englishDate}
        </p>

        {/* Subtle Horizontal Divider */}
        <div className="my-6 mx-auto max-w-md h-px bg-gradient-to-r from-transparent via-slate-900/15 dark:via-white/15 to-transparent" />

        {/* Bengali Date (Left) & Arabic/Hijri Date (Right) divided by vertical glass line */}
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-4 sm:gap-6 max-w-2xl mx-auto">
          {/* Bengali Calendar */}
          <div className="space-y-1 text-center sm:text-right">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              বাংলা তারিখ · {bengaliDate.weekday}
            </div>
            <div className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
              {bengaliDate.formatted} বঙ্গাব্দ
            </div>
          </div>

          {/* Vertical Glass Divider Line */}
          <div
            aria-hidden="true"
            className="hidden sm:block w-px h-11 bg-gradient-to-b from-transparent via-slate-900/20 dark:via-white/25 to-transparent"
          />
          <div
            aria-hidden="true"
            className="sm:hidden h-px w-24 mx-auto bg-gradient-to-r from-transparent via-slate-900/15 dark:via-white/20 to-transparent"
          />

          {/* Arabic / Hijri Calendar */}
          <div className="space-y-1 text-center sm:text-left">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              আরবি / হিজরি তারিখ
            </div>
            <div className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
              {hijriDate.formatted} হিজরি
            </div>
          </div>
        </div>
      </motion.section>

      {/* Bottom Area: Quick Shop Notes (NO financial/money stats on Home) */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 280, damping: 26, delay: 0.06 }}
        className="rounded-3xl p-5 sm:p-6 backdrop-blur-2xl bg-white/65 dark:bg-white/[0.05] border border-slate-900/10 dark:border-white/15 shadow-lg shadow-slate-900/[0.03] dark:shadow-black/25"
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <StickyNote className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
              দোকানের নোট ও রিমাইন্ডার
            </h2>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">মোট {toBengaliDigits(notes.length)}টি</span>
            {completedCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onClearCompletedNotes}
                  className="text-emerald-600 dark:text-emerald-400 hover:underline font-medium whitespace-nowrap"
                >
                  সম্পন্ন মুছুন
                </button>
              </>
            )}
          </div>
        </div>

        {/* Add Note Input */}
        <form onSubmit={handleNoteSubmit} className="flex items-center gap-2.5 mb-4">
          <input
            type="text"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="যেমন: চাল অর্ডার দিতে হবে..."
            className="flex-1 min-h-[46px] px-4 rounded-2xl bg-white/75 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/10 text-sm sm:text-base text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 transition-all"
          />
          <motion.button
            type="submit"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            disabled={!noteInput.trim()}
            className="min-h-[46px] px-4 sm:px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 disabled:pointer-events-none text-white text-sm font-semibold flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>যোগ করুন</span>
          </motion.button>
        </form>

        {/* Notes List */}
        {notes.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            এখনো কোনো নোট লেখা হয়নি। দোকানের জরুরি কাজের কথা উপরে লিখে রাখুন।
          </div>
        ) : (
          <ul className="divide-y divide-slate-900/10 dark:divide-white/10">
            <AnimatePresence initial={false}>
              {notes.map((note) => (
                <motion.li
                  key={note.id}
                  layout
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                >
                  <button
                    type="button"
                    onClick={() => onToggleNote(note.id)}
                    className="flex-1 min-h-[44px] flex items-center gap-3 text-left group"
                  >
                    <span
                      className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-all ${
                        note.completed
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-400/50 dark:border-white/25 group-hover:border-emerald-500'
                      }`}
                    >
                      {note.completed && <Check className="w-3.5 h-3.5 stroke-[2.75]" />}
                    </span>
                    <span
                      className={`text-sm sm:text-base transition-colors ${
                        note.completed
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {note.text}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteNote(note.id)}
                    aria-label="নোট মুছুন"
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-500 dark:text-slate-500 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </motion.section>

      <WeatherModal
        isOpen={weatherOpen}
        onClose={() => setWeatherOpen(false)}
        cityKey={settings.weatherCity}
        onCityChange={onUpdateCity}
      />
    </div>
  );
};
