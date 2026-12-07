import React from 'react';
import { motion } from 'motion/react';

export const ShopLogo: React.FC<{ size?: number }> = ({ size = 40 }) => {
  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.06, rotate: 2 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 360, damping: 24 }}
      style={{ width: size, height: size }}
      className="relative shrink-0 rounded-2xl bg-gradient-to-br from-emerald-500/25 via-teal-500/15 to-sky-500/20 dark:from-emerald-400/20 dark:via-teal-500/15 dark:to-cyan-500/20 border border-emerald-500/30 dark:border-emerald-400/25 backdrop-blur-xl flex items-center justify-center shadow-sm shadow-emerald-500/10"
    >
      <svg
        viewBox="0 0 32 32"
        fill="none"
        className="w-6 h-6 text-emerald-600 dark:text-emerald-300"
        aria-hidden="true"
      >
        <motion.path
          d="M6 12.5L16 5L26 12.5V24.5C26 25.6046 25.1046 26.5 24 26.5H8C6.89543 26.5 6 25.6046 6 24.5V12.5Z"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0.2, opacity: 0.5 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        />
        <motion.path
          d="M11.5 20.5V15.5C11.5 14.3954 12.3954 13.5 13.5 13.5H18.5C19.6046 13.5 20.5 14.3954 20.5 15.5V20.5"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          initial={{ opacity: 0, y: 2 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.5 }}
        />
        <motion.path
          d="M16 9.5V13.5"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          animate={{ scaleY: [1, 1.15, 1] }}
          transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
        />
      </svg>
    </motion.div>
  );
};
