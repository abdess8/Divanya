import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { User, Role } from '../../types';
import { usePermissions } from '../../hooks/usePermissions';
import { api } from '../../services/api';
import { paths } from '../../routing/paths';
import { Plus, Trash2, Edit3, Mail, Phone, X } from 'lucide-react';
import { ConfirmDeleteModal } from '../ui';
import { useConfirmDelete } from '../../hooks/useConfirmDelete';

export const UsersView: React.FC = () => {
  const { users, createUser, updateUser, deleteUser, currentUser, showToast } = useApp();
  const { hasPermission } = usePermissions();
  const canManage = hasPermission('users.create') || hasPermission('users.update');
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams<{ id?: string }>();
  const isCreateRoute = location.pathname.endsWith('/create');
  const isEditRoute = location.pathname.endsWith('/edit');

  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [roleId, setRoleId] = useState<number | ''>('');
  const [password, setPassword] = useState('');
  const deleteConfirm = useConfirmDelete();

  useEffect(() => {
    api.getRoles().then(data => setRoles(data.roles)).catch(() => undefined);
  }, []);

  const closeModal = () => {
    setShowModal(false);
    setEditingUser(null);
    if (isCreateRoute || isEditRoute || id) {
      navigate(paths.users);
    }
  };

  const openCreate = () => {
    navigate(paths.usersCreate);
  };

  const openEdit = (user: User) => {
    navigate(paths.userEdit(user.id));
  };

  useEffect(() => {
    if (isCreateRoute) {
      setEditingUser(null);
      setName('');
      setEmail('');
      setPhone('');
      setRoleId(roles.find(role => role.slug === 'sales')?.id ?? '');
      setPassword('');
      setShowModal(true);
      return;
    }
    if (!id) {
      setShowModal(false);
      setEditingUser(null);
      return;
    }
    const user = users.find(u => String(u.id) === String(id));
    if (user) {
      setEditingUser(user);
      setName(user.name);
      setEmail(user.email);
      setPhone(user.phone || '');
      setRoleId(user.roleId ?? '');
      setPassword('');
      setShowModal(true);
    }
    // Sync modal to route; re-run when users arrive after bootstrap.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCreateRoute, id, location.pathname, users.length]);

  useEffect(() => {
    if (isCreateRoute && !roleId && roles.length) {
      setRoleId(roles.find(role => role.slug === 'sales')?.id ?? '');
    }
  }, [isCreateRoute, roles, roleId]);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!roleId) return;
    try {
      const payload = { name, email, phone, roleId: Number(roleId), password: password || undefined };
      if (editingUser) {
        await updateUser(editingUser.id, payload);
      } else {
        await createUser(payload);
      }
      closeModal();
    } catch (error: any) {
      showToast(error.message || 'Erreur enregistrement', 'error');
    }
  };

  const handleDelete = (user: User) => {
    deleteConfirm.requestDelete(user.id, user.name);
  };

  const confirmDeleteUser = async () => {
    await deleteConfirm.runConfirm(async pending => {
      await deleteUser(pending.id);
    });
  };

  return (
    <div className="p-6 sm:p-8 max-w-5xl mx-auto space-y-6">
      <div className="bg-white dark:bg-[#111827] border border-[#E8E5DE] dark:border-zinc-800 rounded-[16px] p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#D99A00]/15 text-[#D99A00]">
              Accès
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#171717] dark:text-white tracking-tight">Utilisateurs</h1>
          <p className="text-xs text-[#7A7A7A] mt-1">Comptes, rôles et dernière connexion.</p>
        </div>
        {canManage && (
          <button
            onClick={openCreate}
            className="btn-gold-cta py-2.5 px-5 text-xs font-semibold rounded-[11px] flex items-center gap-2 cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Nouvel utilisateur
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {users.map(user => (
          <div key={user.id} className="bg-white dark:bg-[#111827] border border-[#E8E5DE] dark:border-zinc-800 rounded-[16px] p-6 space-y-5 shadow-xs">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#171717] dark:text-white">{user.name}</h3>
                <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-[6px] mt-1 border bg-[#D99A00]/15 text-[#D99A00] border-[#D99A00]/30">
                  {user.roleName || user.role}
                </span>
                <div className="text-[10px] text-[#7A7A7A] mt-2">
                  {user.active ? 'Actif' : 'Inactif'}
                  {user.lastLoginAt ? ` · Dernière connexion ${new Date(user.lastLoginAt).toLocaleString('fr-FR')}` : ''}
                </div>
              </div>
              {canManage && user.id !== currentUser?.id && (
                <div className="flex items-center gap-1">
                  <button onClick={() => openEdit(user)} className="p-1.5 text-[#7A7A7A] hover:text-[#171717] rounded-[8px] cursor-pointer">
                    <Edit3 className="w-4 h-4" />
                  </button>
                  {hasPermission('users.delete') && (
                    <button
                      onClick={() => handleDelete(user)}
                      className="p-1.5 text-[#7A7A7A] hover:text-rose-600 rounded-[8px] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="pt-4 border-t border-[#E8E5DE] space-y-2 text-xs text-[#7A7A7A]">
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#D99A00]" />
                <span className="text-[#171717] dark:text-zinc-300 truncate">{user.email}</span>
              </div>
              {user.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#D99A00]" />
                  <span className="font-mono text-[#171717]">{user.phone}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#111827] border border-[#E8E5DE] rounded-[16px] w-full max-w-md p-6 space-y-5 text-xs shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E5DE]">
              <h3 className="text-base font-bold text-[#171717] dark:text-white">
                {editingUser ? 'Modifier l’utilisateur' : 'Nouvel utilisateur'}
              </h3>
              <button onClick={closeModal} className="p-1 text-[#7A7A7A] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <input required value={name} onChange={e => setName(e.target.value)} placeholder="Nom" className="w-full bg-[#FAF8F3] border border-[#E8E5DE] rounded-[11px] px-3 py-2" />
              <input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" className="w-full bg-[#FAF8F3] border border-[#E8E5DE] rounded-[11px] px-3 py-2" />
              <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="Téléphone" className="w-full bg-[#FAF8F3] border border-[#E8E5DE] rounded-[11px] px-3 py-2" />
              <select required value={roleId} onChange={e => setRoleId(Number(e.target.value))} className="w-full bg-[#FAF8F3] border border-[#E8E5DE] rounded-[11px] px-3 py-2">
                <option value="">Rôle</option>
                {roles.map(role => (
                  <option key={role.id} value={role.id}>{role.name}</option>
                ))}
              </select>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder={editingUser ? 'Nouveau mot de passe (optionnel)' : 'Mot de passe (optionnel)'} className="w-full bg-[#FAF8F3] border border-[#E8E5DE] rounded-[11px] px-3 py-2" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={closeModal} className="py-2.5 px-4 border rounded-[11px]">Annuler</button>
                <button type="submit" className="btn-gold-cta py-2.5 px-6">Enregistrer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        open={deleteConfirm.open}
        itemName={deleteConfirm.pending?.label}
        message="Cette action est irréversible. Voulez-vous vraiment supprimer cet élément ?"
        loading={deleteConfirm.loading}
        onCancel={deleteConfirm.cancel}
        onConfirm={confirmDeleteUser}
      />
    </div>
  );
};
