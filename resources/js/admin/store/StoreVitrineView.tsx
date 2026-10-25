import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { usePermissions } from '../../hooks/usePermissions';
import { StoreBanner, StoreSlide, StoreTrustItem } from '../../store/types';
import { storeAdminApi } from './api';
import { Panel, SaveButton, StoreAdminBar, fieldClass, useAdminStore } from './ui';

const emptySlide = (sortOrder: number): StoreSlide => ({
  id: -sortOrder,
  eyebrow: 'COLLECTION',
  title: 'Nouveau visuel',
  subtitle: 'Texte du visuel pour grand écran.',
  mobileSubtitle: 'Texte court pour mobile.',
  image: '/store/hero.jpg',
  primaryLabel: 'Découvrir',
  primaryHref: '/boutique',
  secondaryLabel: '',
  secondaryHref: '',
  sortOrder,
  isActive: true,
});

export const StoreVitrineView: React.FC = () => {
  const { data, loading, error } = useAdminStore();
  const { showToast } = useApp();
  const { hasPermission } = usePermissions();
  const canEdit = hasPermission('store.update');
  const [slides, setSlides] = useState<StoreSlide[]>([]);
  const [trust, setTrust] = useState<StoreTrustItem[]>([]);
  const [banners, setBanners] = useState<StoreBanner[]>([]);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    setSlides(data.slides);
    setTrust(data.trust);
    setBanners(data.banners);
  }, [data]);

  const save = async (section: string, action: () => Promise<unknown>) => {
    setSaving(section);
    try {
      await action();
      showToast('Vitrine mise à jour.');
    } catch (reason) {
      showToast(reason instanceof Error ? reason.message : 'Enregistrement impossible.', 'error');
    } finally {
      setSaving(null);
    }
  };

  if (loading) return <p className="p-8 text-sm text-[#8A8175]">Chargement…</p>;
  if (error || !data) return <p className="p-8 text-sm">{error ?? 'Boutique indisponible.'}</p>;

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-6 sm:p-8">
      <StoreAdminBar description="Visuels d’accueil, garanties et bannières de la boutique." />

      <form
        onSubmit={event => {
          event.preventDefault();
          void save('slides', () => storeAdminApi.saveSlides(slides));
        }}
      >
        <Panel
          title="Diaporama"
          action={
            <button type="button" disabled={!canEdit} className="text-xs underline" onClick={() => setSlides(current => [...current, emptySlide(current.length)])}>
              Ajouter un visuel
            </button>
          }
        >
          <div className="space-y-4">
            {slides.map((slide, index) => (
              <div key={`${slide.id}-${index}`} className="grid gap-3 rounded-xl bg-[#F7F4EE] p-4 md:grid-cols-2">
                <label className="text-xs">Surtitre<input className={fieldClass} value={slide.eyebrow} disabled={!canEdit} onChange={event => update(setSlides, index, { eyebrow: event.target.value })} /></label>
                <label className="text-xs">Titre<input className={fieldClass} value={slide.title} disabled={!canEdit} onChange={event => update(setSlides, index, { title: event.target.value })} /></label>
                <label className="text-xs md:col-span-2">Texte<input className={fieldClass} value={slide.subtitle} disabled={!canEdit} onChange={event => update(setSlides, index, { subtitle: event.target.value })} /></label>
                <label className="text-xs md:col-span-2">Texte mobile<input className={fieldClass} value={slide.mobileSubtitle ?? ''} disabled={!canEdit} onChange={event => update(setSlides, index, { mobileSubtitle: event.target.value })} /></label>
                <label className="text-xs md:col-span-2">Image<input className={fieldClass} value={slide.image} disabled={!canEdit} onChange={event => update(setSlides, index, { image: event.target.value })} /></label>
                <label className="text-xs">Bouton principal<input className={fieldClass} value={slide.primaryLabel} disabled={!canEdit} onChange={event => update(setSlides, index, { primaryLabel: event.target.value })} /></label>
                <label className="text-xs">Lien principal<input className={fieldClass} value={slide.primaryHref} disabled={!canEdit} onChange={event => update(setSlides, index, { primaryHref: event.target.value })} /></label>
                <label className="text-xs">Bouton secondaire<input className={fieldClass} value={slide.secondaryLabel ?? ''} disabled={!canEdit} onChange={event => update(setSlides, index, { secondaryLabel: event.target.value })} /></label>
                <label className="text-xs">Lien secondaire<input className={fieldClass} value={slide.secondaryHref ?? ''} disabled={!canEdit} onChange={event => update(setSlides, index, { secondaryHref: event.target.value })} /></label>
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={slide.isActive} disabled={!canEdit} onChange={event => update(setSlides, index, { isActive: event.target.checked })} />
                  Visible
                </label>
                <button type="button" className="justify-self-end text-xs text-[#9F1239]" disabled={!canEdit} onClick={() => setSlides(current => current.filter((_, itemIndex) => itemIndex !== index))}>
                  Retirer
                </button>
              </div>
            ))}
          </div>
          <div className="mt-4"><SaveButton saving={saving === 'slides'} disabled={!canEdit} /></div>
        </Panel>
      </form>

      <form
        onSubmit={event => {
          event.preventDefault();
          void save('trust', () => storeAdminApi.saveTrust(trust));
        }}
      >
        <Panel title="Garanties">
          <div className="space-y-3">
            {trust.map((item, index) => (
              <div key={`${item.id}-${index}`} className="grid gap-3 md:grid-cols-4">
                <select className={fieldClass} value={item.icon} disabled={!canEdit} onChange={event => update(setTrust, index, { icon: event.target.value })}>
                  <option value="truck">Livraison</option>
                  <option value="shield">Paiement</option>
                  <option value="headset">Conseil</option>
                  <option value="gem">Premium</option>
                </select>
                <input className={fieldClass} value={item.title} disabled={!canEdit} onChange={event => update(setTrust, index, { title: event.target.value })} />
                <input className={fieldClass} value={item.subtitle} disabled={!canEdit} onChange={event => update(setTrust, index, { subtitle: event.target.value })} />
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={item.isActive} disabled={!canEdit} onChange={event => update(setTrust, index, { isActive: event.target.checked })} />
                  Visible
                </label>
              </div>
            ))}
          </div>
          <div className="mt-4"><SaveButton saving={saving === 'trust'} disabled={!canEdit} /></div>
        </Panel>
      </form>

      <form
        onSubmit={event => {
          event.preventDefault();
          void save('banners', () => storeAdminApi.saveBanners(banners));
        }}
      >
        <Panel title="Bannières">
          <div className="space-y-4">
            {banners.map((banner, index) => (
              <div key={banner.slot} className="grid gap-3 rounded-xl bg-[#F7F4EE] p-4 md:grid-cols-2">
                <p className="text-xs font-semibold uppercase tracking-wide md:col-span-2">{banner.slot}</p>
                <label className="text-xs">Titre<input className={fieldClass} value={banner.title} disabled={!canEdit} onChange={event => update(setBanners, index, { title: event.target.value })} /></label>
                <label className="text-xs">Titre mobile<input className={fieldClass} value={banner.mobileTitle ?? ''} disabled={!canEdit} onChange={event => update(setBanners, index, { mobileTitle: event.target.value })} /></label>
                <label className="text-xs md:col-span-2">Texte<input className={fieldClass} value={banner.subtitle ?? banner.body ?? ''} disabled={!canEdit} onChange={event => update(setBanners, index, banner.slot === 'professionnels' ? { body: event.target.value } : { subtitle: event.target.value })} /></label>
                <label className="text-xs md:col-span-2">Image<input className={fieldClass} value={banner.image ?? ''} disabled={!canEdit} onChange={event => update(setBanners, index, { image: event.target.value })} /></label>
                <label className="text-xs">Bouton<input className={fieldClass} value={banner.ctaLabel ?? ''} disabled={!canEdit} onChange={event => update(setBanners, index, { ctaLabel: event.target.value })} /></label>
                <label className="text-xs">Lien<input className={fieldClass} value={banner.ctaHref ?? ''} disabled={!canEdit} onChange={event => update(setBanners, index, { ctaHref: event.target.value })} /></label>
                <label className="text-xs md:col-span-2">Points, un par ligne
                  <textarea className={fieldClass} rows={3} disabled={!canEdit} value={banner.points.join('\n')} onChange={event => update(setBanners, index, { points: event.target.value.split('\n').map(line => line.trim()).filter(Boolean) })} />
                </label>
              </div>
            ))}
          </div>
          <div className="mt-4"><SaveButton saving={saving === 'banners'} disabled={!canEdit} /></div>
        </Panel>
      </form>
    </div>
  );
};

function update<T>(setItems: React.Dispatch<React.SetStateAction<T[]>>, index: number, patch: Partial<T>) {
  setItems(current => current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)));
}
