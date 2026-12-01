import React from 'react';

interface BrandMarkProps {
  compact?: boolean;
  inverse?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ compact = false, inverse = false }) => {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm ${
          inverse
            ? 'bg-white/15 text-amber-300 ring-1 ring-white/20'
            : 'bg-[#0B6E4F] text-white'
        }`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3L3 8l9 5 9-5-9-5z" strokeLinejoin="round" />
          <path d="M6 10.5V16c0 1.8 2.7 3.5 6 3.5s6-1.7 6-3.5v-5.5" strokeLinecap="round" />
          <path d="M21 8.5v6" strokeLinecap="round" />
        </svg>
      </div>
      {!compact && (
        <div className="min-w-0">
          <p
            className={`font-display text-base font-bold tracking-tight ${
              inverse ? 'text-white' : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            CampusUAO
          </p>
          <p
            className={`truncate text-xs ${
              inverse ? 'text-emerald-100/75' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Université Alassane Ouattara
          </p>
        </div>
      )}
    </div>
  );
};
