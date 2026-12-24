import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { usePermissions } from '../../hooks/usePermissions';
import { Product, ProductCategory, StockStatus } from '../../types';
import { formatMAD } from '../../lib/formatters';
import { api } from '../../services/api';
import { ProductDetailModal } from './ProductDetailModal';
import { ProductFormModal } from './ProductFormModal';
import { AppButton, EmptyState, PageHeader, StatusBadge, ConfirmDeleteModal } from '../ui';
import { useConfirmDelete } from '../../hooks/useConfirmDelete';
import { useStockFeed } from '../../hooks/useStockFeed';
import { SheetStockBadge } from './SheetStockBadge';
import { StockPriceDiffModal } from './StockPriceDiffModal';
import * as XLSX from 'xlsx';
import {
  Search,
  Grid,
  List,
  Plus,
  Upload,
  Download,
  Eye,
  Edit3,
  Package,
  Trash2,
  X,
  Tags,
  Boxes,
  FileSpreadsheet,
} from 'lucide-react';

const STOCK_OPTIONS: StockStatus[] = ['En stock', 'Sur commande', 'Rupture'];
const CATEGORY_OPTIONS: ProductCategory[] = [
  'Salon',
  'Salle à manger',
  'Chambre & Suite',
  'Luminaires & Déco',
  'Bureau & Prestige',
];

