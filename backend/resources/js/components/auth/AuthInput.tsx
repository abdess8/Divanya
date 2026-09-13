import React, { forwardRef, useId } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export interface AuthInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  type?: 'text' | 'email' | 'password';
  error?: string;
  showPasswordToggle?: boolean;
  passwordVisible?: boolean;
  onTogglePassword?: () => void;
}

export const AuthInput = forwardRef<HTMLInputElement, AuthInputProps>(
  (
    {
      label,
      type = 'text',
      error,
      className = '',
      id,
      showPasswordToggle = false,
      passwordVisible = false,
      onTogglePassword,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorId = `${inputId}-error`;
    const resolvedType = showPasswordToggle ? (passwordVisible ? 'text' : 'password') : type;

    return (
      <div className={`auth-field ${className}`.trim()}>
        <label htmlFor={inputId} className="auth-label">
          {label}
        </label>
        <div className="auth-input-wrap">
          <input
            ref={ref}
            id={inputId}
            type={resolvedType}
            className={`auth-input${error ? ' auth-input--error' : ''}${showPasswordToggle ? ' auth-input--with-toggle' : ''}`}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            {...props}
          />
          {showPasswordToggle && (
            <button
              type="button"
              className="auth-password-toggle"
              onClick={onTogglePassword}
              aria-label={passwordVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              tabIndex={0}
            >
              {passwordVisible ? <EyeOff size={18} strokeWidth={1.75} /> : <Eye size={18} strokeWidth={1.75} />}
            </button>
          )}
        </div>
        {error && (
          <p id={errorId} className="auth-field-error" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  },
);

AuthInput.displayName = 'AuthInput';
