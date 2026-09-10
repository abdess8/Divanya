import React from 'react';
import { QuotationVisualMode } from '../../types';
import { Sparkles } from 'lucide-react';

interface QuotationModeSelectorProps {
  mode: QuotationVisualMode;
  onChange: (mode: QuotationVisualMode) => void;
  className?: string;
  size?: 'sm' | 'md';
}

export const QuotationModeSelector: React.FC<QuotationModeSelectorProps> = ({
  mode,
  onChange,
  className = '',
  size = 'md',
}) => {
  const isSmall = size === 'sm';

  return (
    <div
      className={`inline-flex items-center p-0.5 rounded-[9px] bg-[#EFECE6] dark:bg-zinc-800/90 border border-[#DDD7CC] dark:border-zinc-700 shadow-inner select-none ${className}`}
      role="radiogroup"
      aria-label="Mode visuel du devis"
    >
      {/* STANDARD MODE BUTTON */}
      <button
        type="button"
        role="radio"
        aria-checked={mode === 'standard'}
        onClick={() => onChange('standard')}
        className={`rounded-[7px] transition-all duration-150 font-semibold cursor-pointer ${
          isSmall ? 'py-1 px-2.5 text-[10.5px]' : 'py-1.5 px-3.5 text-xs'
        } ${
          mode === 'standard'
            ? 'bg-white dark:bg-zinc-900 text-[#1F2937] dark:text-white shadow-xs border border-[#E5E7EB] dark:border-zinc-700 font-bold'
            : 'text-[#6B7280] dark:text-zinc-400 hover:text-[#111827] dark:hover:text-zinc-200'
        }`}
      >
        STANDARD
      </button>

      {/* LUXURY MODE BUTTON */}
      <button
        type="button"
        role="radio"
        aria-checked={mode === 'luxury'}
        onClick={() => onChange('luxury')}
        className={`rounded-[7px] transition-all duration-150 font-semibold cursor-pointer flex items-center gap-1.5 ${
          isSmall ? 'py-1 px-2.5 text-[10.5px]' : 'py-1.5 px-3.5 text-xs'
        } ${
          mode === 'luxury'
            ? 'bg-gradient-to-r from-[#DFD0B5] via-[#C9A44A] to-[#D8C29A] text-[#241F18] shadow-xs border border-[#B89237] font-bold'
            : 'text-[#6B7280] dark:text-zinc-400 hover:text-[#9A7B2C] dark:hover:text-[#D8C29A]'
        }`}
      >
        <span className="text-[11px] font-normal">✦</span>
        <span>LUXURY</span>
      </button>
    </div>
  );
};
