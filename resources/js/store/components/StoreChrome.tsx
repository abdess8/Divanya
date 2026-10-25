import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Gem,
  Headphones,
  Heart,
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  Truck,
  UserRound,
  X,
} from 'lucide-react';
import { DivanyaLogo } from '../../components/brand/DivanyaLogo';
import { useStore } from '../StoreContext';
import { displayTitle, formatPrice, productPath } from '../format';
import { StoreProduct, StoreTrustItem } from '../types';

const trustIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  truck: Truck,
  shield: ShieldCheck,
  headset: Headphones,
  gem: Gem,
};

export const TrustList: React.FC<{ items: StoreTrustItem[]; tone?: 'light' | 'dark' }> = ({ items, tone = 'dark' }) => (
  <div
    className={`grid gap-3 ${tone === 'light' ? 'text-white' : 'text-[#1C1917]'}`}
    style={{ gridTemplateColumns: `repeat(${Math.min(items.length, 3)}, minmax(0, 1fr))` }}
  >
    {items.map(item => {
      const Icon = trustIcons[item.icon] ?? ShieldCheck;
      return (
        <div key={item.id} className="flex items-start gap-2.5 min-w-0">
          <Icon className="mt-0.5 h-6 w-6 shrink-0 sm:h-8 sm:w-8" />
          <div className="min-w-0">
            <p className="text-xs font-medium leading-tight sm:text-sm">{item.title}</p>
            {item.subtitle && (
              <p className={`text-[11px] leading-tight sm:text-xs ${tone === 'light' ? 'text-white/75' : 'text-[#7A736A]'}`}>
                {item.subtitle}
              </p>
            )}
          </div>
        </div>
      );
    })}
  </div>
);

