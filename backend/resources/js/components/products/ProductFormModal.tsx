import React, { useState } from 'react';
import { Product, ProductCategory, StockStatus } from '../../types';
import { useApp } from '../../context/AppContext';
import { X, Sparkles, Image as ImageIcon } from 'lucide-react';

interface ProductFormModalProps {
  productToEdit?: Product | null;
  onClose: () => void;
}

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  productToEdit,
  onClose,
}) => {
  const { createProduct, updateProduct, showToast, companySettings } = useApp();

  const [reference, setReference] = useState<string>(productToEdit?.reference || 'DIV-SAL-');
  const [title, setTitle] = useState<string>(productToEdit?.title || '');
  const [category, setCategory] = useState<ProductCategory>(productToEdit?.category || 'Salon');
  const [description, setDescription] = useState<string>(productToEdit?.description || '');
  const [unit, setUnit] = useState<string>(productToEdit?.unit || 'Pièce');
  const [sellingPriceHT, setSellingPriceHT] = useState<number>(productToEdit?.sellingPriceHT || 10000);
  const [purchasePriceHT, setPurchasePriceHT] = useState<number>(productToEdit?.purchasePriceHT || 6000);
  const [material, setMaterial] = useState<string>(productToEdit?.material || 'Chêne & Tissu');
  const [color, setColor] = useState<string>(productToEdit?.color || 'Noir & Or');
  const [dimensions, setDimensions] = useState<string>(productToEdit?.dimensions || '200 x 90 x 80 cm');
  const [stockStatus, setStockStatus] = useState<StockStatus>(productToEdit?.stockStatus || 'En stock');
  const [image, setImage] = useState<string>(
    productToEdit?.image || 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80'
  );
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reference || !title) {
      showToast('Veuillez renseigner au moins la référence et le titre', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const vat = companySettings.defaultVat ?? 0.20;
      const sellingPriceTTC = Math.round(sellingPriceHT * (1 + vat));

      const payload: Partial<Product> = {
        reference,
        title,
        category,
        description,
        unit,
        sellingPriceHT,
        vat,
        sellingPriceTTC,
        purchasePriceHT,
        material,
        color,
        dimensions,
        stockStatus,
        image,
        active: true,
      };

      if (productToEdit && productToEdit.id) {
        await updateProduct(productToEdit.id, payload);
      } else {
        await createProduct(payload);
      }
      onClose();
    } catch (e: any) {
      showToast(e.message || 'Erreur enregistrement produit', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#0a0a0a] border border-zinc-800 rounded-none w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 bg-zinc-900/60 border-b border-zinc-800 flex items-center justify-between">
          <h3 className="text-sm font-light text-white uppercase tracking-wider flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#C9A227]" />
            <span>{productToEdit ? `Modifier la Pièce : ${productToEdit.reference}` : 'Ajouter une Pièce au Catalogue'}</span>
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white rounded-none hover:bg-zinc-900 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                Référence SKU *
              </label>
              <input
                type="text"
                required
                value={reference}
                onChange={e => setReference(e.target.value)}
                placeholder="Ex: DIV-SAL-009"
                className="w-full bg-[#050505] border border-zinc-800 rounded-none px-3 py-2.5 text-white focus:border-[#C9A227] outline-none font-mono uppercase"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                Catégorie *
              </label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as ProductCategory)}
                className="w-full bg-[#050505] border border-zinc-800 rounded-none px-3 py-2.5 text-white focus:border-[#C9A227] outline-none cursor-pointer"
              >
                <option value="Salon">Salon</option>
                <option value="Salle à manger">Salle à manger</option>
                <option value="Chambre & Suite">Chambre & Suite</option>
                <option value="Luminaires & Déco">Luminaires & Déco</option>
                <option value="Bureau & Prestige">Bureau & Prestige</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              Désignation / Titre du Produit *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Ex: Canapé Modulaire Velours Ébène"
              className="w-full bg-[#050505] border border-zinc-800 rounded-none px-3 py-2.5 text-white focus:border-[#C9A227] outline-none font-medium"
            />
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              Description & Caractéristiques Techniques
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Matières, finitions, fabrication..."
              className="w-full bg-[#050505] border border-zinc-800 rounded-none p-3 text-white focus:border-[#C9A227] outline-none font-light leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                Prix Vente HT (MAD) *
              </label>
              <input
                type="number"
                required
                min="0"
                value={sellingPriceHT}
                onChange={e => setSellingPriceHT(Number(e.target.value))}
                className="w-full bg-[#050505] border border-zinc-800 rounded-none px-3 py-2.5 text-white focus:border-[#C9A227] outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                Prix TTC Calculé (TVA 20%)
              </label>
              <input
                type="text"
                readOnly
                value={`${Math.round(sellingPriceHT * 1.2).toLocaleString('fr-FR')} MAD`}
                className="w-full bg-zinc-900/60 border border-zinc-800 rounded-none px-3 py-2.5 text-[#C9A227] font-mono font-medium outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-amber-400 uppercase tracking-wider mb-1.5">
                Prix Achat HT (Confidentiel)
              </label>
              <input
                type="number"
                min="0"
                value={purchasePriceHT}
                onChange={e => setPurchasePriceHT(Number(e.target.value))}
                className="w-full bg-[#050505] border border-zinc-800 rounded-none px-3 py-2.5 text-amber-200 focus:border-[#C9A227] outline-none font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                Matière
              </label>
              <input
                type="text"
                value={material}
                onChange={e => setMaterial(e.target.value)}
                placeholder="Ex: Velours & Hêtre"
                className="w-full bg-[#050505] border border-zinc-800 rounded-none px-3 py-2.5 text-white focus:border-[#C9A227] outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                Finition / Couleur
              </label>
              <input
                type="text"
                value={color}
                onChange={e => setColor(e.target.value)}
                placeholder="Ex: Noir Ébène"
                className="w-full bg-[#050505] border border-zinc-800 rounded-none px-3 py-2.5 text-white focus:border-[#C9A227] outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                Dimensions (L x P x H)
              </label>
              <input
                type="text"
                value={dimensions}
                onChange={e => setDimensions(e.target.value)}
                placeholder="Ex: 240 x 100 x 85 cm"
                className="w-full bg-[#050505] border border-zinc-800 rounded-none px-3 py-2.5 text-white focus:border-[#C9A227] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                Disponibilité Showroom
              </label>
              <select
                value={stockStatus}
                onChange={e => setStockStatus(e.target.value as StockStatus)}
                className="w-full bg-[#050505] border border-zinc-800 rounded-none px-3 py-2.5 text-white focus:border-[#C9A227] outline-none cursor-pointer"
              >
                <option value="En stock">En stock Showroom</option>
                <option value="Sur commande">Sur commande (2-4 sem.)</option>
                <option value="Rupture">En rupture temporaire</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                URL Photo Haute Définition
              </label>
              <input
                type="text"
                value={image}
                onChange={e => setImage(e.target.value)}
                placeholder="https://..."
                className="w-full bg-[#050505] border border-zinc-800 rounded-none px-3 py-2.5 text-white focus:border-[#C9A227] outline-none font-mono text-xs"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-zinc-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-4 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white rounded-none border border-zinc-800 text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="py-2.5 px-6 bg-[#C9A227] hover:bg-white text-black font-bold uppercase tracking-widest rounded-none text-xs cursor-pointer disabled:opacity-50 transition-colors shadow-none"
            >
              {isSubmitting ? 'Enregistrement...' : productToEdit ? 'Mettre à jour' : 'Créer le produit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
