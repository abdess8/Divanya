import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { usePermissions } from '../../hooks/usePermissions';
import { StoreCollection, StoreMenuItem, StoreSettings } from '../../store/types';
import { storeAdminApi } from './api';
import { Panel, SaveButton, StoreAdminBar, fieldClass, useAdminStore } from './ui';

const emptyCollection = (sortOrder: number): StoreCollection => ({
  id: -sortOrder,
  name: 'Nouvelle collection',
  slug: '',
  description: 'Décrivez la collection.',
  image: '/store/pierre-souple.jpg',
  productCategory: '',
  sortOrder,
  isActive: true,
  showOnHome: true,
});

export const StoreCollectionsView: React.FC = () => {
  const { data, loading, error } = useAdminStore();
  const { showToast } = useApp();
  const { hasPermission } = usePermissions();
  const canEdit = hasPermission('store.update');
  const [items, setItems] = useState<StoreCollection[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) setItems(data.collections);
  }, [data]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await storeAdminApi.saveCollections(items);
      showToast('Collections mises à jour.');
    } catch (reason) {
      showToast(reason instanceof Error ? reason.message : 'Enregistrement impossible.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="p-8 text-sm">Chargement…</p>;
  if (error || !data) return <p className="p-8 text-sm">{error}</p>;

  return (
    <form onSubmit={save} className="mx-auto max-w-5xl space-y-5 p-6 sm:p-8">
      <StoreAdminBar description="Les produits affichés viennent du catalogue. Chaque collection reprend une catégorie existante." />
      <Panel
        title="Collections"
        action={
          <button type="button" disabled={!canEdit} className="text-xs underline" onClick={() => setItems(current => [...current, emptyCollection(current.length)])}>
            Ajouter
          </button>
        }
      >
        <div className="space-y-4">
          {items.map((item, index) => (
            <div key={`${item.id}-${index}`} className="grid gap-3 rounded-xl bg-[#F7F4EE] p-4 md:grid-cols-2">
              <label className="text-xs">Nom<input className={fieldClass} value={item.name} disabled={!canEdit} onChange={event => patch(setItems, index, { name: event.target.value })} /></label>
              <label className="text-xs">Slug<input className={fieldClass} value={item.slug} disabled={!canEdit} onChange={event => patch(setItems, index, { slug: event.target.value })} /></label>
              <label className="text-xs md:col-span-2">Description<input className={fieldClass} value={item.description} disabled={!canEdit} onChange={event => patch(setItems, index, { description: event.target.value })} /></label>
              <label className="text-xs md:col-span-2">Image<input className={fieldClass} value={item.image} disabled={!canEdit} onChange={event => patch(setItems, index, { image: event.target.value })} /></label>
              <label className="text-xs md:col-span-2">Catégorie du catalogue
                <input className={fieldClass} list="store-categories" value={item.productCategory ?? ''} disabled={!canEdit} onChange={event => patch(setItems, index, { productCategory: event.target.value })} />
              </label>
              <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={item.showOnHome} disabled={!canEdit} onChange={event => patch(setItems, index, { showOnHome: event.target.checked })} />Page d’accueil</label>
              <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={item.isActive} disabled={!canEdit} onChange={event => patch(setItems, index, { isActive: event.target.checked })} />Visible</label>
              <button type="button" className="text-left text-xs text-[#9F1239]" disabled={!canEdit} onClick={() => setItems(current => current.filter((_, itemIndex) => itemIndex !== index))}>Retirer</button>
            </div>
          ))}
        </div>
        <datalist id="store-categories">
          {data.categories.map(category => <option key={category} value={category} />)}
        </datalist>
        <div className="mt-4"><SaveButton saving={saving} disabled={!canEdit} /></div>
      </Panel>
    </form>
  );
};

export const StoreSelectionView: React.FC = () => {
  const { data, loading, error } = useAdminStore();
  const { showToast } = useApp();
  const { hasPermission } = usePermissions();
  const canEdit = hasPermission('store.update');
  const [picked, setPicked] = useState<{ productId: string; badge: string }[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data) return;
    setPicked(data.featured.map(row => ({ productId: row.productId, badge: row.badge ?? '' })));
  }, [data]);

  const toggle = (productId: string) => {
    setPicked(current =>
      current.some(item => item.productId === productId)
        ? current.filter(item => item.productId !== productId)
        : [...current, { productId, badge: '' }],
    );
  };

  const move = (index: number, direction: -1 | 1) => {
    setPicked(current => {
      const next = [...current];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const save = async () => {
    setSaving(true);
    try {
      await storeAdminApi.saveFeatured(picked.map((item, index) => ({ productId: item.productId, badge: item.badge || null, sortOrder: index })));
      showToast('Sélection mise à jour.');
    } catch (reason) {
      showToast(reason instanceof Error ? reason.message : 'Enregistrement impossible.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="p-8 text-sm">Chargement…</p>;
  if (error || !data) return <p className="p-8 text-sm">{error}</p>;

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-6 sm:p-8">
      <StoreAdminBar description="Choisissez les produits du catalogue affichés dans « Nos meilleures sélections »." />
      <Panel title="Produits mis en avant" action={<SaveButton saving={saving} disabled={!canEdit} onClick={() => void save()} />}>
        <div className="divide-y divide-[#E8E5DE]">
          {data.catalog.map(product => {
            const selected = picked.find(item => item.productId === product.id);
            const index = picked.findIndex(item => item.productId === product.id);
            return (
              <div key={product.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center">
                <label className="flex min-w-0 flex-1 items-center gap-3 text-sm">
                  <input type="checkbox" checked={Boolean(selected)} disabled={!canEdit || !product.active} onChange={() => toggle(product.id)} />
                  <img src={product.image} alt="" className="h-12 w-12 rounded-md object-cover" />
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{product.title}</span>
                    <span className="text-xs text-[#8A8175]">{product.reference} · {product.category}{product.active ? '' : ' · inactif'}</span>
                  </span>
                </label>
                {selected && (
                  <div className="flex items-center gap-2">
                    <select className={fieldClass} value={selected.badge} disabled={!canEdit} onChange={event => setPicked(current => current.map(item => item.productId === product.id ? { ...item, badge: event.target.value } : item))}>
                      <option value="">Sans badge</option>
                      <option value="Nouveau">Nouveau</option>
                      <option value="Best-seller">Best-seller</option>
                    </select>
                    <button type="button" className="text-xs" disabled={!canEdit} onClick={() => move(index, -1)}>Haut</button>
                    <button type="button" className="text-xs" disabled={!canEdit} onClick={() => move(index, 1)}>Bas</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
};

export const StoreSettingsView: React.FC = () => {
  const { data, loading, error } = useAdminStore();
  const { showToast } = useApp();
  const { hasPermission } = usePermissions();
  const canEdit = hasPermission('store.update');
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [menus, setMenus] = useState<StoreMenuItem[]>([]);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    setSettings(data.settings);
    setMenus(data.menus);
  }, [data]);

  const run = async (section: string, action: () => Promise<unknown>, message: string) => {
    setSaving(section);
    try {
      await action();
      showToast(message);
    } catch (reason) {
      showToast(reason instanceof Error ? reason.message : 'Enregistrement impossible.', 'error');
    } finally {
      setSaving(null);
    }
  };

  if (loading || !settings) return <p className="p-8 text-sm">{error ?? 'Chargement…'}</p>;

  const set = (patch: Partial<StoreSettings>) => setSettings(current => (current ? { ...current, ...patch } : current));

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-6 sm:p-8">
      <StoreAdminBar description="Marque, textes, coordonnées, menu et espace professionnels." />
      <form onSubmit={event => { event.preventDefault(); void run('settings', () => storeAdminApi.saveSettings(settings), 'Réglages enregistrés.'); }}>
        <Panel title="Identité et textes">
          <div className="grid gap-3 md:grid-cols-2">
            <label className="text-xs">Marque<input className={fieldClass} value={settings.brandName} disabled={!canEdit} onChange={event => set({ brandName: event.target.value })} /></label>
            <label className="text-xs">Sous-titre<input className={fieldClass} value={settings.brandSubtitle} disabled={!canEdit} onChange={event => set({ brandSubtitle: event.target.value })} /></label>
            <label className="text-xs md:col-span-2">Recherche<input className={fieldClass} value={settings.searchPlaceholder} disabled={!canEdit} onChange={event => set({ searchPlaceholder: event.target.value })} /></label>
            <label className="text-xs">Devise<input className={fieldClass} value={settings.currencyLabel} disabled={!canEdit} onChange={event => set({ currencyLabel: event.target.value })} /></label>
            <label className="text-xs">Surtitre produits<input className={fieldClass} value={settings.sectionKicker} disabled={!canEdit} onChange={event => set({ sectionKicker: event.target.value })} /></label>
            <label className="text-xs">Titre sélection<input className={fieldClass} value={settings.sectionTitle} disabled={!canEdit} onChange={event => set({ sectionTitle: event.target.value })} /></label>
            <label className="text-xs">Titre collections<input className={fieldClass} value={settings.collectionsTitle} disabled={!canEdit} onChange={event => set({ collectionsTitle: event.target.value })} /></label>
            <label className="text-xs">E-mail<input className={fieldClass} value={settings.contactEmail} disabled={!canEdit} onChange={event => set({ contactEmail: event.target.value })} /></label>
            <label className="text-xs">Téléphone<input className={fieldClass} value={settings.contactPhone} disabled={!canEdit} onChange={event => set({ contactPhone: event.target.value })} /></label>
            <label className="text-xs">Adresse<input className={fieldClass} value={settings.contactAddress} disabled={!canEdit} onChange={event => set({ contactAddress: event.target.value })} /></label>
            <label className="text-xs">Ville<input className={fieldClass} value={settings.contactCity} disabled={!canEdit} onChange={event => set({ contactCity: event.target.value })} /></label>
            <label className="text-xs md:col-span-2">Pied de page<textarea className={fieldClass} rows={2} value={settings.footerText} disabled={!canEdit} onChange={event => set({ footerText: event.target.value })} /></label>
            <label className="text-xs md:col-span-2">Titre à propos<input className={fieldClass} value={settings.aboutTitle} disabled={!canEdit} onChange={event => set({ aboutTitle: event.target.value })} /></label>
            <label className="text-xs md:col-span-2">Texte à propos<textarea className={fieldClass} rows={4} value={settings.aboutBody} disabled={!canEdit} onChange={event => set({ aboutBody: event.target.value })} /></label>
            <label className="text-xs">Titre professionnels<input className={fieldClass} value={settings.proTitle} disabled={!canEdit} onChange={event => set({ proTitle: event.target.value })} /></label>
            <label className="text-xs md:col-span-2">Introduction<textarea className={fieldClass} rows={2} value={settings.proIntro} disabled={!canEdit} onChange={event => set({ proIntro: event.target.value })} /></label>
            <label className="text-xs md:col-span-2">Avantages, un par ligne
              <textarea className={fieldClass} rows={3} disabled={!canEdit} value={settings.proPoints.join('\n')} onChange={event => set({ proPoints: event.target.value.split('\n').map(line => line.trim()).filter(Boolean) })} />
            </label>
          </div>
          <div className="mt-4"><SaveButton saving={saving === 'settings'} disabled={!canEdit} /></div>
        </Panel>
      </form>

      <form onSubmit={event => { event.preventDefault(); void run('menus', () => storeAdminApi.saveMenus(menus), 'Menu enregistré.'); }}>
        <Panel
          title="Menu"
          action={<button type="button" className="text-xs underline" disabled={!canEdit} onClick={() => setMenus(current => [...current, { id: -current.length, label: 'Lien', href: '/boutique', style: 'link', sortOrder: current.length, isActive: true }])}>Ajouter</button>}
        >
          <div className="space-y-3">
            {menus.map((item, index) => (
              <div key={`${item.id}-${index}`} className="grid gap-2 md:grid-cols-[1fr_1fr_140px_auto]">
                <input className={fieldClass} value={item.label} disabled={!canEdit} onChange={event => patch(setMenus, index, { label: event.target.value })} />
                <input className={fieldClass} value={item.href} disabled={!canEdit} onChange={event => patch(setMenus, index, { href: event.target.value })} />
                <select className={fieldClass} value={item.style} disabled={!canEdit} onChange={event => patch(setMenus, index, { style: event.target.value as StoreMenuItem['style'] })}>
                  <option value="link">Lien</option>
                  <option value="cta">Bouton noir</option>
                </select>
                <button type="button" className="text-xs text-[#9F1239]" disabled={!canEdit} onClick={() => setMenus(current => current.filter((_, itemIndex) => itemIndex !== index))}>Retirer</button>
              </div>
            ))}
          </div>
          <div className="mt-4"><SaveButton saving={saving === 'menus'} disabled={!canEdit} /></div>
        </Panel>
      </form>
    </div>
  );
};

function patch<T>(setItems: React.Dispatch<React.SetStateAction<T[]>>, index: number, partial: Partial<T>) {
  setItems(current => current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...partial } : item)));
}
