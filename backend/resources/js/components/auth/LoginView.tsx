import React, { FormEvent, useState } from 'react';
import { AlertCircle, LockKeyhole, Mail } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DivanyaLogo } from '../brand/DivanyaLogo';

const DEMO_PASSWORD = 'DivanyaDemo2026!';

export const LoginView: React.FC = () => {
  const { login } = useApp();
  const [email, setEmail] = useState('directrice@divanya.ma');
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await login(email, password, remember);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Connexion impossible.');
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F8F9FA] px-4 py-10 flex items-center justify-center font-['Montserrat',_sans-serif]">
      <section className="w-full max-w-md bg-white border border-[#E8E5DE] shadow-xl p-8">
        <div className="mb-8">
          <DivanyaLogo variant="sidebar" showSubtitle />
          <p className="mt-4 text-sm text-[#7A7A7A]">Connectez-vous à l’espace commercial sécurisé.</p>
        </div>

        {error && (
          <div className="mb-5 flex gap-2 border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-xs font-semibold text-[#171717]">
            Adresse e-mail
            <span className="relative mt-2 block">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A7A7A]" />
              <input
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={event => setEmail(event.target.value)}
                className="w-full border border-[#E8E5DE] py-3 pl-10 pr-3 font-normal outline-none focus:border-[#D99A00]"
              />
            </span>
          </label>

          <label className="block text-xs font-semibold text-[#171717]">
            Mot de passe
            <span className="relative mt-2 block">
              <LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A7A7A]" />
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={event => setPassword(event.target.value)}
                className="w-full border border-[#E8E5DE] py-3 pl-10 pr-3 font-normal outline-none focus:border-[#D99A00]"
              />
            </span>
          </label>

          <label className="flex items-center gap-2 text-xs text-[#7A7A7A]">
            <input
              type="checkbox"
              checked={remember}
              onChange={event => setRemember(event.target.checked)}
              className="accent-[#D99A00]"
            />
            Rester connecté
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#171717] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#D99A00] disabled:cursor-wait disabled:opacity-60"
          >
            {submitting ? 'Connexion…' : 'Se connecter'}
          </button>
        </form>

        {import.meta.env.DEV && (
          <div className="mt-6 border-t border-[#E8E5DE] pt-5 text-[11px] leading-5 text-[#7A7A7A]">
            <p className="font-semibold text-[#171717]">Compte administrateur</p>
            <p>Super Admin : directrice@divanya.ma</p>
            <p>Mot de passe : {DEMO_PASSWORD}</p>
          </div>
        )}
      </section>
    </main>
  );
};
