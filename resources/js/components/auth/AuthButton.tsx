import React from 'react';
import { Loader2 } from 'lucide-react';

type AuthButtonVariant = 'primary' | 'secondary' | 'google';

export interface AuthButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: AuthButtonVariant;
  loading?: boolean;
  leftIcon?: React.ReactNode;
}

const GoogleMark: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <path
      fill="#FFC107"
      d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.9z"
    />
    <path
      fill="#FF3D00"
      d="M6.3 14.7l6.6 4.8C14.7 16.1 19 13 24 13c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
    />
    <path
      fill="#4CAF50"
      d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.2 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
    />
    <path
      fill="#1976D2"
      d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.3 4.1-4.1 5.5l.1.1 6.2 5.2C39.2 36.3 44 31 44 24c0-1.3-.1-2.7-.4-3.9z"
    />
  </svg>
);

export const AuthButton: React.FC<AuthButtonProps> = ({
  variant = 'primary',
  loading = false,
  leftIcon,
  className = '',
  children,
  disabled,
  type = 'button',
  ...props
}) => {
  const isGoogle = variant === 'google';
  const icon = isGoogle ? <GoogleMark /> : leftIcon;

  return (
    <button
      type={type}
      className={`auth-btn auth-btn--${variant} ${className}`.trim()}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <Loader2 className="auth-btn__spinner" size={18} strokeWidth={2} aria-hidden="true" />
      ) : (
        icon && <span className="auth-btn__icon">{icon}</span>
      )}
      <span className="auth-btn__label">{children}</span>
    </button>
  );
};
