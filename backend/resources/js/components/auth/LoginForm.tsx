import React, { FormEvent, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AuthInput } from './AuthInput';
import { AuthButton } from './AuthButton';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FormStatus = 'idle' | 'loading' | 'error' | 'success';

export const LoginForm: React.FC = () => {
  const { login, showToast } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [status, setStatus] = useState<FormStatus>('idle');
  const [formError, setFormError] = useState('');

  const validate = (): boolean => {
    let valid = true;
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setEmailError('L’adresse e-mail est obligatoire.');
      valid = false;
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setEmailError('Veuillez saisir une adresse e-mail valide.');
      valid = false;
    } else {
      setEmailError('');
    }

    if (!password) {
      setPasswordError('Le mot de passe est obligatoire.');
      valid = false;
    } else {
      setPasswordError('');
    }

    return valid;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError('');

    if (!validate()) {
      setStatus('error');
      return;
    }

    setStatus('loading');

    try {
      await login(email.trim(), password, remember);
      setStatus('success');
    } catch (reason) {
      const message =
        reason instanceof Error ? reason.message : 'Identifiants incorrects. Veuillez réessayer.';
      setFormError(message);
      setStatus('error');
    }
  };

  const handleForgotPassword = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    showToast('Contactez votre administrateur pour réinitialiser votre mot de passe.', 'info');
  };

  const isLoading = status === 'loading';
  const isSuccess = status === 'success';

  return (
    <div className="auth-form-root">
      <div className="auth-brand-mark">
        <img
          src="/divanya-logo-transparent.png"
          alt="GROUPE DIVANYA LUXURY"
          className="auth-brand-mark__img"
        />
      </div>

      <header className="auth-form-header">
        <h1 className="auth-title">Bon retour</h1>
        <p className="auth-subtitle">Veuillez renseigner vos informations</p>
      </header>

      {formError && (
        <div className="auth-alert auth-alert--error" role="alert">
          <AlertCircle size={16} strokeWidth={2} aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      {isSuccess && (
        <div className="auth-alert auth-alert--success" role="status">
          <CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" />
          <span>Connexion réussie. Redirection…</span>
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <AuthInput
          label="Adresse e-mail"
          type="email"
          name="email"
          autoComplete="username"
          inputMode="email"
          placeholder="Entrez votre adresse e-mail"
          value={email}
          onChange={event => {
            setEmail(event.target.value);
            if (emailError) setEmailError('');
            if (formError) setFormError('');
          }}
          error={emailError}
          disabled={isLoading || isSuccess}
          required
        />

        <AuthInput
          label="Mot de passe"
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="Entrez votre mot de passe"
          value={password}
          onChange={event => {
            setPassword(event.target.value);
            if (passwordError) setPasswordError('');
            if (formError) setFormError('');
          }}
          error={passwordError}
          showPasswordToggle
          passwordVisible={passwordVisible}
          onTogglePassword={() => setPasswordVisible(visible => !visible)}
          disabled={isLoading || isSuccess}
          required
        />

        <div className="auth-form-row">
          <label className="auth-remember">
            <input
              type="checkbox"
              checked={remember}
              onChange={event => setRemember(event.target.checked)}
              disabled={isLoading || isSuccess}
              className="auth-checkbox"
            />
            <span>Se souvenir de moi</span>
          </label>

          <a href="#mot-de-passe-oublie" className="auth-link" onClick={handleForgotPassword}>
            Mot de passe oublié ?
          </a>
        </div>

        <AuthButton type="submit" variant="primary" loading={isLoading} disabled={isSuccess}>
          {isSuccess ? 'Connecté' : 'Se connecter'}
        </AuthButton>
      </form>
    </div>
  );
};
