import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Role, Permission } from '../../types';
import { api } from '../../services/api';
import { usePermissions } from '../../hooks/usePermissions';
import { useApp } from '../../context/AppContext';
import { paths } from '../../routing/paths';

export const RolesView: React.FC = () => {
  const { showToast } = useApp();
  const { hasPermission } = usePermissions();
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();

  const [roles, setRoles] = useState<Role[]>([]);
  const [modules, setModules] = useState<Record<string, string>>({});
  const [grouped, setGrouped] = useState<Record<string, Permission[]>>({});
  const [editing, setEditing] = useState<Role | null>(null);
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<number[]>([]);

  const load = async () => {
    const [roleData, permissionData] = await Promise.all([api.getRoles(), api.getPermissions()]);
    setRoles(roleData.roles);
    setModules(roleData.modules);
    setGrouped(permissionData.grouped);
  };

  useEffect(() => { load().catch(error => showToast(error.message, 'error')); }, []);

  const openEdit = (role: Role) => {
    navigate(paths.roleEdit(role.id));
  };

  const closeEdit = () => {
    setEditing(null);
    navigate(paths.roles);
  };

  useEffect(() => {
    if (!id) {
      setEditing(null);
      return;
    }
    if (!roles.length) return;
    const role = roles.find(r => String(r.id) === String(id));
    if (!role) return;
    setEditing(role);
    setName(role.name);
    const slugs = role.permissions || [];
    const ids = Object.values(grouped).flat().filter(permission => slugs.includes(permission.slug)).map(permission => permission.id);
    setSelected(ids);
  }, [id, roles, grouped]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    try {
      await api.updateRole(editing.id, { name, permissions: selected });
      showToast('Rôle mis à jour');
      closeEdit();
      await load();
    } catch (error: any) {
      showToast(error.message, 'error');
    }
  };

  return (
    <div className="p-6 sm:p-8 max-w-5xl mx-auto space-y-4">
      <h1 className="text-xl font-bold text-[#171717] dark:text-white">Rôles</h1>
      <div className="grid gap-3">
        {roles.map(role => (
          <div key={role.id} className="bg-white dark:bg-[#111827] border border-[#E8E5DE] rounded-[16px] p-4 flex items-center justify-between">
            <div>
              <div className="font-semibold text-sm">{role.name}</div>
              <div className="text-[11px] text-[#7A7A7A]">{role.slug} · {role.usersCount ?? 0} utilisateur(s)</div>
            </div>
            {hasPermission('roles.update') && (
              <button onClick={() => openEdit(role)} className="text-xs text-[#D99A00] cursor-pointer">Permissions</button>
            )}
          </div>
        ))}
      </div>

      {editing && (
        <form onSubmit={save} className="bg-white border border-[#E8E5DE] rounded-[16px] p-5 space-y-4">
          <h2 className="font-semibold">{editing.name}</h2>
          <input value={name} onChange={e => setName(e.target.value)} className="w-full border rounded-[11px] px-3 py-2 text-xs" />
          {Object.entries(grouped).map(([module, permissions]) => (
            <div key={module}>
              <div className="text-[10px] uppercase tracking-wider text-[#D99A00] font-bold mb-2">{modules[module] || module}</div>
              <div className="grid sm:grid-cols-2 gap-1">
                {permissions.map(permission => (
                  <label key={permission.id} className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={selected.includes(permission.id)}
                      onChange={() => setSelected(current => current.includes(permission.id) ? current.filter(id => id !== permission.id) : [...current, permission.id])}
                    />
                    {permission.name}
                  </label>
                ))}
              </div>
            </div>
          ))}
          <div className="flex gap-2">
            <button type="button" onClick={closeEdit} className="px-4 py-2 border rounded-[11px] text-xs">Annuler</button>
            <button type="submit" className="btn-gold-cta px-4 py-2 text-xs">Enregistrer</button>
          </div>
        </form>
      )}
    </div>
  );
};
