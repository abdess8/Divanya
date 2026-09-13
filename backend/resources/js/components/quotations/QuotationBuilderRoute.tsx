import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { QuotationBuilderView } from './QuotationBuilderView';
import { paths } from '../../routing/paths';

type BuilderMode = 'create' | 'show' | 'edit';

interface QuotationBuilderRouteProps {
  mode: BuilderMode;
}

/**
 * Resolves /devis/nouveau and /devis/:reference[/edit] into the existing builder UI.
 */
export const QuotationBuilderRoute: React.FC<QuotationBuilderRouteProps> = ({ mode }) => {
  const { reference: rawReference } = useParams<{ reference?: string }>();
  const reference = rawReference ? decodeURIComponent(rawReference) : undefined;
  const location = useLocation();
  const { quotations, editingQuotation, prepareBuilder, isLoading } = useApp();
  const [ready, setReady] = useState(false);

  const matched = useMemo(() => {
    if (!reference) return null;
    return quotations.find(q => q.quotationNumber === reference) ?? null;
  }, [quotations, reference]);

  useEffect(() => {
    let cancelled = false;

    if (mode === 'create') {
      const keepPrefill =
        Boolean((location.state as { prefill?: boolean } | null)?.prefill) &&
        editingQuotation !== null &&
        !editingQuotation.id;
      if (!keepPrefill) {
        prepareBuilder(null);
      }
      if (!cancelled) setReady(true);
      return () => {
        cancelled = true;
      };
    }

    if (matched) {
      prepareBuilder(matched);
      if (!cancelled) setReady(true);
      return () => {
        cancelled = true;
      };
    }

    if (!isLoading) {
      if (!cancelled) setReady(true);
    }

    return () => {
      cancelled = true;
    };
  }, [mode, matched, isLoading, prepareBuilder, location.state, location.key]);

  if (!ready || isLoading) {
    return (
      <div className="flex h-full min-h-[40vh] items-center justify-center text-xs font-medium text-[var(--color-text-muted)]">
        Chargement du devis…
      </div>
    );
  }

  if (mode !== 'create' && !matched) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="text-lg font-semibold text-[var(--color-text)]">Devis introuvable</h1>
        <p className="text-xs text-[var(--color-text-muted)]">
          Aucun devis ne correspond à la référence « {reference} ».
        </p>
        <Link to={paths.quotations} className="btn-gold-cta mt-2 px-4 py-2 text-xs">
          Retour aux devis
        </Link>
      </div>
    );
  }

  return <QuotationBuilderView />;
};
