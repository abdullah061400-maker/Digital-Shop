import React from 'react';
import { motion } from 'motion/react';
import { BackgroundStyle } from '../types/shop';

interface AmbientBackgroundProps {
  bgStyle?: BackgroundStyle;
}

const PARTICLES = [
  { id: 1, top: '14%', left: '18%', size: 6, duration: 9, delay: 0 },
  { id: 2, top: '26%', left: '76%', size: 8, duration: 12, delay: 1 },
  { id: 3, top: '42%', left: '34%', size: 5, duration: 10, delay: 2 },
  { id: 4, top: '58%', left: '84%', size: 7, duration: 14, delay: 0.5 },
  { id: 5, top: '72%', left: '22%', size: 9, duration: 11, delay: 1.5 },
  { id: 6, top: '18%', left: '54%', size: 5, duration: 13, delay: 2.5 },
  { id: 7, top: '82%', left: '62%', size: 6, duration: 10, delay: 0.8 },
  { id: 8, top: '48%', left: '10%', size: 7, duration: 12, delay: 1.8 },
  { id: 9, top: '34%', left: '90%', size: 5, duration: 9, delay: 0.3 },
  { id: 10, top: '66%', left: '48%', size: 6, duration: 13, delay: 2.1 },
];

export const AmbientBackground: React.FC<AmbientBackgroundProps> = ({ bgStyle = 'aurora' }) => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none transition-colors duration-500 bg-slate-100 dark:bg-[#050811]"
    >
      {/* Base radial wash */}
      <div
        className={`absolute inset-0 ${
          bgStyle === 'minimal'
            ? 'bg-gradient-to-b from-slate-100 via-slate-50 to-slate-200/70 dark:from-[#080c17] dark:via-[#050811] dark:to-[#03050a]'
            : 'bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky-200/40 via-slate-100 to-slate-200/60 dark:from-emerald-950/35 dark:via-[#060913] dark:to-[#03050a]'
        }`}
      />

      {bgStyle === 'aurora' && (
        <>
          <div
            className="animate-mesh-1 absolute -top-[18%] -left-[12%] h-[62vw] w-[62vw] max-h-[680px] max-w-[680px] rounded-full opacity-55 dark:opacity-40 blur-[110px]
              bg-gradient-to-br from-emerald-300/50 via-teal-200/40 to-cyan-200/30
              dark:from-emerald-600/30 dark:via-teal-700/20 dark:to-cyan-900/20"
          />
          <div
            className="animate-mesh-2 absolute -bottom-[20%] -right-[10%] h-[68vw] w-[68vw] max-h-[760px] max-w-[760px] rounded-full opacity-50 dark:opacity-35 blur-[120px]
              bg-gradient-to-tl from-indigo-300/45 via-sky-200/40 to-blue-200/30
              dark:from-indigo-700/30 dark:via-blue-800/20 dark:to-slate-900/20"
          />
          <div
            className="animate-mesh-3 absolute top-[28%] left-[25%] h-[42vw] w-[42vw] max-h-[480px] max-w-[480px] rounded-full opacity-35 dark:opacity-25 blur-[100px]
              bg-gradient-to-r from-amber-200/40 via-emerald-200/30 to-sky-200/35
              dark:from-amber-600/15 dark:via-emerald-500/15 dark:to-sky-600/20"
          />
        </>
      )}

      {bgStyle === 'particles' && (
        <>
          <div className="absolute top-[-10%] left-[20%] h-[50vw] w-[50vw] max-h-[520px] max-w-[520px] rounded-full opacity-30 dark:opacity-20 blur-[120px] bg-emerald-400/30 dark:bg-emerald-600/25" />
          <div className="absolute bottom-[-10%] right-[15%] h-[45vw] w-[45vw] max-h-[480px] max-w-[480px] rounded-full opacity-25 dark:opacity-20 blur-[120px] bg-sky-400/25 dark:bg-sky-700/20" />
          {PARTICLES.map((p) => (
            <motion.div
              key={p.id}
              style={{ top: p.top, left: p.left, width: p.size, height: p.size }}
              animate={{
                y: [-14, 14, -14],
                x: [-8, 10, -8],
                opacity: [0.25, 0.75, 0.25],
              }}
              transition={{
                duration: p.duration,
                delay: p.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="absolute rounded-full bg-emerald-500/45 dark:bg-emerald-300/40 blur-[1px]"
            />
          ))}
        </>
      )}

      {bgStyle === 'minimal' && (
        <div className="absolute top-0 inset-x-0 h-72 bg-gradient-to-b from-emerald-500/[0.05] dark:from-emerald-500/[0.07] to-transparent" />
      )}

      {/* Ultra-fine glass grain overlay */}
      <div
        className="absolute inset-0 opacity-[0.02] dark:opacity-[0.035]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.45) 0.5px, transparent 0.5px)',
          backgroundSize: '24px 24px',
        }}
      />
    </div>
  );
};
