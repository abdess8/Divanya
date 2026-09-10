import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { usePermissions } from '../../hooks/usePermissions';
import { CompanySettings } from '../../types';

export const AppearanceView: React.FC = () => {
  const { companySettings, updateSettings, showToast } = useApp();
  const { hasPermission } = usePermissions();
  const canEdit = hasPermission('settings.update');
  const [form, setForm] = useState<CompanySettings>(companySettings);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canEdit) return;
    await updateSettings({
      logoUrl: form.logoUrl,
      primaryColor: form.primaryColor,
      secondaryColor: form.secondaryColor,
      accentColor: form.accentColor,
      backgroundColor: form.backgroundColor,
    });
  };

  return (
    <div className="p-6 sm:p-8 max-w-3xl mx-auto space-y-4">
      <h1 className="text-xl font-bold text-[#171717] dark:text-white">Apparence</h1>
      <form onSubmit={save} className="bg-white border border-[#E8E5DE] rounded-[16px] p-6 space-y-4 text-xs">
        <label className="block">
          Logo (URL ou image)
          <input
            value={form.logoUrl || '/divanya-logo-transparent.png'}
            onChange={e => setForm({ ...form, logoUrl: e.target.value })}
            className="mt-1 w-full border rounded-[11px] px-3 py-2"
            disabled={!canEdit}
            placeholder="/divanya-logo-transparent.png"
          />
        </label>
        <img
          src={
            !form.logoUrl || form.logoUrl.includes('WhatsApp Image 2026-09-03 at 11.17.35')
              ? '/divanya-logo-transparent.png'
              : form.logoUrl
          }
          alt="Logo"
          className="h-16 object-contain"
        />
        <div className="grid grid-cols-2 gap-3">
          {(['primaryColor', 'secondaryColor', 'accentColor', 'backgroundColor'] as const).map(field => (
            <label key={field} className="block">
              {field}
              <input
                type="color"
                value={form[field] || '#D99A00'}
                onChange={e => setForm({ ...form, [field]: e.target.value })}
                className="mt-1 w-full h-10"
                disabled={!canEdit}
              />
            </label>
          ))}
        </div>
        {canEdit && <button className="btn-gold-cta px-5 py-2">Enregistrer</button>}
      </form>
    </div>
  );
};
