import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { storeApi } from '../api';
import { useStore } from '../StoreContext';
import { displayTitle, formatPrice, productPath, showroomWhatsAppUrl } from '../format';
import { StoreOrder } from '../types';

const inputClass = 'mt-1 w-full rounded-lg border border-[#E4DDD2] bg-white px-3 py-2.5 text-sm outline-none';

export const CartPage: React.FC = () => {
  const { cart, productById, setQuantity, removeFromCart, clearCart, home, profile, saveProfile, loading } = useStore();
  const currency = home?.settings.currencyLabel ?? 'DH';
  const [form, setForm] = useState({ ...profile, notes: '' });
  const [order, setOrder] = useState<StoreOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const lines = cart
    .map(line => ({ ...line, product: productById(line.productId) }))
    .filter(line => line.product);
  const total = lines.reduce((sum, line) => sum + (line.product?.sellingPriceTTC ?? 0) * line.quantity, 0);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSending(true);
    setError(null);
    try {
      const created = await storeApi.checkout({
        customerName: form.name,
        email: form.email,
        phone: form.phone,
        city: form.city,
        address: form.address,
        notes: form.notes,
        items: lines.map(line => ({ productId: line.productId, quantity: line.quantity })),
      });
      saveProfile({ name: form.name, email: form.email, phone: form.phone, city: form.city, address: form.address });
      clearCart();
      setOrder(created);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Commande impossible.');
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return <p className="px-6 py-20 text-center text-sm text-[#8A8175]">Chargement…</p>;
  }

  if (order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#8A8175]">Commande enregistrée</p>
        <h1 className="materia-display mt-3 text-5xl">Merci</h1>
        <p className="mt-4 text-sm leading-relaxed text-[#4E483F]">
          Votre demande <strong>{order.reference}</strong> est bien reçue. Le showroom vous confirme la disponibilité et le règlement.
        </p>
        <p className="mt-3 text-lg font-semibold">{formatPrice(order.totalTTC, currency)}</p>
        <Link to="/boutique" className="mt-8 inline-flex rounded-md bg-[#161616] px-4 py-2.5 text-sm text-white">
          Retour à la boutique
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-[1240px] gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1.2fr_0.8fr]">
      <div>
        <h1 className="materia-display text-5xl">Panier</h1>
        {lines.length === 0 ? (
          <p className="mt-8 text-sm text-[#6F675F]">
            Votre panier est vide. <Link className="underline" to="/boutique/produits">Voir les produits</Link>
          </p>
        ) : (
          <ul className="mt-6 divide-y divide-[#E6DFD4]">
            {lines.map(line => (
              <li key={line.productId} className="flex gap-4 py-4">
                <Link to={productPath(line.productId)} className="h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-[#E7E0D4]">
                  <img src={line.product?.image} alt="" className="h-full w-full object-cover" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link to={productPath(line.productId)} className="text-sm font-medium">{displayTitle(line.product?.title ?? '')}</Link>
                  <p className="mt-1 text-xs text-[#8A8175]">{line.product?.reference}</p>
                  <p className="mt-2 text-sm font-semibold">{formatPrice(line.product?.sellingPriceTTC ?? 0, currency)}</p>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="inline-flex items-center rounded-md border border-[#E4DDD2] bg-white">
                      <button type="button" aria-label="Diminuer" className="px-2 py-1" onClick={() => setQuantity(line.productId, line.quantity - 1)}>
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs">{line.quantity}</span>
                      <button type="button" aria-label="Augmenter" className="px-2 py-1" onClick={() => setQuantity(line.productId, line.quantity + 1)}>
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button type="button" onClick={() => removeFromCart(line.productId)} className="text-[#8A8175]" aria-label="Retirer">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <form onSubmit={submit} className="h-fit rounded-2xl bg-white p-5 sm:p-6">
        <h2 className="text-lg font-medium">Coordonnées</h2>
        <p className="mt-1 text-xs text-[#8A8175]">Le montant est calculé sur les prix du catalogue. Le showroom confirme ensuite la commande.</p>
        <label className="mt-4 block text-xs">Nom
          <input required className={inputClass} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} />
        </label>
        <label className="mt-3 block text-xs">E-mail
          <input required type="email" className={inputClass} value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} />
        </label>
        <label className="mt-3 block text-xs">Téléphone
          <input required className={inputClass} value={form.phone} onChange={event => setForm({ ...form, phone: event.target.value })} />
        </label>
        <label className="mt-3 block text-xs">Ville
          <input required className={inputClass} value={form.city} onChange={event => setForm({ ...form, city: event.target.value })} />
        </label>
        <label className="mt-3 block text-xs">Adresse
          <input required className={inputClass} value={form.address} onChange={event => setForm({ ...form, address: event.target.value })} />
        </label>
        <label className="mt-3 block text-xs">Note
          <textarea className={inputClass} rows={3} value={form.notes} onChange={event => setForm({ ...form, notes: event.target.value })} />
        </label>
        <div className="mt-5 flex items-center justify-between text-sm">
          <span>Total</span>
          <strong>{formatPrice(total, currency)}</strong>
        </div>
        {error && <p className="mt-3 text-xs text-[#9F1239]">{error}</p>}
        <button type="submit" disabled={sending || lines.length === 0} className="mt-4 w-full rounded-md bg-[#161616] px-4 py-3 text-sm text-white disabled:opacity-50">
          {sending ? 'Envoi…' : 'Confirmer la demande'}
        </button>
      </form>
    </div>
  );
};

export const AccountPage: React.FC = () => {
  const { profile } = useStore();
  const [reference, setReference] = useState('');
  const [email, setEmail] = useState(profile.email);
  const [order, setOrder] = useState<StoreOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const currency = 'DH';

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSending(true);
    setError(null);
    setOrder(null);
    try {
      setOrder(await storeApi.track(reference.trim(), email.trim()));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Commande introuvable.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
      <p className="text-[11px] uppercase tracking-[0.18em] text-[#8A8175]">Mon compte</p>
      <h1 className="materia-display mt-2 text-5xl">Suivre une commande</h1>
      <p className="mt-3 text-sm text-[#6F675F]">Indiquez la référence reçue après votre demande et l’e-mail utilisé.</p>
      <form onSubmit={submit} className="mt-6 rounded-2xl bg-white p-5">
        <label className="block text-xs">Référence
          <input required className={inputClass} value={reference} onChange={event => setReference(event.target.value)} placeholder="MC-2026-0001" />
        </label>
        <label className="mt-3 block text-xs">E-mail
          <input required type="email" className={inputClass} value={email} onChange={event => setEmail(event.target.value)} />
        </label>
        {error && <p className="mt-3 text-xs text-[#9F1239]">{error}</p>}
        <button type="submit" disabled={sending} className="mt-4 rounded-md bg-[#161616] px-4 py-2.5 text-sm text-white">
          {sending ? 'Recherche…' : 'Afficher la commande'}
        </button>
      </form>
      {order && (
        <div className="mt-5 rounded-2xl bg-white p-5 text-sm">
          <p className="font-semibold">{order.reference}</p>
          <p className="mt-1 capitalize text-[#6F675F]">Statut : {order.status}</p>
          <p className="mt-2">{formatPrice(order.totalTTC, currency)}</p>
          <ul className="mt-3 space-y-1 text-[#4E483F]">
            {order.items.map(item => (
              <li key={item.id}>{item.quantity} × {displayTitle(item.title)}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { home } = useStore();
  const visitQuery = home ? `${home.settings.contactAddress}, ${home.settings.contactCity}` : 'Casablanca';
  return (
    <InfoSplit
      kicker="Showroom"
      title="Votre prochain coup de cœur vous attend à Casablanca"
      intro={home && (
        <div className="text-sm leading-relaxed text-[#4E483F]">
          <p>Découvrez les matières, appréciez les proportions et imaginez chaque pièce chez vous. Notre équipe vous accompagne dans vos choix.</p>
          <p className="mt-4">{home.settings.contactAddress}</p>
          <p>{home.settings.contactCity}</p>
          <p className="mt-3">{home.settings.contactPhone}</p>
          <p>{home.settings.contactEmail}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href={`https://maps.google.com/?q=${encodeURIComponent(visitQuery)}`}
              className="inline-flex rounded-md bg-[#161616] px-4 py-2.5 text-sm text-white"
            >
              Nous rendre visite
            </a>
            <a
              href={showroomWhatsAppUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex rounded-md border border-[#E4DDD2] bg-white px-4 py-2.5 text-sm"
            >
              Échanger sur WhatsApp
            </a>
          </div>
        </div>
      )}
    >
      <InquiryForm type="contact" />
    </InfoSplit>
  );
};

export const AboutPage: React.FC = () => {
  const { home } = useStore();
  if (!home) return null;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="text-[11px] uppercase tracking-[0.18em] text-[#8A8175]">L’univers Divanya</p>
      <h1 className="materia-display mt-2 text-balance text-4xl leading-tight sm:text-5xl">{home.settings.aboutTitle}</h1>
      <p className="mt-6 whitespace-pre-line text-sm leading-relaxed text-[#4E483F]">{home.settings.aboutBody}</p>
      <Link to="/boutique" className="mt-6 inline-flex rounded-md bg-[#161616] px-4 py-2.5 text-sm text-white">
        Découvrir Divanya Luxury
      </Link>
    </div>
  );
};

export const ProPage: React.FC = () => {
  const { home } = useStore();
  return (
    <InfoSplit
      kicker="Espace professionnels"
      title={home?.settings.proTitle ?? 'Professionnels'}
      intro={(
        <div>
          <p className="text-sm leading-relaxed text-[#4E483F]">{home?.settings.proIntro}</p>
          <ul className="mt-4 space-y-2 text-sm">
            {(home?.settings.proPoints ?? []).map(point => (
              <li key={point}>· {point}</li>
            ))}
          </ul>
        </div>
      )}
    >
      <InquiryForm type="devis_pro" />
    </InfoSplit>
  );
};

export const InspirationsPage: React.FC = () => {
  const { home } = useStore();
  const banner = home?.banners.find(item => item.slot === 'inspirations');
  return (
    <div>
      <section className="relative min-h-[320px] overflow-hidden bg-[#C8BBA8]">
        {banner?.image && <img src={banner.image} alt="" className="absolute inset-0 h-full w-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-r from-black/50 to-transparent" />
        <div className="relative mx-auto flex min-h-[320px] max-w-[1240px] flex-col justify-end px-4 py-10 text-white sm:px-6">
          <h1 className="materia-display text-balance text-4xl leading-tight sm:text-6xl">{banner?.mobileTitle || banner?.title || 'Inspirations'}</h1>
          {banner?.subtitle && <p className="mt-3 max-w-lg text-sm">{banner.subtitle}</p>}
        </div>
      </section>
      <div className="mx-auto grid max-w-[1240px] gap-4 px-4 py-8 sm:px-6 md:grid-cols-3">
        {(home?.collections ?? []).map(collection => (
          <Link key={collection.id} to={`/boutique/collections/${collection.slug}`} className="store-banner overflow-hidden bg-white">
            <img src={collection.image} alt="" className="h-52 w-full object-cover" />
            <div className="p-4">
              <h2 className="materia-display text-3xl">{collection.name}</h2>
              <p className="mt-2 text-sm text-[#6F675F]">{collection.description}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

const InfoSplit: React.FC<{ kicker: string; title: string; intro?: React.ReactNode; children: React.ReactNode }> = ({ kicker, title, intro, children }) => (
  <div className="mx-auto grid max-w-[1100px] items-start gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2">
    <div>
      <p className="text-[11px] uppercase tracking-[0.18em] text-[#8A8175]">{kicker}</p>
      <h1 className="materia-display mt-2 text-balance text-4xl leading-tight sm:text-5xl">{title}</h1>
      {intro && <div className="mt-6">{intro}</div>}
    </div>
    {children}
  </div>
);

const InquiryForm: React.FC<{ type: 'contact' | 'devis_pro' }> = ({ type }) => {
  const [form, setForm] = useState({ name: '', email: '', phone: '', company: '', city: '', message: '' });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSending(true);
    setError(null);
    try {
      await storeApi.inquiry({ type, ...form });
      setSent(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Envoi impossible.');
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return <p className="rounded-2xl bg-white p-5 text-sm">Message bien reçu. Le showroom vous répondra rapidement.</p>;
  }

  return (
    <form onSubmit={submit} className="rounded-2xl bg-white p-5">
      <label className="block text-xs">Nom
        <input required className={inputClass} value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} />
      </label>
      <label className="mt-3 block text-xs">E-mail
        <input required type="email" className={inputClass} value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} />
      </label>
      <label className="mt-3 block text-xs">Téléphone
        <input required className={inputClass} value={form.phone} onChange={event => setForm({ ...form, phone: event.target.value })} />
      </label>
      {type === 'devis_pro' && (
        <label className="mt-3 block text-xs">Société
          <input className={inputClass} value={form.company} onChange={event => setForm({ ...form, company: event.target.value })} />
        </label>
      )}
      <label className="mt-3 block text-xs">Ville
        <input className={inputClass} value={form.city} onChange={event => setForm({ ...form, city: event.target.value })} />
      </label>
      <label className="mt-3 block text-xs">Message
        <textarea required rows={4} className={inputClass} value={form.message} onChange={event => setForm({ ...form, message: event.target.value })} />
      </label>
      {error && <p className="mt-3 text-xs text-[#9F1239]">{error}</p>}
      <button type="submit" disabled={sending} aria-busy={sending} className="mt-4 rounded-md bg-[#161616] px-4 py-2.5 text-sm text-white disabled:opacity-60">
        {sending ? 'Envoi…' : type === 'devis_pro' ? 'Envoyer ma demande' : 'Envoyer'}
      </button>
    </form>
  );
};
