import React from 'react';
import { LoginForm } from './LoginForm';

export const LoginView: React.FC = () => {
  return (
    <main className="auth-page" aria-label="Connexion">
      <div className="auth-page__bg" aria-hidden="true" />
      <div className="auth-page__overlay" aria-hidden="true" />

      <section className="auth-card" aria-labelledby="auth-heading">
        <div className="auth-card__form">
          <span id="auth-heading" className="sr-only">
            Connexion à l&apos;espace Divanya
          </span>
          <LoginForm />
        </div>

        <aside className="auth-card__visual" aria-hidden="true">
          <img
            src="/assets/divanya-showroom-real.jpg"
            alt=""
            className="auth-card__visual-img"
            loading="eager"
            decoding="async"
          />
        </aside>
      </section>
    </main>
  );
};
