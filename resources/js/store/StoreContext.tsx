import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { storeApi } from './api';
import { StoreHome, StoreProduct } from './types';

type Profile = {
  name: string;
  email: string;
  phone: string;
  city: string;
  address: string;
};

type CartLine = { productId: string; quantity: number };

type CartResult = { ok: true } | { ok: false; message: string };

type Toast = { message: string; href?: string; action?: string };

type StoreContextValue = {
  home: StoreHome | null;
  products: StoreProduct[];
  loading: boolean;
  error: string | null;
  cart: CartLine[];
  favorites: string[];
  profile: Profile;
  cartCount: number;
  toast: Toast | null;
  addToCart: (productId: string, quantity?: number) => CartResult;
  setQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toggleFavorite: (productId: string) => void;
  isFavorite: (productId: string) => boolean;
  saveProfile: (profile: Profile) => void;
  productById: (id: string) => StoreProduct | undefined;
};

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_KEY = 'materia.cart';
const FAV_KEY = 'materia.favorites';
const PROFILE_KEY = 'materia.profile';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const emptyProfile: Profile = { name: '', email: '', phone: '', city: '', address: '' };

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [home, setHome] = useState<StoreHome | null>(null);
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cart, setCart] = useState<CartLine[]>(() => readJson(CART_KEY, []));
  const [favorites, setFavorites] = useState<string[]>(() => readJson(FAV_KEY, []));
  const [profile, setProfile] = useState<Profile>(() => readJson(PROFILE_KEY, emptyProfile));
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([storeApi.home(), storeApi.products()])
      .then(([homePayload, productList]) => {
        if (cancelled) return;
        setHome(homePayload);
        setProducts(productList);
      })
      .catch((reason: unknown) => {
        if (cancelled) return;
        setError(reason instanceof Error ? reason.message : 'Impossible de charger la boutique.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => localStorage.setItem(CART_KEY, JSON.stringify(cart)), [cart]);
  useEffect(() => localStorage.setItem(FAV_KEY, JSON.stringify(favorites)), [favorites]);

  const notify = useCallback((next: Toast) => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast(next);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => () => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
  }, []);

  const addToCart = useCallback((productId: string, quantity = 1): CartResult => {
    const known = products.some(product => product.id === productId) || home?.featured.some(product => product.id === productId);
    if (!productId || quantity < 1 || !known) {
      return { ok: false, message: 'Cette pièce n’est plus disponible. Réessayez.' };
    }
    setCart(current => {
      const existing = current.find(line => line.productId === productId);
      if (existing) {
        return current.map(line =>
          line.productId === productId ? { ...line, quantity: Math.min(99, line.quantity + quantity) } : line,
        );
      }
      return [...current, { productId, quantity }];
    });
    notify({ message: 'Ajouté au panier', href: '/boutique/panier', action: 'Voir mon panier' });
    return { ok: true };
  }, [home, notify, products]);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setCart(current =>
      quantity <= 0
        ? current.filter(line => line.productId !== productId)
        : current.map(line => (line.productId === productId ? { ...line, quantity: Math.min(99, quantity) } : line)),
    );
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart(current => current.filter(line => line.productId !== productId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleFavorite = useCallback((productId: string) => {
    setFavorites(current =>
      current.includes(productId) ? current.filter(id => id !== productId) : [...current, productId],
    );
  }, []);

  const saveProfile = useCallback((next: Profile) => {
    setProfile(next);
    localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
  }, []);

  const productById = useCallback(
    (id: string) => products.find(product => product.id === id) ?? home?.featured.find(product => product.id === id),
    [products, home],
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      home,
      products,
      loading,
      error,
      cart,
      favorites,
      profile,
      cartCount: cart.reduce((sum, line) => sum + line.quantity, 0),
      toast,
      addToCart,
      setQuantity,
      removeFromCart,
      clearCart,
      toggleFavorite,
      isFavorite: (productId: string) => favorites.includes(productId),
      saveProfile,
      productById,
    }),
    [home, products, loading, error, cart, favorites, profile, toast, addToCart, setQuantity, removeFromCart, clearCart, toggleFavorite, saveProfile, productById],
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
      {toast && (
        <div role="status" className="fixed bottom-5 left-1/2 z-[80] flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-3 rounded-md bg-[#161616] px-4 py-2.5 text-xs text-white shadow-lg">
          <span>{toast.message}</span>
          {toast.href && toast.action && (
            <Link to={toast.href} className="shrink-0 underline underline-offset-2">
              {toast.action}
            </Link>
          )}
        </div>
      )}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error('useStore must be used inside the store');
  return value;
}
