import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { usePermissions } from '../../hooks/usePermissions';
import { api } from '../../services/api';
import {
  Upload,
  Download,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  X,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
} from 'lucide-react';

type Step = 1 | 2 | 3 | 4;
type DuplicateStrategy = 'ignore' | 'update' | 'abort';

interface ImportField {
  key: string;
  label: string;
  required: boolean;
  type: string;
}

interface ParseResult {
  importId: string;
  filename: string;
  headers: string[];
  totalRows: number;
  sampleRows: Record<string, unknown>[];
  suggestedMapping: Record<string, string | null>;
  mappingConfidence: Record<string, string>;
}

interface PreviewResult {
  importId: string;
  filename: string;
  totalRows: number;
  validCount: number;
  warningCount: number;
  errorCount: number;
  createCount: number;
  updateCount: number;
  skipCount: number;
  canImport: boolean;
  blockingErrors: string[];
  warnings: string[];
  preview: Array<Record<string, unknown>>;
  errors: Array<Record<string, unknown>>;
}

interface ConfirmResult {
  importId: string;
  status: string;
  filename: string;
  totalRows: number;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  errorCount: number;
  warningCount: number;
  hasErrorReport: boolean;
}

const IGNORE = '__ignore__';
const SHAREABLE_PAIRS: Array<[string, string]> = [['title', 'description']];

function columnsMayShare(a: string, b: string): boolean {
  return SHAREABLE_PAIRS.some(
    ([x, y]) => (a === x && b === y) || (a === y && b === x),
  );
}

