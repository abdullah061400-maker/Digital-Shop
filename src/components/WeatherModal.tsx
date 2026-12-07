import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CloudSun,
  Sun,
  Moon,
  CloudRain,
  Cloud,
  Droplets,
  Wind,
  ExternalLink,
  X,
  RefreshCw,
  MapPin,
} from 'lucide-react';
import { WeatherCityKey } from '../types/shop';
import { BD_CITIES, fetchCityWeather, WeatherData } from '../utils/weather';
import { toBengaliDigits } from '../utils/format';

interface WeatherModalProps {
  isOpen: boolean;
  onClose: () => void;
  cityKey: WeatherCityKey;
  onCityChange: (city: WeatherCityKey) => void;
}

function WeatherGlyph({ code, isDay }: { code: number; isDay: boolean }) {
  if (code === 0) {
    return isDay ? (
      <Sun className="w-11 h-11 text-amber-500 dark:text-amber-300" />
    ) : (
      <Moon className="w-11 h-11 text-sky-400" />
    );
  }
  if (code === 1 || code === 2) {
    return <CloudSun className="w-11 h-11 text-amber-500 dark:text-amber-300" />;
  }
  if (code === 3 || code === 45 || code === 48) {
    return <Cloud className="w-11 h-11 text-slate-500 dark:text-slate-300" />;
  }
  return <CloudRain className="w-11 h-11 text-sky-500 dark:text-sky-300" />;
}

export const WeatherModal: React.FC<WeatherModalProps> = ({
  isOpen,
  onClose,
  cityKey,
  onCityChange,
}) => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const loadWeather = async (targetCity: WeatherCityKey) => {
    setLoading(true);
    setError(false);
    try {
      const data = await fetchCityWeather(targetCity);
      setWeather(data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadWeather(cityKey);
    }
  }, [isOpen, cityKey]);

  const googleWeatherUrl = `https://www.google.com/search?q=weather+${encodeURIComponent(cityKey)}+bangladesh`;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            role="dialog"
            aria-modal="true"
            aria-label="আবহাওয়ার তথ্য"
            className="relative w-full max-w-md rounded-3xl p-6 backdrop-blur-2xl bg-white/85 dark:bg-slate-900/80 border border-slate-900/10 dark:border-white/15 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 mb-5">
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  আজকের আবহাওয়া
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => loadWeather(cityKey)}
                  aria-label="তথ্য রিফ্রেশ করুন"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="বন্ধ করুন"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* City Selector */}
            <div className="mb-5">
              <label
                htmlFor="weather-city-select"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
              >
                শহর নির্বাচন করুন
              </label>
              <select
                id="weather-city-select"
                value={cityKey}
                onChange={(e) => onCityChange(e.target.value as WeatherCityKey)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-100/80 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              >
                {Object.values(BD_CITIES).map((c) => (
                  <option key={c.key} value={c.key} className="bg-white dark:bg-slate-900">
                    {c.nameBn}
                  </option>
                ))}
              </select>
            </div>

            {loading && !weather ? (
              <div className="py-10 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
                <RefreshCw className="w-6 h-6 animate-spin text-emerald-500" />
                <p className="text-sm">আবহাওয়ার তথ্য লোড হচ্ছে...</p>
              </div>
            ) : error ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  এই মুহূর্তে লাইভ আবহাওয়ার তথ্য লোড করা যায়নি।
                </p>
                <button
                  type="button"
                  onClick={() => loadWeather(cityKey)}
                  className="px-4 py-2 rounded-xl text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-500 transition-colors"
                >
                  আবার চেষ্টা করুন
                </button>
              </div>
            ) : weather ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between px-2 py-3 rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-900/5 dark:border-white/10">
                  <div className="flex items-center gap-4 px-2">
                    <WeatherGlyph code={weather.weatherCode} isDay={weather.isDay} />
                    <div>
                      <div className="text-4xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
                        {toBengaliDigits(weather.temperature)}°সে
                      </div>
                      <div className="text-sm font-medium text-slate-600 dark:text-slate-300 mt-0.5">
                        {weather.conditionBn}
                      </div>
                    </div>
                  </div>
                  <div className="text-right pr-2">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {weather.cityBn}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      অনুভূত {toBengaliDigits(weather.feelsLike)}°সে
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-900/5 dark:border-white/10">
                    <Droplets className="w-5 h-5 text-sky-500 dark:text-sky-400 shrink-0" />
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">আর্দ্রতা</div>
                      <div className="font-semibold tabular-nums text-slate-900 dark:text-white">
                        {toBengaliDigits(weather.humidity)}%
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-900/5 dark:border-white/10">
                    <Wind className="w-5 h-5 text-teal-500 dark:text-teal-400 shrink-0" />
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">বাতাসের গতি</div>
                      <div className="font-semibold tabular-nums text-slate-900 dark:text-white">
                        {toBengaliDigits(weather.windSpeed)} কিমি/ঘ
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="mt-5 pt-4 border-t border-slate-900/10 dark:border-white/10 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                বিস্তারিত পূর্বাভাস
              </span>
              <a
                href={googleWeatherUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600/10 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300 hover:bg-emerald-600/20 dark:hover:bg-emerald-400/25 transition-colors whitespace-nowrap"
              >
                Google Weather দেখুন
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
