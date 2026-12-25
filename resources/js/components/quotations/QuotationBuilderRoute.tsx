import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { QuotationBuilderView } from './QuotationBuilderView';
import { api } from '../../services/api';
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
  const { quotations, editingQuotation, prepareBuilder, syncQuotations, isLoading } = useApp();
  // Devis relu sur le serveur avant d'ouvrir le formulaire (la liste affichée peut dater).
  const [freshId, setFreshId] = useState<string | null>(null);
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

  const matchedId = mode === 'create' ? null : matched?.id ?? null;
  const justSaved = Boolean((location.state as { restoreStep?: number } | null)?.restoreStep);

  useEffect(() => {
    if (!matchedId) {
      setFreshId(null);
      return;
    }
    if (justSaved) {
      setFreshId(matchedId);
      return;
    }
    let cancelled = false;
    api
      .getQuotation(matchedId)
      .then(fresh => {
        if (cancelled) return;
        syncQuotations([fresh]);
        prepareBuilder(fresh);
      })
      .catch(() => {
        /* hors ligne : on garde la version déjà chargée */
      })
      .finally(() => {
        if (!cancelled) setFreshId(matchedId);
      });
    return () => {
      cancelled = true;
    };
  }, [matchedId, justSaved, prepareBuilder, syncQuotations]);

  // Le formulaire copie le devis à son ouverture : on attend d'avoir le bon.
  const formReady =
    mode === 'create'
      ? !editingQuotation?.id
      : !matchedId || (freshId === matchedId && editingQuotation?.id === matchedId);

  if (!ready || isLoading || !formReady) {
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

  // « key » : passer d'un devis à un autre repart d'un formulaire neuf.
  return <QuotationBuilderView key={matchedId ?? 'nouveau'} />;
};
