import React from 'react';
import { useApp } from '../../context/AppContext';
import { Shield, Activity, Clock, UserCheck, FileText, Database } from 'lucide-react';

export const AuditLogsView: React.FC = () => {
  const { auditLogs } = useApp();

  return (
    <div className="p-6 sm:p-8 max-w-5xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="bg-white dark:bg-[#111827] border border-[#E8E5DE] dark:border-zinc-800 rounded-[16px] p-6 sm:p-8 shadow-xs">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#D99A00]/15 text-[#D99A00]">
            SÉCURITÉ & CONFORMITÉ
          </span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#171717] dark:text-white tracking-tight flex items-center gap-2">
          <span>Journal d'Audit Showroom</span>
          <span className="text-xs font-mono font-semibold text-[#7A7A7A] bg-[#FAF8F3] dark:bg-zinc-800 px-2.5 py-0.5 rounded-full border border-[#E8E5DE] dark:border-zinc-700">
            {auditLogs.length} événements
          </span>
        </h1>
        <p className="text-xs text-[#7A7A7A] dark:text-zinc-400 mt-1 max-w-xl">
          Traçabilité intégrale et inaltérable de toutes les opérations commerciales, générations de devis 3 pages et modifications du catalogue.
        </p>
      </div>

      {/* Table Container */}
      <div className="bg-white dark:bg-[#111827] border border-[#E8E5DE] dark:border-zinc-800 rounded-[16px] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#FAF8F3] dark:bg-zinc-800/60 text-[10px] uppercase text-[#7A7A7A] font-semibold tracking-wider border-b border-[#E8E5DE] dark:border-zinc-800">
              <tr>
                <th className="py-3.5 px-3 xl:px-5">HORODATAGE</th>
                <th className="py-3.5 px-3 xl:px-5">ACTION</th>
                <th className="py-3.5 px-3 xl:px-5">OPÉRATEUR / RÔLE</th>
                <th className="py-3.5 px-3 xl:px-5 hidden lg:table-cell">MODULE</th>
                <th className="py-3.5 px-3 xl:px-5">DÉTAILS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E5DE] dark:divide-zinc-800">
              {auditLogs.map(log => (
                <tr key={log.id} className="hover:bg-[#FAF8F3]/60 dark:hover:bg-zinc-800/40 transition-colors">
                  <td className="py-3.5 px-3 xl:px-5 text-[#7A7A7A] font-mono text-xs whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString('fr-FR')}
                  </td>
                  <td className="py-3.5 px-3 xl:px-5">
                    <span className="font-bold text-[#171717] dark:text-white">
                      {log.action}
                    </span>
                    <span className="lg:hidden block text-[10px] uppercase font-semibold text-[#7A7A7A] mt-0.5">
                      {log.entity}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 xl:px-5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-[6px] border ${
                          log.userRole === 'superadmin'
                            ? 'bg-[#D99A00]/15 text-[#D99A00] border-[#D99A00]/30'
                            : 'bg-zinc-100 text-[#7A7A7A] border-zinc-200 dark:bg-zinc-800 dark:border-zinc-700'
                        }`}
                      >
                        {log.userRole}
                      </span>
                      <span className="text-xs text-[#7A7A7A]">({log.userName})</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-3 xl:px-5 text-[#7A7A7A] uppercase text-[10px] font-semibold hidden lg:table-cell">
                    {log.entity}
                  </td>
                  <td className="py-3.5 px-3 xl:px-5 text-[#171717] dark:text-zinc-300 max-w-[180px] lg:max-w-xs truncate text-xs">
                    {log.entityLabel || log.entityId || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