export const ProductsView: React.FC = () => {
  const {
    products,
    deleteProduct,
    setIsImportModalOpen,
    showToast,
    globalSearch,
    refreshAllData,
  } = useApp();

  const { hasAnyPermission, hasPermission } = usePermissions();
  const canCreate = hasPermission('products.create');
  const canImport = hasPermission('products.import');
  const canUpdate = hasPermission('products.update');
  const canDelete = hasPermission('products.delete');
  const canManage = hasAnyPermission([
    'products.create',
    'products.update',
    'products.delete',
    'products.import',
  ]);
  const canBulk = canUpdate || canDelete;

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tous');
  const [selectedStock, setSelectedStock] = useState('Tous');
  const [sortBy, setSortBy] = useState<'ref' | 'priceAsc' | 'priceDesc' | 'date'>('date');

  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [formProduct, setFormProduct] = useState<Product | null | undefined>(undefined);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkCategory, setBulkCategory] = useState('');
  const [bulkStock, setBulkStock] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);
  const deleteConfirm = useConfirmDelete<{ ids?: string[] }>();
  const sheetStock = useStockFeed();
  const [showPriceDiffs, setShowPriceDiffs] = useState(false);

  const effectiveSearch = (searchTerm || globalSearch || '').toLowerCase().trim();

  const categories = useMemo(() => {
    const fromData = Array.from(new Set(products.map(p => p.category).filter(Boolean))).sort();
    return ['Tous', ...fromData];
  }, [products]);

  const categoryChoices = useMemo(() => {
    const merged = new Set<string>([...CATEGORY_OPTIONS, ...products.map(p => p.category).filter(Boolean)]);
    return Array.from(merged).sort((a, b) => a.localeCompare(b, 'fr'));
  }, [products]);

  const filteredProducts = products.filter(p => {
    const matchCategory = selectedCategory === 'Tous' || p.category === selectedCategory;
    const matchStock = selectedStock === 'Tous' || p.stockStatus === selectedStock;
    const matchSearch =
      !effectiveSearch ||
      p.reference.toLowerCase().includes(effectiveSearch) ||
      p.title.toLowerCase().includes(effectiveSearch) ||
      (p.description || '').toLowerCase().includes(effectiveSearch) ||
      (p.material || '').toLowerCase().includes(effectiveSearch) ||
      (p.color || '').toLowerCase().includes(effectiveSearch) ||
      (p.dimensions || '').toLowerCase().includes(effectiveSearch);
    return matchCategory && matchStock && matchSearch;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'ref') return a.reference.localeCompare(b.reference);
    if (sortBy === 'priceAsc') return a.sellingPriceHT - b.sellingPriceHT;
    if (sortBy === 'priceDesc') return b.sellingPriceHT - a.sellingPriceHT;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const visibleIds = useMemo(() => sortedProducts.map(p => p.id), [sortedProducts]);
  const selectedCount = selectedIds.size;
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every(id => selectedIds.has(id));
  const someVisibleSelected = visibleIds.some(id => selectedIds.has(id));

  useEffect(() => {
    setSelectedIds(prev => {
      const next = new Set([...prev].filter(id => products.some(p => p.id === id)));
      return next.size === prev.size ? prev : next;
    });
  }, [products]);

  const toggleOne = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllVisible = () => {
    setSelectedIds(prev => {
      if (allVisibleSelected) {
        const next = new Set(prev);
        visibleIds.forEach(id => next.delete(id));
        return next;
      }
      const next = new Set(prev);
      visibleIds.forEach(id => next.add(id));
      return next;
    });
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
    setBulkCategory('');
    setBulkStock('');
  };

  const handleDelete = (id: string, ref: string) => {
    deleteConfirm.requestDelete(id, ref);
  };

  const confirmDeleteProduct = async () => {
    await deleteConfirm.runConfirm(async pending => {
      const bulkIds = pending.payload?.ids;
      if (bulkIds && bulkIds.length > 0) {
        setBulkBusy(true);
        let deleted = 0;
        let failed = 0;
        try {
          for (const id of bulkIds) {
            try {
              await api.deleteProduct(id);
              deleted++;
            } catch {
              failed++;
            }
          }
          await refreshAllData();
          clearSelection();
          if (failed > 0) {
            showToast(`${deleted} supprimé(s), ${failed} échec(s)`, deleted > 0 ? 'info' : 'error');
            if (deleted === 0) throw new Error('Aucun produit n’a pu être supprimé.');
          } else {
            showToast(`${deleted} produit(s) supprimé(s)`);
          }
        } catch (e: unknown) {
          const message = e instanceof Error ? e.message : 'Erreur suppression multiple';
          showToast(message, 'error');
          throw e;
        } finally {
          setBulkBusy(false);
        }
        return;
      }

      await deleteProduct(pending.id);
      setSelectedIds(prev => {
        const next = new Set(prev);
        next.delete(pending.id);
        return next;
      });
      if (detailProduct?.id === pending.id) {
        setDetailProduct(null);
      }
    });
  };

  const handleBulkDelete = () => {
    if (!canDelete || selectedCount === 0) return;
    const ids = [...selectedIds];
    deleteConfirm.requestDelete('bulk', `${ids.length} produit(s)`, { ids });
  };

  const handleBulkEdit = async () => {
    if (!canUpdate || selectedCount === 0) return;
    const patch: Partial<Product> = {};
    if (bulkCategory) patch.category = bulkCategory;
    if (bulkStock) patch.stockStatus = bulkStock as StockStatus;
    if (!patch.category && !patch.stockStatus) {
      showToast('Choisissez une catégorie et/ou un statut stock', 'error');
      return;
    }

    setBulkBusy(true);
    const ids = [...selectedIds];
    let updated = 0;
    let failed = 0;

    try {
      for (const id of ids) {
        try {
          await api.updateProduct(id, patch);
          updated++;
        } catch {
          failed++;
        }
      }
      await refreshAllData();
      clearSelection();
      if (failed > 0) {
        showToast(`${updated} modifié(s), ${failed} échec(s)`, updated > 0 ? 'info' : 'error');
      } else {
        showToast(`${updated} produit(s) mis à jour`);
      }
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Erreur modification multiple';
      showToast(message, 'error');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleExportCatalog = () => {
    const exportData = products.map(p => ({
      Reference: p.reference,
      Titre: p.title,
      Categorie: p.category,
      Description: p.description,
      Unite: p.unit,
      PrixHT_MAD: p.sellingPriceHT,
      TVA: p.vat,
      PrixTTC_MAD: p.sellingPriceTTC,
      Matiere: p.material,
      Couleur: p.color,
      Dimensions: p.dimensions,
      StatutStock: p.stockStatus,
      ImageURL: p.image,
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Catalogue DIVANYA');
    XLSX.writeFile(
      wb,
      `catalogue_divanya_${new Date().toISOString().substring(0, 10)}.xlsx`
    );
    showToast('Catalogue exporté avec succès');
  };

  const ProductThumb = ({ product, size = 'md' }: { product: Product; size?: 'sm' | 'md' }) => {
    const dim = size === 'sm' ? 'w-11 h-11' : 'w-full h-40';
    return (
      <div
        className={`${dim} rounded-[var(--radius-md)] overflow-hidden bg-[var(--color-bg-subtle)] border border-[var(--color-border)] shrink-0`}
      >
        {product.image ? (
          <img
            src={product.image}
            alt={product.title}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[var(--color-text-muted)]">
            <Package className={size === 'sm' ? 'w-4 h-4' : 'w-8 h-8'} />
          </div>
        )}
      </div>
    );
  };

  const SelectionCheckbox = ({
    checked,
    indeterminate = false,
    onChange,
    label,
  }: {
    checked: boolean;
    indeterminate?: boolean;
    onChange: () => void;
    label: string;
  }) => (
    <input
      type="checkbox"
      checked={checked}
      ref={el => {
        if (el) el.indeterminate = indeterminate && !checked;
      }}
      onChange={onChange}
      onClick={e => e.stopPropagation()}
      aria-label={label}
      className="h-3.5 w-3.5 rounded border-[var(--color-border)] accent-[var(--color-primary)] cursor-pointer"
    />
  );

  return (
    <div className="p-5 sm:p-8 max-w-7xl mx-auto space-y-5">
      <PageHeader
        title="Produits"
        description="Catalogue Mobilier & Tarifs"
        meta={`${products.length} modèle${products.length !== 1 ? 's' : ''}`}
        actions={
          canManage ? (
            <>
              {canImport && (
                <AppButton
                  variant="secondary"
                  leftIcon={<Upload className="w-3.5 h-3.5" />}
                  onClick={() => setIsImportModalOpen(true)}
                >
                  Importer
                </AppButton>
              )}
              {canUpdate && sheetStock.available && (
                <AppButton
                  variant="secondary"
                  leftIcon={<FileSpreadsheet className="w-3.5 h-3.5" />}
                  onClick={() => setShowPriceDiffs(true)}
                >
                  Écarts fichier stock
                </AppButton>
              )}
              <AppButton
                variant="secondary"
                leftIcon={<Download className="w-3.5 h-3.5" />}
                onClick={handleExportCatalog}
              >
                Exporter
              </AppButton>
              {canCreate && (
                <AppButton
                  id="new-product-btn"
                  leftIcon={<Plus className="w-3.5 h-3.5" />}
                  onClick={() => setFormProduct(null)}
                >
                  Nouveau produit
                </AppButton>
              )}
            </>
          ) : undefined
        }
      />

      <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] px-2.5 py-2 sm:px-3 space-y-2">
        <div className="flex items-center gap-1.5 w-full min-w-0">
          <div className="relative flex-1 min-w-0 max-w-[200px]">
            <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Réf., titre…"
              aria-label="Rechercher un produit"
              className="app-input pl-9! pr-2 h-8 text-[11px] w-full"
            />
          </div>

          <select
            value={selectedStock}
            onChange={e => setSelectedStock(e.target.value)}
            className="app-input h-8 text-[11px] w-[110px] max-w-[22%] shrink min-w-0"
            aria-label="Filtrer par stock"
          >
            <option value="Tous">Stocks</option>
            <option value="En stock">En stock</option>
            <option value="Sur commande">Sur commande</option>
            <option value="Rupture">Rupture</option>
          </select>

          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value as typeof sortBy)}
            className="app-input h-8 text-[11px] w-[120px] max-w-[24%] shrink min-w-0"
            aria-label="Trier"
          >
            <option value="date">Récents</option>
            <option value="ref">Référence</option>
            <option value="priceAsc">Prix ↑</option>
            <option value="priceDesc">Prix ↓</option>
          </select>

          <div className="ml-auto flex items-center p-0.5 bg-[var(--color-bg-subtle)] rounded-[var(--radius-md)] border border-[var(--color-border)] shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1 rounded-[var(--radius-sm)] cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[var(--color-bg-elevated)] text-[var(--color-text)] shadow-[var(--shadow-xs)]'
                  : 'text-[var(--color-text-muted)]'
              }`}
              title="Vue grille"
              aria-pressed={viewMode === 'grid'}
            >
              <Grid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`p-1 rounded-[var(--radius-sm)] cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[var(--color-bg-elevated)] text-[var(--color-text)] shadow-[var(--shadow-xs)]'
                  : 'text-[var(--color-text-muted)]'
              }`}
              title="Vue liste"
              aria-pressed={viewMode === 'list'}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 pt-1.5 border-t border-[var(--color-border)]">
          {categories.map(cat => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`py-0.5 px-2 text-[10px] font-medium rounded-[var(--radius-sm)] whitespace-nowrap transition-colors cursor-pointer border ${
                selectedCategory === cat
                  ? 'bg-[var(--color-primary-muted)] text-[var(--color-primary)] border-[var(--color-primary-border)]'
                  : 'bg-transparent text-[var(--color-text-muted)] border-transparent hover:bg-[var(--color-bg-subtle)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {canBulk && selectedCount > 0 && (
        <div className="sticky top-2 z-20 bg-[var(--color-bg-elevated)] border border-[var(--color-primary-border)] rounded-[var(--radius-lg)] px-3.5 py-3 shadow-[var(--shadow-sm)] flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-semibold text-[var(--color-text)]">
              {selectedCount} sélectionné{selectedCount > 1 ? 's' : ''}
            </span>
            <button
              type="button"
              onClick={clearSelection}
              className="text-[11px] text-[var(--color-text-muted)] hover:text-[var(--color-text)] inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3 h-3" />
              Tout désélectionner
            </button>
          </div>

          <div className="flex-1 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 min-w-0">
            {canUpdate && (
              <>
                <div className="relative min-w-[160px] flex-1">
                  <Tags className="w-3.5 h-3.5 text-[var(--color-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={bulkCategory}
                    onChange={e => setBulkCategory(e.target.value)}
                    className="app-input h-9 text-[11px] pl-8! w-full"
                    aria-label="Nouvelle catégorie"
                    disabled={bulkBusy}
                  >
                    <option value="">Catégorie…</option>
                    {categoryChoices.map(cat => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="relative min-w-[160px] flex-1">
                  <Boxes className="w-3.5 h-3.5 text-[var(--color-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={bulkStock}
                    onChange={e => setBulkStock(e.target.value)}
                    className="app-input h-9 text-[11px] pl-8! w-full"
                    aria-label="Nouveau statut stock"
                    disabled={bulkBusy}
                  >
                    <option value="">Statut stock…</option>
                    {STOCK_OPTIONS.map(status => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
                <AppButton
                  size="sm"
                  variant="secondary"
                  disabled={bulkBusy || (!bulkCategory && !bulkStock)}
                  onClick={() => void handleBulkEdit()}
                >
                  {bulkBusy ? 'Application…' : 'Appliquer'}
                </AppButton>
              </>
            )}
            {canDelete && (
              <AppButton
                size="sm"
                variant="secondary"
                leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                disabled={bulkBusy}
                onClick={() => void handleBulkDelete()}
              >
                Supprimer
              </AppButton>
            )}
          </div>
        </div>
      )}

      {sortedProducts.length === 0 ? (
        <EmptyState
          icon={<Package className="w-5 h-5" />}
          title="Aucun produit"
          description={
            products.length === 0
              ? 'Importez le catalogue ou ajoutez votre premier modèle.'
              : 'Aucun résultat pour ces filtres.'
          }
          action={
            canCreate && products.length === 0 ? (
              <AppButton leftIcon={<Plus className="w-3.5 h-3.5" />} onClick={() => setFormProduct(null)}>
                Nouveau produit
              </AppButton>
            ) : undefined
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {sortedProducts.map(prod => {
            const selected = selectedIds.has(prod.id);
            return (
              <div
                key={prod.id}
                className={`bg-[var(--color-bg-elevated)] border rounded-[var(--radius-lg)] overflow-hidden flex flex-col group transition-colors ${
                  selected
                    ? 'border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]/30'
                    : 'border-[var(--color-border)] hover:border-[var(--color-border-strong)]'
                }`}
              >
                <div className="relative">
                  {canBulk && (
                    <div className="absolute top-2 left-2 z-10 bg-[var(--color-bg-elevated)]/95 rounded-[var(--radius-sm)] p-1 border border-[var(--color-border)]">
                      <SelectionCheckbox
                        checked={selected}
                        onChange={() => toggleOne(prod.id)}
                        label={`Sélectionner ${prod.reference}`}
                      />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setDetailProduct(prod)}
                    className="relative cursor-pointer text-left w-full"
                  >
                    <ProductThumb product={prod} />
                    <span
                      className={`absolute top-2 text-[10px] font-mono font-semibold bg-[var(--color-bg-elevated)]/95 text-[var(--color-primary)] px-1.5 py-0.5 rounded-[var(--radius-sm)] ${
                        canBulk ? 'left-10' : 'left-2'
                      }`}
                    >
                      {prod.reference}
                    </span>
                    <span className="absolute top-2 right-2">
                      {sheetStock.available ? (
                        <SheetStockBadge entry={sheetStock.lookup(prod.reference)} loaded={sheetStock.loaded} />
                      ) : (
                        <StatusBadge status={prod.stockStatus} />
                      )}
                    </span>
                  </button>
                </div>

                <div className="p-3.5 flex-1 flex flex-col">
                  <span className="text-[10px] font-medium text-[var(--color-text-muted)]">
                    {prod.category}
                  </span>
                  <h3
                    className="text-xs font-semibold text-[var(--color-text)] truncate mt-0.5 cursor-pointer hover:text-[var(--color-primary)]"
                    onClick={() => setDetailProduct(prod)}
                  >
                    {prod.title}
                  </h3>
                  {(prod.material || prod.dimensions) && (
                    <p className="text-[10px] text-[var(--color-text-muted)] mt-1.5 font-mono truncate">
                      {[prod.material, prod.dimensions].filter(Boolean).join(' · ')}
                    </p>
                  )}

                  <div className="mt-auto pt-3 flex items-end justify-between gap-2">
                    <div>
                      <div className="text-[10px] text-[var(--color-text-muted)]">
                        HT {formatMAD(prod.sellingPriceHT)}
                      </div>
                      <div className="text-sm font-semibold tabular-nums text-[var(--color-text)]">
                        {formatMAD(prod.sellingPriceTTC)}
                        <span className="text-[10px] font-normal text-[var(--color-text-muted)] ml-1">
                          TTC
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-0.5">
                      <button
                        type="button"
                        onClick={() => setDetailProduct(prod)}
                        className="p-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-bg-subtle)] rounded-[var(--radius-sm)] cursor-pointer"
                        aria-label="Voir"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      {canUpdate && (
                        <button
                          type="button"
                          onClick={() => setFormProduct(prod)}
                          className="p-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-bg-subtle)] rounded-[var(--radius-sm)] cursor-pointer"
                          aria-label="Modifier"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="app-table min-w-[620px] lg:min-w-[860px]">
              <thead>
                <tr>
                  {canBulk && (
                    <th className="w-10 text-center">
                      <SelectionCheckbox
                        checked={allVisibleSelected}
                        indeterminate={someVisibleSelected && !allVisibleSelected}
                        onChange={toggleAllVisible}
                        label="Tout sélectionner"
                      />
                    </th>
                  )}
                  <th className="w-14" />
                  <th>Référence & titre</th>
                  <th>Catégorie</th>
                  <th className="hidden lg:table-cell">Dimensions</th>
                  <th className="text-right hidden lg:table-cell">Prix HT</th>
                  <th className="text-right">Prix TTC</th>
                  <th className="text-center">Stock</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedProducts.map(prod => {
                  const selected = selectedIds.has(prod.id);
                  return (
                    <tr
                      key={prod.id}
                      className={selected ? 'bg-[var(--color-primary-muted)]/40' : undefined}
                    >
                      {canBulk && (
                        <td className="text-center">
                          <SelectionCheckbox
                            checked={selected}
                            onChange={() => toggleOne(prod.id)}
                            label={`Sélectionner ${prod.reference}`}
                          />
                        </td>
                      )}
                      <td>
                        <button
                          type="button"
                          onClick={() => setDetailProduct(prod)}
                          className="cursor-pointer"
                        >
                          <ProductThumb product={prod} size="sm" />
                        </button>
                      </td>
                      <td>
                        <span className="font-mono text-[10px] text-[var(--color-primary)] block">
                          {prod.reference}
                        </span>
                        <button
                          type="button"
                          onClick={() => setDetailProduct(prod)}
                          className="font-semibold text-[var(--color-text)] hover:text-[var(--color-primary)] cursor-pointer text-left"
                        >
                          {prod.title}
                        </button>
                        {(prod.material || prod.dimensions) && (
                          <span className="lg:hidden block text-[10px] font-mono text-[var(--color-text-muted)] mt-0.5">
                            {[prod.material, prod.dimensions].filter(Boolean).join(' · ')}
                          </span>
                        )}
                      </td>
                      <td className="text-[var(--color-text-secondary)]">{prod.category}</td>
                      <td className="text-[var(--color-text-muted)] text-[11px] font-mono hidden lg:table-cell">
                        {[prod.material, prod.dimensions].filter(Boolean).join(' · ') || '—'}
                      </td>
                      <td className="text-right tabular-nums text-[var(--color-text-secondary)] hidden lg:table-cell">
                        {formatMAD(prod.sellingPriceHT)}
                      </td>
                      <td className="text-right tabular-nums font-semibold text-[var(--color-text)]">
                        {formatMAD(prod.sellingPriceTTC)}
                      </td>
                      <td className="text-center">
                        {sheetStock.available ? (
                        <SheetStockBadge entry={sheetStock.lookup(prod.reference)} loaded={sheetStock.loaded} />
                      ) : (
                        <StatusBadge status={prod.stockStatus} />
                      )}
                      </td>
                      <td className="text-right">
                        <div className="inline-flex items-center justify-end gap-0.5">
                          <button
                            type="button"
                            onClick={() => setDetailProduct(prod)}
                            className="p-1.5 rounded-md text-[var(--color-text-muted)] hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-muted)] transition-colors cursor-pointer"
                            title="Voir"
                            aria-label={`Voir ${prod.reference}`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {canUpdate && (
                            <button
                              type="button"
                              onClick={() => setFormProduct(prod)}
                              className="p-1.5 rounded-md text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-bg-subtle)] transition-colors cursor-pointer"
                              title="Modifier"
                              aria-label={`Modifier ${prod.reference}`}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(prod.id, prod.reference)}
                              className="p-1.5 rounded-md text-[var(--color-text-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] transition-colors cursor-pointer"
                              title="Supprimer"
                              aria-label={`Supprimer ${prod.reference}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {detailProduct && (
        <ProductDetailModal
          product={detailProduct}
          onClose={() => setDetailProduct(null)}
          onEdit={() => {
            setFormProduct(detailProduct);
            setDetailProduct(null);
          }}
          onDelete={
            canDelete
              ? id => {
                  const ref =
                    detailProduct.id === id
                      ? detailProduct.reference
                      : products.find(p => p.id === id)?.reference || id;
                  handleDelete(id, ref);
                }
              : undefined
          }
        />
      )}

      {formProduct !== undefined && (
        <ProductFormModal
          productToEdit={formProduct}
          onClose={() => setFormProduct(undefined)}
        />
      )}

      {showPriceDiffs && (
        <StockPriceDiffModal
          onClose={() => setShowPriceDiffs(false)}
          onApplied={count => {
            showToast(`${count} prix mis à jour depuis le fichier stock`);
            refreshAllData();
          }}
        />
      )}

      <ConfirmDeleteModal
        open={deleteConfirm.open}
        itemName={deleteConfirm.pending?.label}
        message={
          deleteConfirm.pending?.payload?.ids
            ? `Cette action est irréversible. Voulez-vous vraiment supprimer ${deleteConfirm.pending.label} sélectionné(s) ?`
            : 'Cette action est irréversible. Voulez-vous vraiment supprimer cet élément ?'
        }
        loading={deleteConfirm.loading || bulkBusy}
        onCancel={deleteConfirm.cancel}
        onConfirm={confirmDeleteProduct}
      />
    </div>
  );
};
