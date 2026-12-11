import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { usePermissions } from '../../hooks/usePermissions';
import { CompanySettings } from '../../types';
import {
  Settings,
  Building,
  MapPin,
  Phone,
  Mail,
  FileCheck,
  Save,
  Sparkles,
  Globe,
  Share2,
  Instagram,
  Facebook,
  CreditCard,
  Truck,
  Image as ImageIcon,
  Upload,
  RotateCcw,
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const { companySettings, updateSettings, showToast } = useApp();

  const { hasPermission } = usePermissions();
  const isDirectrice = hasPermission('settings.update');

  const [form, setForm] = useState<CompanySettings>(companySettings);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const handleChange = (field: keyof CompanySettings, value: any) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDirectrice) {
      showToast('Vous n’avez pas la permission de modifier les paramètres', 'error');
      return;
    }
    setIsSaving(true);
    try {
      await updateSettings(form);
      showToast('Paramètres de l\'entreprise mis à jour avec succès');
    } catch (err: any) {
      showToast(err.message || 'Erreur lors de la sauvegarde', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-6 sm:p-8 max-w-5xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-white dark:bg-[#111827] border border-[#E8E5DE] dark:border-zinc-800 rounded-[16px] p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#D99A00]/15 text-[#D99A00]">
              CONFIGURATION ÉTABLISSEMENT
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#171717] dark:text-white tracking-tight flex items-center gap-2">
            <span>Paramètres Showroom & Devis Officiel</span>
          </h1>
          <p className="text-xs text-[#7A7A7A] dark:text-zinc-400 mt-1 max-w-xl">
            Coordonnées légales marocaines, textes contractuels, photographie showroom et conditions par défaut des devis 3 pages.
          </p>
        </div>
        {!isDirectrice && (
          <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 dark:bg-amber-950/40 px-3 py-1.5 rounded-[8px] border border-amber-200 dark:border-amber-800">
            Lecture seule
          </span>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6 text-xs">
        {/* 1. Identité de marque & Showroom */}
        <div className="bg-white dark:bg-[#111827] border border-[#E8E5DE] dark:border-zinc-800 rounded-[16px] p-6 space-y-5 shadow-xs">
          <h3 className="text-xs font-bold text-[#D99A00] uppercase tracking-wider flex items-center gap-2">
            <Building className="w-4 h-4" />
            <span>Identité Showroom & Image de Présentation (Page 1)</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Raison Sociale Enseigne
              </label>
              <input
                type="text"
                value={form.companyName}
                onChange={e => handleChange('companyName', e.target.value)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white outline-none focus:border-[#D99A00] font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Sous-titre / Signature Document
              </label>
              <input
                type="text"
                value={form.subtitle || ''}
                onChange={e => handleChange('subtitle', e.target.value)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white outline-none focus:border-[#D99A00]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Showroom
              </label>
              <input
                type="text"
                value={form.showroom || ''}
                onChange={e => handleChange('showroom', e.target.value)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white outline-none focus:border-[#D99A00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Adresse Complète
              </label>
              <input
                type="text"
                value={form.address || ''}
                onChange={e => handleChange('address', e.target.value)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white outline-none focus:border-[#D99A00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Ville
              </label>
              <input
                type="text"
                value={form.city || ''}
                onChange={e => handleChange('city', e.target.value)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white outline-none focus:border-[#D99A00]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Téléphone Showroom
              </label>
              <input
                type="text"
                value={form.phone}
                onChange={e => handleChange('phone', e.target.value)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white outline-none focus:border-[#D99A00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Email Officiel
              </label>
              <input
                type="email"
                value={form.email}
                onChange={e => handleChange('email', e.target.value)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white outline-none focus:border-[#D99A00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Site Web
              </label>
              <input
                type="text"
                value={form.website || ''}
                onChange={e => handleChange('website', e.target.value)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white outline-none focus:border-[#D99A00]"
              />
            </div>
          </div>

          {/* Showroom Presentation Image URL & File Upload */}
          <div className="pt-3 border-t border-[#E8E5DE] dark:border-zinc-800">
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[#D99A00]" />
                <span>Photographie du Showroom (Page 1 du devis)</span>
              </label>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Façade officielle DIVANYA & Porada
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
              <div className="flex-1 w-full flex gap-2 items-center">
                <input
                  type="text"
                  value={form.showroomImage || ''}
                  onChange={e => handleChange('showroomImage', e.target.value)}
                  placeholder="/WhatsApp Image 2026-09-07 at 18.49.55.jpeg ou URL"
                  className="flex-1 bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-xs text-[#171717] dark:text-white outline-none focus:border-[#D99A00]"
                />

                {/* Upload from device */}
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-zinc-800 border border-[#E8E5DE] dark:border-zinc-700 hover:border-[#D99A00] text-xs font-medium text-[#171717] dark:text-zinc-200 rounded-[11px] transition-colors shrink-0 shadow-2xs">
                  <Upload className="w-3.5 h-3.5 text-[#D99A00]" />
                  <span>Téléverser</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = (event) => {
                          if (event.target?.result) {
                            handleChange('showroomImage', event.target.result as string);
                            showToast('Image du showroom chargée avec succès', 'success');
                          }
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                  />
                </label>

                {/* Reset to default attached image */}
                <button
                  type="button"
                  onClick={() => {
                    handleChange('showroomImage', '/WhatsApp Image 2026-09-07 at 18.49.55.jpeg');
                    showToast('Image réinitialisée vers la photo attachée', 'info');
                  }}
                  className="p-2 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors shrink-0"
                  title="Réinitialiser vers la photo attachée"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>

              {form.showroomImage && (
                <div className="w-20 h-12 rounded-[8px] border border-[#E8DFC8] overflow-hidden shrink-0 shadow-xs bg-[#FAF6EE] relative group">
                  <img
                    src={form.showroomImage}
                    alt="Aperçu Showroom"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 2. Réseaux Sociaux & Liens */}
        <div className="bg-white dark:bg-[#111827] border border-[#E8E5DE] dark:border-zinc-800 rounded-[16px] p-6 space-y-5 shadow-xs">
          <h3 className="text-xs font-bold text-[#D99A00] uppercase tracking-wider flex items-center gap-2">
            <Share2 className="w-4 h-4" />
            <span>Réseaux Sociaux & Liens Numériques</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1 flex items-center gap-1">
                <Instagram className="w-3.5 h-3.5 text-[#D99A00]" />
                <span>Lien Profil Instagram</span>
              </label>
              <input
                type="text"
                value={form.instagramUrl || ''}
                onChange={e => handleChange('instagramUrl', e.target.value)}
                placeholder="https://instagram.com/divanyaluxury"
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white outline-none focus:border-[#D99A00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1 flex items-center gap-1">
                <Facebook className="w-3.5 h-3.5 text-[#D99A00]" />
                <span>Lien Page Facebook</span>
              </label>
              <input
                type="text"
                value={form.facebookUrl || ''}
                onChange={e => handleChange('facebookUrl', e.target.value)}
                placeholder="https://facebook.com/divanyaluxury"
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white outline-none focus:border-[#D99A00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#D99A00]" />
                <span>Lien Localisation Showroom (Google Maps)</span>
              </label>
              <input
                type="text"
                value={form.googleMapsUrl || ''}
                onChange={e => handleChange('googleMapsUrl', e.target.value)}
                placeholder="https://maps.google.com/?q=..."
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white outline-none focus:border-[#D99A00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-[#D99A00]" />
                <span>Numéro WhatsApp 1</span>
              </label>
              <input
                type="text"
                value={form.whatsappNumber || ''}
                onChange={e => handleChange('whatsappNumber', e.target.value)}
                placeholder="0661153279"
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white outline-none focus:border-[#D99A00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-[#25D366]" />
                <span>Numéro WhatsApp 2</span>
              </label>
              <input
                type="text"
                value={form.whatsappNumber2 || ''}
                onChange={e => handleChange('whatsappNumber2', e.target.value)}
                placeholder="0661085309"
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white outline-none focus:border-[#D99A00]"
              />
            </div>
          </div>
        </div>

        {/* 3. Conditions Commerciales par Défaut */}
        <div className="bg-white dark:bg-[#111827] border border-[#E8E5DE] dark:border-zinc-800 rounded-[16px] p-6 space-y-5 shadow-xs">
          <h3 className="text-xs font-bold text-[#D99A00] uppercase tracking-wider flex items-center gap-2">
            <CreditCard className="w-4 h-4" />
            <span>Conditions Commerciales & Modalités par Défaut</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Acompte Commande (%)
              </label>
              <input
                type="number"
                min={10}
                max={100}
                value={form.defaultDepositPercentage || 50}
                onChange={e => handleChange('defaultDepositPercentage', Number(e.target.value))}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white font-mono font-bold outline-none focus:border-[#D99A00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Validité Devis (Jours)
              </label>
              <input
                type="number"
                min={7}
                max={180}
                value={form.quotationValidity || 30}
                onChange={e => handleChange('quotationValidity', Number(e.target.value))}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white font-mono outline-none focus:border-[#D99A00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Taux TVA Légal (%)
              </label>
              <input
                type="number"
                step="1"
                value={Math.round((form.defaultVat || 0.20) * 100)}
                onChange={e => handleChange('defaultVat', Number(e.target.value) / 100)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white font-mono outline-none focus:border-[#D99A00]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Délais de Livraison par Défaut
              </label>
              <input
                type="text"
                value={form.defaultDeliveryTerms || 'Selon disponibilité'}
                onChange={e => handleChange('defaultDeliveryTerms', e.target.value)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white outline-none focus:border-[#D99A00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Modalités de Règlement par Défaut
              </label>
              <input
                type="text"
                value={form.defaultPaymentTerms || '50% à la commande, solde à la livraison'}
                onChange={e => handleChange('defaultPaymentTerms', e.target.value)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white outline-none focus:border-[#D99A00]"
              />
            </div>
          </div>
        </div>

        {/* 4. Données Fiscales & Légales Maroc */}
        <div className="bg-white dark:bg-[#111827] border border-[#E8E5DE] dark:border-zinc-800 rounded-[16px] p-6 space-y-5 shadow-xs">
          <h3 className="text-xs font-bold text-[#D99A00] uppercase tracking-wider flex items-center gap-2">
            <FileCheck className="w-4 h-4" />
            <span>Données Fiscales & Légales Maroc (ICE, IF, RC, Patente)</span>
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                ICE
              </label>
              <input
                type="text"
                value={form.ice}
                onChange={e => handleChange('ice', e.target.value)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white font-mono outline-none focus:border-[#D99A00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Identifiant Fiscal (IF)
              </label>
              <input
                type="text"
                value={form.if_num}
                onChange={e => handleChange('if_num', e.target.value)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white font-mono outline-none focus:border-[#D99A00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Registre Commerce (RC)
              </label>
              <input
                type="text"
                value={form.rc}
                onChange={e => handleChange('rc', e.target.value)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white font-mono outline-none focus:border-[#D99A00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Patente
              </label>
              <input
                type="text"
                value={form.patente || ''}
                onChange={e => handleChange('patente', e.target.value)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white font-mono outline-none focus:border-[#D99A00]"
              />
            </div>
          </div>
        </div>

        {/* Coordonnées bancaires (affichées sur le devis, dans « Conditions de règlement ») */}
        <div className="bg-white dark:bg-[#111827] border border-[#E8E5DE] dark:border-zinc-800 rounded-[16px] p-6 space-y-4 shadow-xs">
          <h3 className="text-xs font-bold text-[#D99A00] uppercase tracking-wider">
            Coordonnées bancaires (RIB affiché sur le devis)
          </h3>
          <p className="text-xs text-[#6B6B6B] dark:text-zinc-400">
            Laissez vide pour ne rien afficher. Vérifiez chaque chiffre avec l’attestation de RIB de la banque.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Banque
              </label>
              <input
                type="text"
                value={form.bankName || ''}
                placeholder="Bank of Africa"
                onChange={e => handleChange('bankName', e.target.value)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white font-mono outline-none focus:border-[#D99A00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                RIB
              </label>
              <input
                type="text"
                value={form.bankRib || ''}
                placeholder="24 chiffres"
                onChange={e => handleChange('bankRib', e.target.value)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white font-mono outline-none focus:border-[#D99A00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                IBAN
              </label>
              <input
                type="text"
                value={form.bankIban || ''}
                placeholder="MA64 …"
                onChange={e => handleChange('bankIban', e.target.value)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white font-mono outline-none focus:border-[#D99A00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1">
                Code SWIFT
              </label>
              <input
                type="text"
                value={form.bankSwift || ''}
                placeholder=""
                onChange={e => handleChange('bankSwift', e.target.value)}
                className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] px-3 py-2 text-[#171717] dark:text-white font-mono outline-none focus:border-[#D99A00]"
              />
            </div>
          </div>
        </div>

        {/* 5. Texte Officiel À PROPOS DE DIVANYA */}
        <div className="bg-white dark:bg-[#111827] border border-[#E8E5DE] dark:border-zinc-800 rounded-[16px] p-6 space-y-4 shadow-xs">
          <h3 className="text-xs font-bold text-[#D99A00] uppercase tracking-wider flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            <span>Texte Officiel « À PROPOS DE DIVANYA » (Page 1 du Devis)</span>
          </h3>

          <div>
            <label className="block text-xs font-semibold text-[#171717] dark:text-zinc-300 mb-1.5">
              Présentation de l'Enseigne et Engagement Client
            </label>
            <textarea
              rows={7}
              value={form.presentationText || ''}
              onChange={e => handleChange('presentationText', e.target.value)}
              className="w-full bg-[#FAF8F3] dark:bg-zinc-800/70 border border-[#E8E5DE] dark:border-zinc-700 rounded-[11px] p-3 text-[#171717] dark:text-white outline-none focus:border-[#D99A00] leading-relaxed text-xs"
            />
            <p className="text-[11px] text-[#7A7A7A] mt-1">
              Ce texte officiel apparaît dans le volet de présentation de la page 1 de chaque devis A4 remis aux clients.
            </p>
          </div>
        </div>

        {/* Action Button */}
        {isDirectrice && (
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="btn-gold-cta py-2.5 px-6 text-xs font-semibold rounded-[11px] flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Enregistrement...' : 'Enregistrer les paramètres'}</span>
            </button>
          </div>
        )}
      </form>
    </div>
  );
};
