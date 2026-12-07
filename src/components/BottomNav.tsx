import React from 'react';
import { motion } from 'motion/react';
import { Home, ReceiptText, Plus, BookOpen, Settings } from 'lucide-react';
import { TabId } from '../types/shop';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab }) => {
  const navItems: {
    id: TabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    isCenter?: boolean;
  }[] = [
    { id: 'home', label: 'হোম', icon: Home },
    { id: 'transactions', label: 'লেনদেন', icon: ReceiptText },
    { id: 'new-bill', label: 'নতুন বিল', icon: Plus, isCenter: true },
    { id: 'ledger', label: 'খাতা', icon: BookOpen },
    { id: 'settings', label: 'সেটিংস', icon: Settings },
  ];

  return (
    <nav
      aria-label="প্রধান নেভিগেশন"
      className="no-print fixed bottom-0 inset-x-0 z-40 px-3 pb-3 pt-1 pointer-events-none"
    >
      <div className="pointer-events-auto mx-auto max-w-lg rounded-3xl backdrop-blur-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-900/10 dark:border-white/15 shadow-2xl shadow-slate-900/15 dark:shadow-black/50 px-2 h-16 grid grid-cols-5 items-center">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          if (item.isCenter) {
            return (
              <div key={item.id} className="flex flex-col items-center justify-center relative">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.07 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={() => onSelectTab('new-bill')}
                  aria-label="নতুন বিল তৈরি করুন"
                  className={`-mt-6 w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all border-2 ${
                    isActive
                      ? 'bg-emerald-500 border-white/80 dark:border-slate-900 text-white shadow-emerald-500/40'
                      : 'bg-gradient-to-br from-emerald-500 to-teal-600 border-white/80 dark:border-slate-900 text-white shadow-emerald-600/35'
                  }`}
                >
                  <Plus className="w-7 h-7 stroke-[2.5]" />
                </motion.button>
                <span
                  className={`text-[10px] font-semibold mt-0.5 leading-none whitespace-nowrap ${
                    isActive
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {item.label}
                </span>
              </div>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className="relative min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-2xl transition-colors"
            >
              {isActive && (
                <motion.span
                  layoutId="bottom-nav-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-x-1.5 inset-y-1 rounded-2xl bg-emerald-500/12 dark:bg-emerald-400/15 -z-10"
                />
              )}
              <Icon
                className={`w-5 h-5 transition-colors ${
                  isActive
                    ? 'text-emerald-600 dark:text-emerald-400 stroke-[2.25]'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              />
              <span
                className={`text-[11px] font-medium leading-none whitespace-nowrap transition-colors ${
                  isActive
                    ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
