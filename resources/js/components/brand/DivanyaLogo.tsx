import React from 'react';

const DEFAULT_LOGO = '/divanya-logo-transparent.png';

interface DivanyaLogoProps {
  className?: string;
  variant?: 'light' | 'dark' | 'auto' | 'sidebar' | 'quotation';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showSubtitle?: boolean;
  useImage?: boolean;
  src?: string;
}

export const DivanyaLogo: React.FC<DivanyaLogoProps> = ({
  className = '',
  variant = 'auto',
  size = 'md',
  showSubtitle = false,
  src,
}) => {
  const logoSrc =
    !src || src.includes('WhatsApp Image 2026-09-03 at 11.17.35')
      ? DEFAULT_LOGO
      : src;
  const heightMap = {
    xs: 'h-6',
    sm: 'h-8',
    md: 'h-11',
    lg: 'h-14',
    xl: 'h-20',
  };

  const img = (
    <img
      src={logoSrc}
      alt="GROUPE DIVANYA LUXURY"
      className={`${variant === 'sidebar' ? 'h-10' : variant === 'quotation' ? 'h-14' : heightMap[size]} w-auto object-contain block`}
      style={{ maxWidth: variant === 'sidebar' ? '170px' : variant === 'quotation' ? '240px' : undefined }}
      referrerPolicy="no-referrer"
      onError={(e) => {
        if (e.currentTarget.src !== window.location.origin + '/divanya-logo.png') {
          e.currentTarget.src = '/divanya-logo.png';
        }
      }}
    />
  );

  if (variant === 'sidebar') {
    return (
      <div className={`inline-flex flex-col items-start select-none ${className}`}>
        {img}
        {showSubtitle && (
          <div className="flex items-center gap-1.5 mt-2 text-[9px] font-semibold tracking-[0.2em] text-[#D99A00]">
            <span>MOBILIER</span>
            <span>•</span>
            <span>SHOWROOM</span>
          </div>
        )}
      </div>
    );
  }

  if (variant === 'dark') {
    return (
      <div className={`inline-flex flex-col items-start select-none ${className}`}>
        {img}
        {showSubtitle && (
          <div className="flex items-center gap-2 mt-1.5 text-[9px] font-bold tracking-[0.22em] text-[#D99A00]">
            <span>MOBILIER</span>
            <span>•</span>
            <span>SALON</span>
            <span>•</span>
            <span>FOURNITURE</span>
          </div>
        )}
      </div>
    );
  }

  if (variant === 'quotation') {
    return (
      <div className={`inline-flex flex-col items-start select-none ${className}`}>
        {img}
        {showSubtitle && (
          <div className="text-[10px] font-semibold tracking-[0.25em] text-[#D99A00] mt-1">
            MOBILIER DE PRESTIGE & AMÉNAGEMENT
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`inline-flex flex-col items-start select-none ${className}`}>
      {img}
      {showSubtitle && (
        <div className="flex items-center gap-2 mt-1.5 text-[9px] font-bold tracking-[0.22em] text-[#D99A00]">
          <span>MOBILIER</span>
          <span>•</span>
          <span>SALON</span>
          <span>•</span>
          <span>FOURNITURE</span>
        </div>
      )}
    </div>
  );
};
