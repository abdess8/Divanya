import React from 'react';
import { WhatsAppIcon } from './WhatsAppIcon';

interface WhatsAppButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label?: string;
  busyLabel?: string;
  busy?: boolean;
  iconOnly?: boolean;
}

const baseClass =
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors font-bold uppercase tracking-widest';

export const WhatsAppButton: React.FC<WhatsAppButtonProps> = ({
  label = 'Partager',
  busyLabel = 'Partage...',
  busy = false,
  iconOnly = false,
  className = '',
  type = 'button',
  children,
  ...props
}) => (
  <button
    type={type}
    disabled={busy || props.disabled}
    className={`${baseClass} bg-[#25D366] hover:bg-[#1ebe57] text-white ${
      iconOnly ? 'p-1.5 rounded-[8px]' : 'py-2 px-3.5 text-xs rounded-[11px]'
    } ${className}`}
    title={typeof children === 'string' ? children : label}
    {...props}
  >
    <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
    {!iconOnly && <span>{busy ? busyLabel : children ?? label}</span>}
  </button>
);