export const ProductCard: React.FC<{ product: StoreProduct }> = ({ product }) => {
  const { toggleFavorite, isFavorite, home } = useStore();
  const currency = home?.settings.currencyLabel ?? 'DH';
  const favorite = isFavorite(product.id);
  const [popKey, setPopKey] = useState(0);
  const badgeDark = product.badge?.toLowerCase().includes('best');

  return (
    <article className="flex flex-col min-w-0">
      <div className="relative">
        <Link to={productPath(product.id)} aria-label={`Découvrir la pièce : ${displayTitle(product.title)}`} className="block overflow-hidden bg-[#E7E0D4] aspect-[4/5] sm:aspect-square">
          <img
            src={product.image}
            alt={displayTitle(product.title)}
            className="h-full w-full object-cover transition duration-500 hover:scale-[1.03]"
          />
        </Link>
        {product.badge && (
          <span
            className={`absolute left-2 top-2 rounded px-2 py-0.5 text-[10px] font-medium ${
              badgeDark ? 'bg-[#2C2825] text-white' : 'bg-[#E6D3B5] text-[#3E352C]'
            }`}
          >
            {product.badge}
          </span>
        )}
        <button
          type="button"
          aria-label={favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          onClick={() => {
            toggleFavorite(product.id);
            setPopKey(key => key + 1);
          }}
          className="store-heart absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-[#1C1917]"
        >
          <Heart key={popKey} className={`h-4 w-4 ${popKey > 0 ? 'store-heart-pop' : ''}`} fill={favorite ? 'currentColor' : 'none'} />
        </button>
      </div>
      <Link to={productPath(product.id)} className="mt-3 block min-w-0">
        <p className="text-[10px] uppercase tracking-[0.16em] text-[#8A8175]">{product.category}</p>
        <h3 className="mt-1 text-[13px] font-medium leading-snug text-[#1C1917] line-clamp-2">{displayTitle(product.title)}</h3>
        {product.dimensions && <p className="mt-1 text-[11px] text-[#8A8175] line-clamp-1">{product.dimensions}</p>}
        <p className="mt-2 text-sm font-semibold">{formatPrice(product.sellingPriceTTC, currency)}</p>
        <p className="mt-2 text-[12px] underline underline-offset-2">Découvrir la pièce</p>
      </Link>
      <AddToCartButton
        productId={product.id}
        className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#E9DFD0] px-3 py-2 text-[12px] font-medium text-[#1C1917] hover:bg-[#E1D4C2]"
      />
    </article>
  );
};

export const AddToCartButton: React.FC<{ productId: string; quantity?: number; className?: string }> = ({
  productId,
  quantity = 1,
  className = '',
}) => {
  const { addToCart } = useStore();
  const [status, setStatus] = useState<'idle' | 'pending' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const lock = useRef(false);
  const pendingTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (pendingTimer.current) window.clearTimeout(pendingTimer.current);
  }, []);

  useEffect(() => {
    if (status !== 'done') return;
    const timer = window.setTimeout(() => {
      lock.current = false;
      setStatus('idle');
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [status]);

  const submit = () => {
    if (lock.current) return;
    lock.current = true;
    setStatus('pending');
    setMessage(null);
    pendingTimer.current = window.setTimeout(() => {
      const result = addToCart(productId, quantity);
      if (result.ok === false) {
        lock.current = false;
        setMessage(result.message);
        setStatus('error');
        return;
      }
      setStatus('done');
    }, 160);
  };

  return (
    <div className="min-w-0">
      <button
        type="button"
        onClick={submit}
        disabled={status === 'pending' || status === 'done'}
        aria-busy={status === 'pending'}
        className={className}
      >
        {status === 'pending' && <span className="store-spin inline-block h-3.5 w-3.5 rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />}
        {status === 'done' && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
        {status === 'idle' && <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />}
        {status === 'pending' ? 'Ajout…' : status === 'done' ? 'Ajouté au panier' : status === 'error' ? 'Réessayer' : 'Ajouter au panier'}
      </button>
      {status === 'error' && message && <p className="mt-1 text-[11px] text-[#9F1239]">{message}</p>}
    </div>
  );
};

export const ProductGrid: React.FC<{ products: StoreProduct[] }> = ({ products }) => (
  <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-4 md:grid-cols-3 xl:grid-cols-6">
    {products.map(product => (
      <ProductCard key={product.id} product={product} />
    ))}
  </div>
);

const SearchField: React.FC<{ placeholder: string; id: string; className?: string }> = ({ placeholder, id, className = '' }) => {
  const navigate = useNavigate();
  const [term, setTerm] = useState('');

  return (
    <form
      className={className}
      onSubmit={event => {
        event.preventDefault();
        const value = term.trim();
        if (!value) return;
        navigate(`/boutique/recherche?q=${encodeURIComponent(value)}`);
      }}
    >
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8175]" />
        <input
          id={id}
          value={term}
          onChange={event => setTerm(event.target.value)}
          placeholder={placeholder}
          aria-label="Rechercher un produit"
          className="w-full rounded-lg border border-[#E4DDD2] bg-white py-2.5 pl-10 pr-3 text-sm outline-none placeholder:text-[#A39B92]"
        />
      </div>
    </form>
  );
};

const navIsCurrent = (href: string, isActive: boolean, hash: string) => {
  if (href === '/boutique') return isActive && hash !== '#selection';
  if (href.includes('#')) return hash === `#${href.split('#')[1]}`;
  return isActive;
};

export const StoreHeader: React.FC = () => {
  const { home, cartCount, favorites } = useStore();
  const { hash } = useLocation();
  const [open, setOpen] = useState(false);
  const [cartBump, setCartBump] = useState(0);
  const previousCount = useRef(cartCount);
  const settings = home?.settings;
  const menus = home?.menus ?? [];
  const links = menus.filter(item => item.style !== 'cta');
  const calls = menus.filter(item => item.style === 'cta');
  const quotes = calls.length > 0 ? calls : [{ id: 0, label: 'Demander un devis', href: '/boutique/professionnels', style: 'cta' as const }];

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    if (cartCount > previousCount.current) setCartBump(value => value + 1);
    previousCount.current = cartCount;
  }, [cartCount]);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8E2D8] bg-[#F6F3EE]/95 backdrop-blur">
      <div className="flex h-[72px] w-full items-center gap-3 px-4 sm:px-6">
        <button type="button" className="lg:hidden" aria-label="Ouvrir le menu" onClick={() => setOpen(true)}>
          <Menu className="h-5 w-5" />
        </button>
        <Link to="/boutique" className="mx-auto shrink-0 lg:mx-0" aria-label="Divanya Luxury" onClick={() => setOpen(false)}>
          <DivanyaLogo variant="sidebar" src={settings?.logoUrl} />
        </Link>
        <SearchField
          id="store-search-desktop"
          placeholder={settings?.searchPlaceholder ?? 'Rechercher un meuble, une collection…'}
          className="mx-auto hidden w-full max-w-xl flex-1 lg:block"
        />
        <div className="ml-auto flex items-center gap-1 sm:gap-3 lg:ml-0">
          <Link to="/boutique/compte" className="hidden items-center gap-1.5 text-[12px] text-[#3A342C] sm:flex">
            <UserRound className="h-4 w-4" />
            <span className="hidden md:inline">Mon compte</span>
          </Link>
          <Link to="/boutique/favoris" className="relative hidden items-center gap-1.5 text-[12px] text-[#3A342C] md:flex">
            <Heart className="h-4 w-4" />
            Favoris
            {favorites.length > 0 && <span className="text-[10px]">({favorites.length})</span>}
          </Link>
          <Link to="/boutique/panier" className="relative flex items-center gap-1.5 text-[12px] text-[#3A342C]" aria-label={`Panier, ${cartCount} article${cartCount > 1 ? 's' : ''}`}>
            <ShoppingBag className={`h-4 w-4 ${cartBump > 0 ? 'store-cart-bump' : ''}`} key={cartBump} />
            <span className={`hidden lg:inline ${cartBump > 0 ? 'store-cart-bump' : ''}`}>Panier ({cartCount})</span>
            {cartCount > 0 && (
              <span className="absolute -right-2 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-[#161616] px-1 text-[9px] text-white lg:hidden">
                {cartCount}
              </span>
            )}
          </Link>
        </div>
      </div>
      <div className="px-4 pb-3 lg:hidden">
        <SearchField id="store-search-mobile" placeholder={settings?.searchPlaceholder ?? 'Rechercher un meuble, une collection…'} />
      </div>
      <nav className="hidden w-full items-center gap-1 border-t border-[#E8E2D8] px-4 py-2 lg:flex sm:px-6">
        <div className="flex flex-1 flex-wrap items-center gap-1">
          {links.map(item => (
            <NavLink
              key={item.id}
              to={item.href}
              end={item.href === '/boutique' || item.href.startsWith('/boutique#')}
              className={({ isActive }) =>
                `rounded-md px-3 py-1.5 text-[13px] ${navIsCurrent(item.href, isActive, hash) ? 'bg-[#EFE6D8] text-[#1C1917]' : 'text-[#3F3832] hover:bg-[#EFE6D8]/70'}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>
        {quotes.map(item => (
          <Link
            key={item.id}
            to={item.href}
            className="inline-flex items-center gap-2 rounded-md bg-[#161616] px-4 py-2 text-[13px] text-white"
          >
            {item.label}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ))}
      </nav>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-black/40" aria-label="Fermer le menu" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[min(100%,320px)] flex-col bg-[#F6F3EE] p-5">
            <div className="mb-6 flex items-center justify-between">
              <DivanyaLogo variant="sidebar" src={settings?.logoUrl} />
              <button type="button" aria-label="Fermer" onClick={() => setOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex flex-col gap-1">
              {links.map(item => (
                <NavLink
                  key={item.id}
                  to={item.href}
                  end={item.href === '/boutique' || item.href.startsWith('/boutique#')}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `rounded-md px-3 py-3 text-sm ${navIsCurrent(item.href, isActive, hash) ? 'bg-[#EFE6D8]' : ''}`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <Link to="/boutique/compte" onClick={() => setOpen(false)} className="rounded-md px-3 py-3 text-sm">
                Mon compte
              </Link>
              <Link to="/boutique/favoris" onClick={() => setOpen(false)} className="rounded-md px-3 py-3 text-sm">
                Favoris
              </Link>
            </div>
            <div className="mt-auto space-y-2 pt-6">
              {quotes.map(item => (
                <Link
                  key={item.id}
                  to={item.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-md bg-[#161616] px-4 py-3 text-sm text-white"
                >
                  {item.label}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export const StoreFooter: React.FC = () => {
  const { home } = useStore();
  if (!home) return null;
  const links = home.menus.filter(item => item.style !== 'cta');

  return (
    <footer className="mt-16 border-t border-[#E6DFD4]">
      <div className="grid w-full gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
        <div>
          <DivanyaLogo size="sm" src={home.settings.logoUrl} />
          <p className="mt-4 max-w-xs text-xs leading-relaxed text-[#6F675F]">{home.settings.footerText}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#8A8175]">Navigation</p>
          <div className="mt-3 flex flex-col gap-2 text-sm">
            {links.map(item => (
              <Link key={item.id} to={item.href} className="hover:underline">
                {item.label}
              </Link>
            ))}
          </div>
        </div>
        <div className="text-sm">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#8A8175]">Showroom</p>
          <p className="mt-3">{home.settings.contactAddress}</p>
          <p>{home.settings.contactCity}</p>
          <p className="mt-2">{home.settings.contactPhone}</p>
          <a className="mt-1 inline-block underline" href={`mailto:${home.settings.contactEmail}`}>
            {home.settings.contactEmail}
          </a>
        </div>
      </div>
    </footer>
  );
};
