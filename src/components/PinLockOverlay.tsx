import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Lock, Delete } from 'lucide-react';
import { ShopLogo } from './ShopLogo';
import { toBengaliDigits } from '../utils/format';

interface PinLockOverlayProps {
  shopName: string;
  expectedPin: string;
  onUnlock: () => void;
}

export const PinLockOverlay: React.FC<PinLockOverlayProps> = ({
  shopName,
  expectedPin,
  onUnlock,
}) => {
  const [entered, setEntered] = useState('');
  const [errorShake, setErrorShake] = useState(false);

  const handleDigit = (digit: string) => {
    if (entered.length >= 4) return;
    const next = entered + digit;
    setEntered(next);

    if (next.length === 4) {
      if (next === expectedPin) {
        setTimeout(() => {
          onUnlock();
        }, 120);
      } else {
        setErrorShake(true);
        setTimeout(() => {
          setErrorShake(false);
          setEntered('');
        }, 520);
      }
    }
  };

  const handleBackspace = () => {
    setEntered((prev) => prev.slice(0, -1));
  };

  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-3xl bg-slate-100/85 dark:bg-[#050811]/90">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={
          errorShake
            ? { opacity: 1, scale: 1, x: [-10, 10, -8, 8, 0] }
            : { opacity: 1, scale: 1, y: 0 }
        }
        transition={{ duration: 0.35 }}
        className="w-full max-w-sm rounded-3xl p-7 backdrop-blur-2xl bg-white/80 dark:bg-white/[0.06] border border-slate-900/10 dark:border-white/15 shadow-2xl text-center space-y-6"
      >
        <div className="flex flex-col items-center gap-2.5">
          <ShopLogo size={50} />
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">{shopName}</h1>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Lock className="w-3.5 h-3.5 text-emerald-500" />
            <span>
              {errorShake ? (
                <span className="text-rose-500 font-semibold">ভুল পিন! আবার চেষ্টা করুন</span>
              ) : (
                'হিসাব খাতা খুলতে ৪ সংখ্যার পিন দিন'
              )}
            </span>
          </div>
        </div>

        {/* 4 PIN Dots */}
        <div className="flex items-center justify-center gap-4">
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < entered.length;
            return (
              <motion.span
                key={idx}
                animate={{ scale: filled ? 1.15 : 1 }}
                className={`w-4 h-4 rounded-full border-2 transition-colors ${
                  errorShake
                    ? 'bg-rose-500 border-rose-500'
                    : filled
                      ? 'bg-emerald-500 border-emerald-500'
                      : 'border-slate-400/50 dark:border-white/30'
                }`}
              />
            );
          })}
        </div>

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-3 max-w-[260px] mx-auto">
          {digits.map((d) => (
            <motion.button
              key={d}
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => handleDigit(d)}
              className="h-14 rounded-2xl backdrop-blur-xl bg-white/80 dark:bg-white/[0.08] border border-slate-900/10 dark:border-white/15 hover:border-emerald-500/40 text-lg font-bold tabular-nums text-slate-900 dark:text-white transition-colors"
            >
              {toBengaliDigits(d)}
            </motion.button>
          ))}
          <div />
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => handleDigit('0')}
            className="h-14 rounded-2xl backdrop-blur-xl bg-white/80 dark:bg-white/[0.08] border border-slate-900/10 dark:border-white/15 hover:border-emerald-500/40 text-lg font-bold tabular-nums text-slate-900 dark:text-white transition-colors"
          >
            {toBengaliDigits('0')}
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={handleBackspace}
            aria-label="মুছুন"
            className="h-14 rounded-2xl backdrop-blur-xl bg-slate-900/5 dark:bg-white/[0.04] border border-slate-900/10 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-slate-200"
          >
            <Delete className="w-5 h-5" />
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
};
