import React from 'react';
import { Product } from '../../types';
import { useApp } from '../../context/AppContext';
import { usePermissions } from '../../hooks/usePermissions';
import { formatMAD } from '../../lib/formatters';
import {
  X,
  Sparkles,
  ShieldCheck,
  Edit3,
  Trash2,
  Layers,
  Ruler,
  Palette,
  Package,
  Plus,
} from 'lucide-react';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onEdit?: (product: Product) => void;
  onDelete?: (id: string) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  onEdit,
  onDelete,
}) => {
  const { openBuilder } = useApp();
  const { hasAnyPermission } = usePermissions();
  const isDirectrice = hasAnyPermission(['products.update', 'products.delete', 'quotations.create']);

  if (!product) return null;

  const handleAddToQuotation = () => {
    onClose();
    openBuilder();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#0a0a0a] border border-zinc-800 rounded-none w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-zinc-900/60 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#C9A227] tracking-wider uppercase font-mono">
              {product.reference}
            </span>
            <span className="text-zinc-600">•</span>
            <span className="text-xs text-zinc-400 font-light uppercase tracking-wider">
              {product.category}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-white rounded-none hover:bg-zinc-900 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Main Visual */}
          <div className="w-full h-64 bg-black rounded-none overflow-hidden border border-zinc-800 relative group">
            <img
              src={product.image}
              alt={product.title}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute top-3 right-3">
              <span
                className={`text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-none border ${
                  product.stockStatus === 'En stock'
                    ? 'bg-emerald-950/80 text-emerald-400 border-emerald-500/40'
                    : 'bg-amber-950/80 text-amber-400 border-amber-500/40'
                }`}
              >
                {product.stockStatus}
              </span>
            </div>
          </div>

          {/* Title & Description */}
          <div>
            <h3 className="text-lg font-light text-white uppercase tracking-wide">
              {product.title}
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed mt-2 font-light">
              {product.description}
            </p>
          </div>

          {/* Technical Specifications Grid */}
          <div className="grid grid-cols-3 gap-3 p-4 bg-zinc-900/40 rounded-none border border-zinc-800 text-xs">
            <div>
              <span className="text-[10px] uppercase text-zinc-500 block font-semibold flex items-center gap-1 tracking-wider">
                <Layers className="w-3 h-3 text-[#C9A227]" /> Matière
              </span>
              <p className="font-medium text-zinc-200 mt-1">{product.material || 'Non spécifié'}</p>
            </div>
            <div>
              <span className="text-[10px] uppercase text-zinc-500 block font-semibold flex items-center gap-1 tracking-wider">
                <Palette className="w-3 h-3 text-[#C9A227]" /> Finition & Couleur
              </span>
              <p className="font-medium text-zinc-200 mt-1">{product.color || 'Standard'}</p>
            </div>
            <div>
              <span className="text-[10px] uppercase text-zinc-500 block font-semibold flex items-center gap-1 tracking-wider">
                <Ruler className="w-3 h-3 text-[#C9A227]" /> Dimensions
              </span>
              <p className="font-medium text-zinc-200 mt-1">{product.dimensions || 'Sur mesure'}</p>
            </div>
          </div>

          {/* Financials & Tarifs Section */}
          <div className="p-5 bg-zinc-900/40 rounded-none border border-zinc-800 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase text-zinc-400 block font-semibold tracking-wider">
                  Tarif Vente Public Showroom (HT)
                </span>
                <p className="text-lg font-mono text-white mt-1">
                  {formatMAD(product.sellingPriceHT)}
                </p>
              </div>

              <div className="text-right">
                <span className="text-[10px] uppercase text-zinc-400 block font-semibold tracking-wider">
                  Tarif Vente TTC (TVA 20% incluse)
                </span>
                <p className="text-xl font-light text-[#C9A227] font-mono mt-1">
                  {formatMAD(product.sellingPriceTTC)}
                </p>
              </div>
            </div>

            {/* Directrice Confidential Purchase Price */}
            {isDirectrice && product.purchasePriceHT !== undefined && (
              <div className="pt-3 border-t border-zinc-800 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-amber-300">
                  <ShieldCheck className="w-4 h-4" />
                  <span className="font-semibold text-[10px] uppercase tracking-wider">
                    Prix d'Achat Confidentiel (Direction seule) :
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-mono font-bold text-amber-200">
                    {formatMAD(product.purchasePriceHT)} HT
                  </span>
                  <span className="text-[10px] text-zinc-500 ml-2">
                    (Marge brute: {Math.round(((product.sellingPriceHT - product.purchasePriceHT) / product.sellingPriceHT) * 100)}%)
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-zinc-900/60 border-t border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isDirectrice && onEdit && (
              <button
                onClick={() => onEdit(product)}
                className="py-2 px-3 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold uppercase tracking-wider rounded-none border border-zinc-800 flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#C9A227]" />
                <span>Modifier</span>
              </button>
            )}

            {isDirectrice && onDelete && (
              <button
                onClick={() => onDelete(product.id)}
                className="py-2 px-3 text-zinc-400 hover:text-red-400 text-xs font-bold uppercase tracking-wider rounded-none flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Supprimer</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="py-2.5 px-4 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white text-xs font-bold uppercase tracking-wider rounded-none border border-zinc-800 transition-colors cursor-pointer"
            >
              Fermer
            </button>
            <button
              onClick={handleAddToQuotation}
              className="py-2.5 px-5 bg-[#C9A227] hover:bg-white text-black text-xs font-bold uppercase tracking-widest rounded-none shadow-none flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 text-black stroke-[3]" />
              <span>Créer un devis</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
