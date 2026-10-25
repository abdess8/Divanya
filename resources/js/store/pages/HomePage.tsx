import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { showroomWhatsAppUrl } from '../format';
import { useStore } from '../StoreContext';
import { ProductGrid, TrustList } from '../components/StoreChrome';

export const HomePage: React.FC = () => {
  const { home, loading, error } = useStore();
  const [index, setIndex] = useState(0);
  const slides = home?.slides ?? [];
  const slide = slides[index] ?? slides[0];
  const pauseUntil = useRef(0);
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (index >= slides.length && slides.length > 0) setIndex(0);
  }, [index, slides.length]);

  useEffect(() => {
    if (slides.length < 2) return;
    const timer = window.setInterval(() => {
      if (Date.now() < pauseUntil.current) return;
      setIndex(current => (current + 1) % slides.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const go = (next: number | ((current: number) => number)) => {
    pauseUntil.current = Date.now() + 7000;
    setIndex(current => {
      const resolved = typeof next === 'function' ? next(current) : next;
      if (slides.length < 2) return 0;
      return (resolved + slides.length) % slides.length;
    });
  };

  if (loading) {
    return <p className="px-6 py-24 text-center text-sm text-[#8A8175]">Chargement de la boutique…</p>;
  }
  if (error || !home) {
    return <p className="px-6 py-24 text-center text-sm">{error ?? 'Boutique indisponible.'}</p>;
  }

  const inspirations = home.banners.find(banner => banner.slot === 'inspirations');
  const pro = home.banners.find(banner => banner.slot === 'professionnels');

  return (
    <div>
      {slide && (
        <section
          className="relative min-h-[520px] overflow-hidden bg-[#CABBAB] md:min-h-[560px]"
          aria-roledescription="carousel"
          aria-label="Sélection Divanya Luxury"
          onPointerDown={event => {
            if ((event.target as HTMLElement).closest('a, button')) return;
            drag.current = { x: event.clientX, y: event.clientY };
          }}
          onPointerUp={event => {
            if (!drag.current || slides.length < 2) {
              drag.current = null;
              return;
            }
            const dx = event.clientX - drag.current.x;
            const dy = event.clientY - drag.current.y;
            drag.current = null;
            if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy)) return;
            go(current => current + (dx < 0 ? 1 : -1));
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
        >
          {slides.map((item, itemIndex) => (
            <img
              key={item.id}
              src={item.image}
              alt=""
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${itemIndex === index ? 'opacity-100' : 'opacity-0'}`}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/30 to-black/5" />
          <div className="pointer-events-none relative z-10 flex min-h-[520px] w-full flex-col justify-center px-4 pb-28 pt-16 sm:px-6 md:min-h-[540px] md:pb-32">
            <div className="pointer-events-auto max-w-3xl">
              <p className="max-w-sm text-balance text-[11px] uppercase leading-relaxed tracking-[0.16em] text-white/80 sm:max-w-lg sm:tracking-[0.22em]">{slide.eyebrow}</p>
              <h1 className="materia-display mt-3 max-w-3xl text-balance text-[2.45rem] leading-[1.08] text-white sm:text-6xl sm:leading-[1.02] md:text-7xl md:leading-[0.98]">
                {slide.title}
              </h1>
              <p className="mt-4 hidden max-w-md text-sm leading-relaxed text-white/90 sm:block md:text-[15px]">{slide.subtitle}</p>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/90 sm:hidden">{slide.mobileSubtitle || slide.subtitle}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to={slide.primaryHref} className="inline-flex items-center gap-2 rounded-md bg-[#161616] px-4 py-2.5 text-[13px] text-white">
                  {slide.primaryLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                {slide.secondaryLabel && slide.secondaryHref && (
                  <Link to={slide.secondaryHref} className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2.5 text-[13px] text-[#161616]">
                    {slide.secondaryLabel}
                  </Link>
                )}
              </div>
            </div>
          </div>
          {home.trust.length > 0 && (
            <div className="pointer-events-none absolute bottom-6 left-6 right-48 z-20 hidden max-w-3xl md:block">
              <TrustList items={home.trust} tone="light" />
            </div>
          )}
          {slides.length > 1 && (
            <div className="absolute bottom-4 right-4 z-30 flex items-center gap-2 text-white md:bottom-6 md:right-6">
              <div className="flex items-center gap-2 text-[11px] tracking-[0.18em]">
                {slides.map((item, itemIndex) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={event => {
                      event.stopPropagation();
                      go(itemIndex);
                    }}
                    className={itemIndex === index ? 'text-white' : 'text-white/55'}
                    aria-label={`Visuel ${itemIndex + 1}`}
                    aria-current={itemIndex === index ? 'true' : undefined}
                  >
                    {String(itemIndex + 1).padStart(2, '0')}
                    {itemIndex === 0 ? ' —' : ''}
                  </button>
                ))}
              </div>
              <button
                type="button"
                aria-label="Visuel précédent"
                onClick={event => {
                  event.preventDefault();
                  event.stopPropagation();
                  go(current => current - 1);
                }}
                className="store-slider-arrow grid place-items-center rounded-full border border-white/50"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Visuel suivant"
                onClick={event => {
                  event.preventDefault();
                  event.stopPropagation();
                  go(current => current + 1);
                }}
                className="store-slider-arrow grid place-items-center rounded-full border border-white/50"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>
      )}

      {home.trust.length > 0 && (
        <div className="w-full px-4 py-5 sm:px-6 md:hidden">
          <TrustList items={home.trust} />
        </div>
      )}

      <section className="w-full px-4 py-6 sm:px-6 md:py-8">
        <h2 className="materia-display mb-4 max-w-xl text-balance text-4xl leading-tight">{home.settings.collectionsTitle}</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {home.collections.map(collection => (
            <Link key={collection.id} to={`/boutique/collections/${collection.slug}`} className="store-banner group relative block min-h-[230px] overflow-hidden bg-[#D9D0C4]">
              <img src={collection.image} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-black/10" />
              <div className="relative flex h-full min-h-[230px] flex-col justify-end p-5 text-white">
                <h3 className="materia-display text-3xl">{collection.name}</h3>
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-white/85">{collection.description}</p>
                <span className="mt-4 inline-flex w-fit items-center gap-2 rounded-md bg-white px-3 py-2 text-[12px] text-[#1C1917]">
                  Découvrir la collection
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section id="selection" className="w-full scroll-mt-24 px-4 py-4 sm:px-6 sm:py-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
          <div className="min-w-0 max-w-2xl">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#8A8175]">{home.settings.sectionKicker}</p>
            <h2 className="materia-display text-balance text-4xl leading-tight sm:text-5xl">{home.settings.sectionTitle}</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#6F675F]">
              Des formes, des textures et des détails choisis pour sublimer votre quotidien.
            </p>
          </div>
          <Link to="/boutique/produits" className="inline-flex items-center gap-1 text-[13px] text-[#3F3832]">
            Voir toute la sélection
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <ProductGrid products={home.featured} />
      </section>

      <section className="grid w-full gap-4 px-4 py-8 sm:px-6 lg:grid-cols-2">
        {inspirations && (
          <Link to={inspirations.ctaHref || '/boutique/inspirations'} className="store-banner relative block min-h-[280px] overflow-hidden bg-[#C8BBA8]">
            {inspirations.image && <img src={inspirations.image} alt="" className="absolute inset-0 h-full w-full object-cover" />}
            <div className="absolute inset-0 bg-gradient-to-r from-black/50 to-black/10" />
            <div className="relative flex min-h-[280px] flex-col justify-end p-6 text-white sm:p-8">
              <h2 className="materia-display text-balance text-4xl leading-tight sm:hidden">{inspirations.mobileTitle || inspirations.title}</h2>
              <h2 className="materia-display hidden text-balance text-5xl leading-tight sm:block">{inspirations.title}</h2>
              {inspirations.subtitle && <p className="mt-2 max-w-sm text-sm text-white/85">{inspirations.subtitle}</p>}
              {inspirations.ctaLabel && (
                <span className="mt-5 inline-flex w-fit items-center gap-2 rounded-md bg-white px-3 py-2 text-[12px] text-[#1C1917]">
                  {inspirations.ctaLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
          </Link>
        )}
        {pro && (
          <div className="store-banner grid overflow-hidden bg-[#171615] text-white sm:grid-cols-2">
            <div className="flex flex-col justify-center p-6 sm:p-8">
              <h2 className="materia-display text-balance text-4xl leading-tight">{pro.title}</h2>
              {pro.body && <p className="mt-3 text-sm leading-relaxed text-white/75">{pro.body}</p>}
              {pro.points.length > 0 && (
                <ul className="mt-4 space-y-2 text-sm">
                  {pro.points.map(point => (
                    <li key={point} className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5" />
                      {point}
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-6 flex flex-wrap gap-3">
                {pro.ctaLabel && pro.ctaHref && (
                  <Link to={pro.ctaHref} className="inline-flex w-fit items-center gap-2 rounded-md bg-white px-3 py-2 text-[12px] text-[#171615]">
                    {pro.ctaLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
                <a href={showroomWhatsAppUrl} target="_blank" rel="noreferrer" className="inline-flex w-fit items-center gap-2 rounded-md border border-white/40 px-3 py-2 text-[12px] text-white">
                  Échanger sur WhatsApp
                </a>
              </div>
            </div>
            {pro.image && <img src={pro.image} alt="" className="h-56 w-full object-cover sm:h-full" />}
          </div>
        )}
      </section>
    </div>
  );
};
