import React, { useEffect, useState } from 'react';
import { Permission } from '../../types';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';

export const PermissionsView: React.FC = () => {
  const { showToast } = useApp();
  const [grouped, setGrouped] = useState<Record<string, Permission[]>>({});
  const [modules, setModules] = useState<Record<string, string>>({});

  useEffect(() => {
    api.getPermissions()
      .then(data => {
        setGrouped(data.grouped);
        setModules(data.modules);
      })
      .catch(error => showToast(error.message, 'error'));
  }, []);

  return (
    <div className="p-6 sm:p-8 max-w-5xl mx-auto space-y-4">
      <h1 className="text-xl font-bold text-[#171717] dark:text-white">Permissions</h1>
      {Object.entries(grouped).map(([module, permissions]) => (
        <div key={module} className="bg-white dark:bg-[#111827] border border-[#E8E5DE] rounded-[16px] p-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#D99A00] mb-3">{modules[module] || module}</h2>
          <div className="grid sm:grid-cols-2 gap-2 text-xs">
            {permissions.map(permission => (
              <div key={permission.id} className="flex justify-between border-b border-[#F3F0EA] py-1.5">
                <span>{permission.name}</span>
                <code className="text-[10px] text-[#7A7A7A]">{permission.slug}</code>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