export const ProductImportModal: React.FC = () => {
  const { isImportModalOpen, setIsImportModalOpen, showToast, refreshAllData } = useApp();
  const { hasPermission } = usePermissions();
  const canUpdate = hasPermission('products.update');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>(1);
  const [fields, setFields] = useState<ImportField[]>([]);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [mapping, setMapping] = useState<Record<string, string | null>>({});
  const [confidence, setConfidence] = useState<Record<string, string>>({});
  const [strategy, setStrategy] = useState<DuplicateStrategy>('ignore');
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [report, setReport] = useState<ConfirmResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    if (!isImportModalOpen) return;
    api.getProductImportSchema()
      .then((schema) => setFields(schema.fields.map((f) => ({
        key: f.key,
        label: f.label,
        required: f.required,
        type: f.type,
      }))))
      .catch((err: Error) => showToast(err.message, 'error'));
  }, [isImportModalOpen, showToast]);

  const reset = () => {
    setStep(1);
    setParseResult(null);
    setMapping({});
    setConfidence({});
    setStrategy('ignore');
    setPreview(null);
    setReport(null);
    setBusy(false);
    setDragOver(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    setIsImportModalOpen(false);
    reset();
  };

  const usedColumns = useMemo(() => {
    const used = new Set<string>();
    Object.entries(mapping).forEach(([fieldKey, col]) => {
      if (!col || col === IGNORE) return;
      // Allow DESCRIPTION → title + description
      const shared = Object.entries(mapping).some(
        ([otherKey, otherCol]) =>
          otherKey !== fieldKey &&
          otherCol === col &&
          columnsMayShare(fieldKey, otherKey),
      );
      if (!shared || fieldKey === 'title') {
        used.add(col);
      }
    });
    return used;
  }, [mapping]);

  const mappingErrors = useMemo(() => {
    const errors: string[] = [];
    fields.filter((f) => f.required).forEach((f) => {
      const col = mapping[f.key];
      if (!col || col === IGNORE) {
        errors.push(`${f.label} est obligatoire.`);
      }
    });
    const seen: Record<string, string> = {};
    Object.entries(mapping).forEach(([fieldKey, col]) => {
      if (!col || col === IGNORE) return;
      if (seen[col] && !columnsMayShare(fieldKey, seen[col])) {
        errors.push(`La colonne « ${col} » est mappée plusieurs fois.`);
      } else if (!seen[col]) {
        seen[col] = fieldKey;
      }
    });
    return Array.from(new Set(errors));
  }, [fields, mapping]);

  const isClientFormat = useMemo(() => {
    if (!parseResult) return false;
    const norms = parseResult.headers.map((h) => h.trim().toLowerCase());
    const hasRef = norms.some((h) => h === 'reference' || h === 'référence' || h === 'ref');
    const hasDesc = norms.some((h) => h === 'description' || h === 'desc');
    const hasPrix = norms.some((h) => h === 'prix' || h === 'price');
    const hasImages = norms.some((h) => h === 'images' || h === 'image');
    return hasRef && hasDesc && hasPrix && hasImages && parseResult.headers.length <= 6;
  }, [parseResult]);

  const handleDownloadTemplate = async (format: 'xlsx' | 'csv') => {
    try {
      await api.downloadProductImportTemplate(format);
      showToast(`Modèle ${format.toUpperCase()} téléchargé`);
    } catch (err: any) {
      showToast(err.message || 'Téléchargement impossible', 'error');
    }
  };

  const processFile = async (uploaded: File) => {
    const ext = uploaded.name.split('.').pop()?.toLowerCase() || '';
    if (!['xlsx', 'xls', 'csv'].includes(ext)) {
      showToast('Formats acceptés : .xlsx, .xls, .csv', 'error');
      return;
    }
    if (uploaded.size > 25 * 1024 * 1024) {
      showToast('Fichier trop volumineux (max 25 Mo)', 'error');
      return;
    }

    setBusy(true);
    try {
      const result = await api.parseProductImport(uploaded);
      setParseResult(result);
      setMapping(result.suggestedMapping);
      setConfidence(result.mappingConfidence);
      setPreview(null);
      setStep(2);
      showToast(`${result.totalRows} lignes détectées — mappez les colonnes`);
    } catch (err: any) {
      showToast(err.message || 'Lecture du fichier impossible', 'error');
    } finally {
      setBusy(false);
    }
  };

  const setFieldMapping = (fieldKey: string, column: string) => {
    setMapping((prev) => {
      const next = {
        ...prev,
        [fieldKey]: column === '' ? null : column,
      };
      // Keep title ↔ description in sync when sharing DESCRIPTION
      if (
        column &&
        column !== IGNORE &&
        (fieldKey === 'title' || fieldKey === 'description')
      ) {
        const other = fieldKey === 'title' ? 'description' : 'title';
        const otherVal = prev[other];
        if (
          !otherVal ||
          otherVal === IGNORE ||
          otherVal === column ||
          columnsMayShare(fieldKey, other)
        ) {
          // If mapping title to DESCRIPTION, also map description
          const norm = column.trim().toLowerCase();
          if (fieldKey === 'title' && (norm === 'description' || norm === 'desc')) {
            next.description = column;
          }
        }
      }
      return next;
    });
    setPreview(null);
  };

  const runPreview = async () => {
    if (!parseResult || mappingErrors.length > 0) return;
    setBusy(true);
    try {
      const result = await api.previewProductImport(parseResult.importId, mapping, strategy);
      setPreview(result);
      setStep(3);
    } catch (err: any) {
      showToast(err.message || 'Validation impossible', 'error');
    } finally {
      setBusy(false);
    }
  };

  const runConfirm = async () => {
    if (!parseResult || !preview?.canImport) return;
    setBusy(true);
    try {
      const result = await api.confirmProductImport(parseResult.importId, mapping, strategy);
      setReport(result);
      setStep(4);
      await refreshAllData();
      showToast('Import terminé', 'success');
    } catch (err: any) {
      showToast(err.message || "Échec de l'import", 'error');
    } finally {
      setBusy(false);
    }
  };

  if (!isImportModalOpen) return null;

  const steps = [
    { id: 1 as Step, label: 'Importer' },
    { id: 2 as Step, label: 'Mapper' },
    { id: 3 as Step, label: 'Confirmer' },
  ];

  return (
    <div className="fixed inset-0 z-60 bg-[rgba(28,25,23,0.4)] backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-lg)] w-full max-w-5xl shadow-[var(--shadow-md)] overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-6 py-4 bg-[var(--color-bg-canvas)] border-b border-[var(--color-border)] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[var(--color-text)] flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-[var(--color-primary)]" />
              Importer le catalogue
            </h3>
            <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
              Fichier → mapping → confirmation
            </p>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-bg-subtle)] cursor-pointer rounded-[var(--radius-sm)]"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-[var(--color-border)] flex items-center gap-6 text-xs bg-[var(--color-bg-elevated)]">
          {steps.map((s) => {
            const active = step === s.id || (step === 4 && s.id === 3);
            const done = step > s.id || step === 4;
            return (
              <div
                key={s.id}
                className={`flex items-center gap-2 ${
                  active
                    ? 'text-[var(--color-primary)] font-semibold'
                    : done
                      ? 'text-[var(--color-success)]'
                      : 'text-[var(--color-text-muted)]'
                }`}
              >
                <div
                  className={`w-5 h-5 flex items-center justify-center text-[10px] rounded-full border ${
                    active
                      ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                      : done
                        ? 'bg-[var(--color-success-bg)] text-[var(--color-success)] border-emerald-200'
                        : 'bg-[var(--color-bg-subtle)] text-[var(--color-text-muted)] border-[var(--color-border)]'
                  }`}
                >
                  {done && !active ? '✓' : s.id}
                </div>
                <span className="hidden sm:inline uppercase text-[10px] tracking-wider">{s.label}</span>
              </div>
            );
          })}
        </div>

        <div className="p-6 flex-1 overflow-y-auto bg-[var(--color-bg-elevated)]">
          {step === 1 && (
            <div className="space-y-6 max-w-2xl mx-auto">
              <div className="text-center space-y-2">
                <h4 className="text-base font-medium text-[var(--color-text)]">Importer le fichier</h4>
                <p className="text-xs text-[var(--color-text-secondary)] font-light leading-relaxed">
                  Téléchargez le modèle officiel Divanya, ou importez le fichier client{' '}
                  <span className="text-[var(--color-text)] font-medium">REFERENCE · DESCRIPTION · PRIX · IMAGES</span>.
                  Les images embarquées Excel sont détectées automatiquement.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleDownloadTemplate('xlsx')}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-[var(--radius-md)] border border-[var(--color-primary-border)] text-[var(--color-primary)] text-xs hover:bg-[var(--color-primary-muted)] cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Télécharger le modèle (XLSX)
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadTemplate('csv')}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] text-[var(--color-text-secondary)] text-xs hover:bg-[var(--color-bg-subtle)] cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Télécharger le modèle (CSV)
                </button>
              </div>

              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  const dropped = e.dataTransfer.files[0];
                  if (dropped) void processFile(dropped);
                }}
                className={`rounded-[var(--radius-lg)] border border-dashed p-10 text-center transition-colors ${
                  dragOver
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary-muted)]'
                    : 'border-[var(--color-border-strong)] bg-[var(--color-bg-canvas)]'
                }`}
              >
                <Upload className="w-8 h-8 text-[var(--color-primary)] mx-auto mb-3" />
                <p className="text-sm text-[var(--color-text)] font-medium mb-1">Importer un fichier</p>
                <p className="text-[11px] text-[var(--color-text-muted)] mb-4">
                  .xlsx · .xls · .csv — max 25 Mo — images Excel embarquées supportées
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-5 py-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[var(--color-text-on-primary)] text-xs hover:bg-[var(--color-primary-hover)] disabled:opacity-50 cursor-pointer"
                >
                  {busy ? 'Analyse…' : 'Choisir un fichier'}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    const selected = e.target.files?.[0];
                    if (selected) void processFile(selected);
                  }}
                />
              </div>
            </div>
          )}

          {step === 2 && parseResult && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-base font-medium text-[var(--color-text)]">Mapper les colonnes</h4>
                  <p className="text-[11px] text-[var(--color-text-muted)] mt-1">
                    Fichier <span className="text-[var(--color-text)]">{parseResult.filename}</span>
                    {' — '}{parseResult.totalRows} lignes — {parseResult.headers.length} colonnes
                  </p>
                </div>
                {isClientFormat && (
                  <span className="text-[10px] px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--color-primary-muted)] text-[var(--color-primary)] border border-[var(--color-primary-border)]">
                    Format client détecté
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2 text-[10px]">
                {parseResult.headers.map((h) => (
                  <span
                    key={h}
                    className="px-2 py-1 rounded-[var(--radius-sm)] border border-[var(--color-border)] text-[var(--color-text-secondary)] bg-[var(--color-bg-canvas)]"
                  >
                    {h}
                  </span>
                ))}
              </div>

              <div className="border border-[var(--color-border)] rounded-[var(--radius-md)] divide-y divide-[var(--color-border)] overflow-hidden">
                {fields.map((field) => {
                  const conf = confidence[field.key] || 'none';
                  const value = mapping[field.key] ?? '';
                  return (
                    <div
                      key={field.key}
                      className="grid grid-cols-1 md:grid-cols-[1fr_1.2fr_auto] gap-3 items-center px-4 py-3 bg-[var(--color-bg-elevated)]"
                    >
                      <div>
                        <div className="text-xs text-[var(--color-text)] flex items-center gap-2">
                          {field.label}
                          {field.required ? (
                            <span className="text-[9px] text-[var(--color-danger)]">Requis</span>
                          ) : (
                            <span className="text-[9px] text-[var(--color-text-muted)]">Optionnel</span>
                          )}
                        </div>
                        <div className="text-[10px] text-[var(--color-text-muted)] font-mono mt-0.5">{field.key}</div>
                      </div>
                      <select
                        value={value ?? ''}
                        onChange={(e) => setFieldMapping(field.key, e.target.value)}
                        className="w-full bg-[var(--color-bg-canvas)] border border-[var(--color-border)] rounded-[var(--radius-sm)] text-xs text-[var(--color-text)] px-3 py-2 focus:outline-none focus:border-[var(--color-primary)]"
                      >
                        <option value="">— Non mappé —</option>
                        <option value={IGNORE}>Ne pas importer ce champ</option>
                        {parseResult.headers.map((header) => {
                          const taken = usedColumns.has(header) && mapping[field.key] !== header
                            && !(mapping[field.key] !== header && Object.entries(mapping).some(
                              ([k, c]) => c === header && columnsMayShare(field.key, k),
                            ));
                          const canReuse = Object.entries(mapping).some(
                            ([k, c]) => c === header && columnsMayShare(field.key, k),
                          );
                          return (
                            <option key={header} value={header} disabled={taken && !canReuse}>
                              {header}{taken && !canReuse ? ' (déjà utilisée)' : ''}
                            </option>
                          );
                        })}
                      </select>
                      <div className="text-[10px]">
                        {conf === 'high' && <span className="text-[var(--color-success)]">Auto</span>}
                        {conf === 'medium' && <span className="text-[var(--color-warning)]">Probable</span>}
                        {(conf === 'none' || !conf) && !value && <span className="text-[var(--color-text-muted)]">Non mappé</span>}
                        {value && value !== IGNORE && conf === 'none' && <span className="text-[var(--color-text-secondary)]">Manuel</span>}
                        {value === IGNORE && <span className="text-[var(--color-text-muted)]">Ignoré</span>}
                      </div>
                    </div>
                  );
                })}
              </div>

              {mappingErrors.length > 0 && (
                <div className="rounded-[var(--radius-md)] border border-rose-200 bg-[var(--color-danger-bg)] px-4 py-3 space-y-1">
                  {mappingErrors.map((err) => (
                    <p key={err} className="text-xs text-[var(--color-danger)] flex items-center gap-2">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {err}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 3 && preview && parseResult && (
            <div className="space-y-5">
              <div>
                <h4 className="text-base font-medium text-[var(--color-text)]">Confirmer l&apos;import</h4>
                <p className="text-[11px] text-[var(--color-text-muted)] mt-1">
                  Vérifiez le résumé, les images détectées, puis confirmez.
                </p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
                <SummaryStat label="Lignes" value={preview.totalRows} />
                <SummaryStat label="Valides" value={preview.validCount} tone="ok" />
                <SummaryStat label="Avertissements" value={preview.warningCount} tone="warn" />
                <SummaryStat label="Erreurs" value={preview.errorCount} tone="err" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px]">
                <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 py-3 bg-[var(--color-bg-canvas)]">
                  <div className="text-[var(--color-text-muted)] text-[10px] mb-1">Fichier</div>
                  <div className="text-[var(--color-text)]">{parseResult.filename}</div>
                </div>
                <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 py-3 bg-[var(--color-bg-canvas)]">
                  <div className="text-[var(--color-text-muted)] text-[10px] mb-1">Créations / MàJ / Ignorés</div>
                  <div className="text-[var(--color-text)]">
                    {preview.createCount} — {preview.updateCount} — {preview.skipCount}
                  </div>
                </div>
                <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 py-3 bg-[var(--color-bg-canvas)]">
                  <div className="text-[var(--color-text-muted)] text-[10px] mb-2">Doublons (référence)</div>
                  <select
                    value={strategy}
                    onChange={(e) => {
                      const next = e.target.value as DuplicateStrategy;
                      setStrategy(next);
                      setBusy(true);
                      api.previewProductImport(parseResult.importId, mapping, next)
                        .then(setPreview)
                        .catch((err: Error) => showToast(err.message, 'error'))
                        .finally(() => setBusy(false));
                    }}
                    className="w-full bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-[var(--radius-sm)] text-xs text-[var(--color-text)] px-2 py-1.5"
                  >
                    <option value="ignore">Ignorer les existants (défaut)</option>
                    <option value="update" disabled={!canUpdate}>
                      Mettre à jour{!canUpdate ? ' (permission requise)' : ''}
                    </option>
                    <option value="abort">Arrêter si doublon</option>
                  </select>
                </div>
              </div>

              {preview.blockingErrors.length > 0 && (
                <div className="rounded-[var(--radius-md)] border border-rose-200 bg-[var(--color-danger-bg)] px-4 py-3 space-y-1">
                  {preview.blockingErrors.map((err) => (
                    <p key={err} className="text-xs text-[var(--color-danger)] flex items-center gap-2">
                      <AlertCircle className="w-3.5 h-3.5" /> {err}
                    </p>
                  ))}
                </div>
              )}

              {preview.warnings.slice(0, 5).map((w) => (
                <p key={w} className="text-[11px] text-[var(--color-warning)] flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" /> {w}
                </p>
              ))}

              <div>
                <div className="text-[10px] text-[var(--color-text-muted)] mb-2 uppercase tracking-wider">
                  Aperçu — 10 premières lignes
                </div>
                <div className="overflow-x-auto border border-[var(--color-border)] rounded-[var(--radius-md)]">
                  <table className="w-full text-[11px]">
                    <thead className="bg-[var(--color-bg-canvas)] text-[var(--color-text-muted)]">
                      <tr>
                        <th className="px-3 py-2.5 text-left font-medium">REFERENCE</th>
                        <th className="px-3 py-2.5 text-left font-medium">DESCRIPTION</th>
                        <th className="px-3 py-2.5 text-right font-medium">PRIX</th>
                        <th className="px-3 py-2.5 text-left font-medium">IMAGE</th>
                        <th className="px-3 py-2.5 text-left font-medium">STATUS</th>
                        <th className="px-3 py-2.5 text-left font-medium">ERRORS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.preview.map((row) => {
                        const hasImage = Boolean(row.hasImage ?? row.image);
                        const rowWarnings = Array.isArray(row.warnings) ? row.warnings as string[] : [];
                        const status = String(row.status ?? row.action ?? 'Ready');
                        const statusTone =
                          status === 'Ready'
                            ? 'text-[var(--color-success)] bg-[var(--color-success-bg)]'
                            : status === 'Warning' || status === 'Update'
                              ? 'text-[var(--color-warning)] bg-[var(--color-warning-bg)]'
                              : status === 'Skip'
                                ? 'text-[var(--color-text-muted)] bg-[var(--color-bg-subtle)]'
                                : 'text-[var(--color-danger)] bg-[var(--color-danger-bg)]';
                        const price = row.sellingPriceHT ?? row.sellingPriceTTC ?? '';
                        return (
                          <tr key={String(row.row)} className="border-t border-[var(--color-border)] text-[var(--color-text)]">
                            <td className="px-3 py-2.5 font-mono text-[var(--color-text-secondary)]">
                              {String(row.reference ?? '')}
                            </td>
                            <td className="px-3 py-2.5">
                              {String(row.title ?? row.description ?? '')}
                            </td>
                            <td className="px-3 py-2.5 text-right tabular-nums">
                              {price !== '' && price != null ? `${price} DH` : '—'}
                            </td>
                            <td className="px-3 py-2.5">
                              {hasImage && row.image ? (
                                <img
                                  src={String(row.image)}
                                  alt=""
                                  className="h-9 w-9 object-cover rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg-subtle)]"
                                  onError={event => {
                                    event.currentTarget.style.display = 'none';
                                    const fallback = event.currentTarget.nextElementSibling;
                                    if (fallback instanceof HTMLElement) {
                                      fallback.style.display = 'inline';
                                    }
                                  }}
                                />
                              ) : null}
                              <span
                                className="text-[var(--color-text-muted)]"
                                style={{ display: hasImage && row.image ? 'none' : 'inline' }}
                              >
                                No image
                              </span>
                            </td>
                            <td className="px-3 py-2.5">
                              <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-medium ${statusTone}`}>
                                {status}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-[var(--color-warning)] max-w-[180px]">
                              {rowWarnings.length > 0
                                ? rowWarnings.slice(0, 2).join(' · ')
                                : <span className="text-[var(--color-text-muted)]">—</span>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {preview.errors.length > 0 && (
                <div className="border border-[var(--color-border)] rounded-[var(--radius-md)] max-h-40 overflow-y-auto bg-[var(--color-danger-bg)]/40">
                  {preview.errors.slice(0, 20).map((err, idx) => (
                    <div
                      key={`${err.row}-${idx}`}
                      className="px-3 py-2 text-[11px] text-[var(--color-danger)] border-b border-rose-100 last:border-0"
                    >
                      Ligne {String(err.row)} · {String(err.reference)} · {String(err.field ?? '')} — {String(err.error)}
                      {err.value != null ? ` (« ${String(err.value)} »)` : ''}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 4 && report && (
            <div className="space-y-6 max-w-lg mx-auto text-center py-4">
              <CheckCircle2 className="w-12 h-12 text-[var(--color-success)] mx-auto" />
              <div>
                <h4 className="text-lg font-medium text-[var(--color-text)] mb-2">Import terminé</h4>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {report.totalRows} lignes traitées — {report.filename}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-left">
                <ResultLine tone="ok" label="produits créés" value={report.createdCount} />
                <ResultLine tone="info" label="produits mis à jour" value={report.updatedCount} />
                <ResultLine tone="muted" label="produits ignorés" value={report.skippedCount} />
                <ResultLine tone="err" label="erreurs" value={report.errorCount} />
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-5 py-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[var(--color-text-on-primary)] text-xs hover:bg-[var(--color-primary-hover)] cursor-pointer"
                >
                  Voir les produits
                </button>
                {report.hasErrorReport && (
                  <button
                    type="button"
                    onClick={() => api.downloadProductImportErrors(report.importId).catch((e: Error) => showToast(e.message, 'error'))}
                    className="px-5 py-2 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] text-[var(--color-text-secondary)] text-xs hover:bg-[var(--color-bg-subtle)] cursor-pointer"
                  >
                    Télécharger le rapport
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {step !== 4 && (
          <div className="px-6 py-4 border-t border-[var(--color-border)] bg-[var(--color-bg-canvas)] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                if (step === 1) handleClose();
                else if (step === 2) setStep(1);
                else if (step === 3) setStep(2);
              }}
              className="px-4 py-2 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)] flex items-center gap-2 cursor-pointer rounded-[var(--radius-sm)]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {step === 1 ? 'Annuler' : 'Retour'}
            </button>

            <div className="flex items-center gap-2">
              {step === 2 && (
                <button
                  type="button"
                  disabled={busy || mappingErrors.length > 0}
                  onClick={() => void runPreview()}
                  className="px-5 py-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[var(--color-text-on-primary)] text-xs hover:bg-[var(--color-primary-hover)] disabled:opacity-40 flex items-center gap-2 cursor-pointer"
                >
                  Continuer
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
              {step === 3 && (
                <button
                  type="button"
                  disabled={busy || !preview?.canImport}
                  onClick={() => void runConfirm()}
                  className="px-5 py-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[var(--color-text-on-primary)] text-xs hover:bg-[var(--color-primary-hover)] disabled:opacity-40 cursor-pointer"
                >
                  {busy ? 'Import…' : "Confirmer l'import"}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const SummaryStat: React.FC<{ label: string; value: number; tone?: 'ok' | 'warn' | 'err' }> = ({ label, value, tone }) => {
  const color =
    tone === 'ok'
      ? 'text-[var(--color-success)]'
      : tone === 'warn'
        ? 'text-[var(--color-warning)]'
        : tone === 'err'
          ? 'text-[var(--color-danger)]'
          : 'text-[var(--color-text)]';
  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-canvas)] px-3 py-3">
      <div className={`text-lg font-medium ${color}`}>{value}</div>
      <div className="text-[10px] text-[var(--color-text-muted)]">{label}</div>
    </div>
  );
};

const ResultLine: React.FC<{ label: string; value: number; tone: 'ok' | 'info' | 'muted' | 'err' }> = ({ label, value, tone }) => {
  const mark = tone === 'ok' ? '✓' : tone === 'info' ? '↻' : tone === 'err' ? '✕' : '⊘';
  const color =
    tone === 'ok'
      ? 'text-[var(--color-success)]'
      : tone === 'info'
        ? 'text-[var(--color-primary)]'
        : tone === 'err'
          ? 'text-[var(--color-danger)]'
          : 'text-[var(--color-text-muted)]';
  return (
    <div className={`rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-canvas)] px-4 py-3 ${color}`}>
      <span className="mr-2">{mark}</span>
      <span className="text-[var(--color-text)]">{value}</span>{' '}
      <span className="text-[var(--color-text-muted)] text-xs">{label}</span>
    </div>
  );
};
