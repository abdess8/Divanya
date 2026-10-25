import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, Minus, Plus } from 'lucide-react';
import { storeApi } from '../api';
import { useStore } from '../StoreContext';
import { AddToCartButton, ProductGrid } from '../components/StoreChrome';
import { displayTitle, formatPrice, productPath } from '../format';
import { StoreCollection, StoreProduct } from '../types';

export const CatalogPage: React.FC = () => {
  const { products, home } = useStore();
  const [params, setParams] = useSearchParams();
  const category = params.get('categorie') ?? '';
  const categories = home?.categories ?? [];
  const visible = category ? products.filter(product => product.category === category) : products;

  return (
    <PageFrame kicker="Catalogue" title="Tous les produits">
      <div className="mb-6 flex flex-wrap gap-2">
        <FilterChip active={!category} onClick={() => setParams({})} label="Tout" />
        {categories.map(item => (
          <FilterChip key={item} active={category === item} label={item} onClick={() => setParams({ categorie: item })} />
        ))}
      </div>
      {visible.length === 0 ? <Empty>Aucun produit dans cette catégorie.</Empty> : <ProductGrid products={visible} />}
    </PageFrame>
  );
};

export const CollectionPage: React.FC = () => {
  const { slug = '' } = useParams();
  const [collection, setCollection] = useState<StoreCollection | null>(null);
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    storeApi
      .collection(slug)
      .then(payload => {
        if (cancelled) return;
        setCollection(payload.collection);
        setProducts(payload.products);
        setError(null);
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : 'Collection introuvable.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) return <p className="px-6 py-20 text-center text-sm text-[#8A8175]">Chargement…</p>;
  if (error || !collection) return <p className="px-6 py-20 text-center text-sm">{error ?? 'Collection introuvable.'}</p>;

  return (
    <div>
      <section className="relative min-h-[280px] overflow-hidden bg-[#D9D0C4]">
        <img src={collection.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/55 to-black/10" />
        <div className="relative mx-auto flex min-h-[280px] max-w-[1240px] flex-col justify-end px-4 py-10 text-white sm:px-6">
          <p className="text-[11px] uppercase tracking-[0.22em] text-white/75">Collection</p>
          <h1 className="materia-display mt-2 text-balance text-4xl leading-tight text-white sm:text-5xl">{collection.name}</h1>
          <p className="mt-2 max-w-lg text-sm text-white/85">{collection.description}</p>
        </div>
      </section>
      <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
        {products.length === 0 ? (
          <Empty>Aucun produit du catalogue n’est encore associé à cette collection.</Empty>
        ) : (
          <ProductGrid products={products} />
        )}
      </div>
    </div>
  );
};

export const SearchPage: React.FC = () => {
  const { products } = useStore();
  const [params] = useSearchParams();
  const term = (params.get('q') ?? '').trim().toLocaleLowerCase('fr');
  const results = useMemo(() => {
    if (!term) return [];
    return products.filter(product =>
      [product.title, product.reference, product.category, product.material, product.color, product.description]
        .filter(Boolean)
        .some(value => String(value).toLocaleLowerCase('fr').includes(term)),
    );
  }, [products, term]);

  return (
    <PageFrame kicker="Recherche" title={term ? `Résultats pour « ${term} »` : 'Recherche'}>
      {results.length === 0 ? <Empty>Aucun produit ne correspond à votre recherche.</Empty> : <ProductGrid products={results} />}
    </PageFrame>
  );
};

export const ProductPage: React.FC = () => {
  const { id = '' } = useParams();
  const { productById, home, toggleFavorite, isFavorite, products, loading } = useStore();
  const [remote, setRemote] = useState<StoreProduct | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [missing, setMissing] = useState(false);
  const product = productById(id) ?? remote;
  const currency = home?.settings.currencyLabel ?? 'DH';

  useEffect(() => {
    if (loading || productById(id)) return;
    let cancelled = false;
    storeApi
      .product(id)
      .then(item => {
        if (!cancelled) setRemote(item);
      })
      .catch(() => {
        if (!cancelled) setMissing(true);
      });
    return () => {
      cancelled = true;
    };
  }, [id, loading, productById]);

  if (!product && !missing) return <p className="px-6 py-20 text-center text-sm text-[#8A8175]">Chargement…</p>;
  if (!product) return <p className="px-6 py-20 text-center text-sm">Produit introuvable.</p>;

  const gallery = [product.image, ...(product.additionalImages ?? [])].filter(Boolean);
  const related = products.filter(item => item.category === product.category && item.id !== product.id).slice(0, 4);

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="grid gap-3">
          {gallery.map(image => (
            <img key={image} src={image} alt={displayTitle(product.title)} className="w-full rounded-2xl bg-[#E7E0D4] object-cover" />
          ))}
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#8A8175]">{product.category}</p>
          <h1 className="materia-display mt-2 text-5xl leading-none">{displayTitle(product.title)}</h1>
          <p className="mt-3 text-xs text-[#8A8175]">{product.reference}</p>
          <p className="mt-5 text-2xl font-semibold">{formatPrice(product.sellingPriceTTC, currency)}</p>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#4E483F]">{product.shortDescription || product.description}</p>
          <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
            {product.dimensions && <Detail label="Dimensions" value={product.dimensions} />}
            {product.material && <Detail label="Matière" value={product.material} />}
            {product.color && <Detail label="Couleur" value={product.color} />}
            {product.brand && <Detail label="Marque" value={product.brand} />}
            <Detail label="Disponibilité" value={product.stockStatus} />
          </dl>
          <div className="mt-6 flex items-center gap-3">
            <div className="inline-flex items-center rounded-md border border-[#E4DDD2] bg-white">
              <button type="button" className="px-3 py-2" aria-label="Diminuer" onClick={() => setQuantity(value => Math.max(1, value - 1))}>
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center text-sm">{quantity}</span>
              <button type="button" className="px-3 py-2" aria-label="Augmenter" onClick={() => setQuantity(value => Math.min(99, value + 1))}>
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <AddToCartButton productId={product.id} quantity={quantity} className="inline-flex items-center gap-2 rounded-md bg-[#161616] px-5 py-2.5 text-sm text-white" />
            <button type="button" onClick={() => toggleFavorite(product.id)} className="rounded-md border border-[#E4DDD2] bg-white px-4 py-2.5 text-sm">
              {isFavorite(product.id) ? 'Dans les favoris' : 'Favori'}
            </button>
          </div>
        </div>
      </div>
      {related.length > 0 && (
        <div className="mt-14">
          <h2 className="materia-display mb-5 text-4xl">Dans la même famille</h2>
          <ProductGrid products={related} />
        </div>
      )}
    </div>
  );
};

export const FavoritesPage: React.FC = () => {
  const { favorites, productById, loading } = useStore();
  const products = favorites.map(id => productById(id)).filter((item): item is StoreProduct => Boolean(item));

  if (loading) return <p className="px-6 py-20 text-center text-sm text-[#8A8175]">Chargement…</p>;

  return (
    <PageFrame kicker="Favoris" title="Vos pièces gardées">
      {products.length === 0 ? (
        <Empty>
          Aucun favori pour le moment. <Link className="underline" to="/boutique/produits">Parcourir le catalogue</Link>
        </Empty>
      ) : (
        <ProductGrid products={products} />
      )}
    </PageFrame>
  );
};

const PageFrame: React.FC<{ kicker: string; title: string; children: React.ReactNode }> = ({ kicker, title, children }) => (
  <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6">
    <p className="text-[11px] uppercase tracking-[0.18em] text-[#8A8175]">{kicker}</p>
    <h1 className="materia-display mt-2 text-5xl">{title}</h1>
    <div className="mt-8">{children}</div>
  </div>
);

const Empty: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="rounded-2xl border border-dashed border-[#E0D8CC] bg-white/60 px-5 py-10 text-sm text-[#6F675F]">{children}</p>
);

const FilterChip: React.FC<{ label: string; active: boolean; onClick: () => void }> = ({ label, active, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`rounded-full px-3 py-1.5 text-xs ${active ? 'bg-[#161616] text-white' : 'bg-white text-[#3F3832]'}`}
  >
    {label}
  </button>
);

const Detail: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="rounded-xl bg-white px-3 py-3">
    <dt className="text-[10px] uppercase tracking-[0.14em] text-[#8A8175]">{label}</dt>
    <dd className="mt-1">{value}</dd>
  </div>
);

export const ContinueLink: React.FC = () => (
  <Link to="/boutique/produits" className="inline-flex items-center gap-2 text-sm">
    Continuer les achats
    <ArrowRight className="h-4 w-4" />
  </Link>
);
