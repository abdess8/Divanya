import React from 'react';

interface MerciSignatureProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  subtitle?: string;
  align?: 'left' | 'center' | 'right';
}

export const MerciSignature: React.FC<MerciSignatureProps> = ({
  className = '',
  size = 'md',
  subtitle = 'de votre confiance.',
  align = 'left',
}) => {
  const fontSizes = {
    sm: { merci: 'text-[32px]', sub: 'text-[10px]' },
    md: { merci: 'text-[44px]', sub: 'text-[11.5px]' },
    lg: { merci: 'text-[54px]', sub: 'text-[13px]' },
  };

  const alignClass = {
    left: 'items-start text-left',
    center: 'items-center text-center',
    right: 'items-end text-right',
  }[align];

  return (
    <div className={`inline-flex flex-col ${alignClass} select-none ${className}`}>
      <span
        className={`text-[#1F1C18] font-normal leading-[1] ${fontSizes[size].merci}`}
        style={{
          fontFamily: "'Alex Brush', 'Pinyon Script', cursive",
          transform: 'translateY(2px)',
        }}
      >
        Merci
      </span>
      <span
        className={`font-sans font-normal text-[#4A453E] tracking-[0.08em] ${fontSizes[size].sub} pl-1`}
        style={{ marginTop: '-4px' }}
      >
        {subtitle}
      </span>
    </div>
  );
};
