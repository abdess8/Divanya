import React, { useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useStockFeed } from '../../hooks/useStockFeed';
import { SheetStockBadge } from '../products/SheetStockBadge';
import { usePermissions } from '../../hooks/usePermissions';

/** Remise maximum (%, sur le TTC) pour les commerciaux — même valeur que côté serveur. */
const COMMERCIAL_MAX_DISCOUNT = 20;
import { Product, Customer, QuotationItem, Quotation, QuotationVisualMode } from '../../types';
import { formatMAD, formatDateFR } from '../../lib/formatters';
import {
  calculateQuotationItem,
  calculateQuotationTotals,
  getProductSellingPriceTTC,
  normalizeQuotationItem,
} from '../../lib/quotationTotals';
import { Quotation3PageDocument } from './Quotation3PageDocument';
import { FitToWidth } from './FitToWidth';
import { paths } from '../../routing/paths';
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash2,
  Search,
  Eye,
  Check,
  Building,
  Calendar,
  MapPin,
  User,
  CheckCircle2,
  Download,
  FileText,
  CreditCard,
  Truck,
  Sparkles,
  Edit3,
  Layers,
  Clock,
  ShieldCheck,
  X,
  Copy,
  Save,
} from 'lucide-react';
import {
  downloadQuotationPdf,
  isPersistedQuotation,
  openQuotationPdfPreview,
} from '../../lib/quotationPdf';
import { WhatsAppButton } from '../ui';

export const QuotationBuilderView: React.FC = () => {
  const {
    customers,
    products,
    editingQuotation,
    closeBuilder,
    createQuotation,
    updateQuotation,
    createCustomer,
    openPreview,
    companySettings,
    currentUser,
    showToast,
    prepareBuilder,
    shareQuotationWhatsApp,
  } = useApp();
  // Les commerciaux ne modifient pas le prix d'un article du catalogue (seule la remise % reste libre).
  const canEditCatalogPrice = usePermissions().hasPermission('products.update');
  const sheetStock = useStockFeed();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as { restoreStep?: number } | null;

  // Workflow steps: 1: Client, 2: Articles, 3: Livraison & Conditions, 4: Aperçu
  const [currentStep, setCurrentStep] = useState<number>(locationState?.restoreStep || 1);
  const [pdfBusy, setPdfBusy] = useState<'preview' | 'download' | 'share' | null>(null);
  const [saveBusy, setSaveBusy] = useState(false);

  // Saved quotation object for step 4
  const [lastSavedQuotation, setLastSavedQuotation] = useState<Quotation | null>(editingQuotation || null);

  // Form State - Step 1
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(
    editingQuotation?.customerId || ''
  );
  const [projectTitle, setProjectTitle] = useState<string>(
    editingQuotation?.projectTitle || "Aménagement d'Intérieur de Prestige"
  );
  const [deliveryLocation, setDeliveryLocation] = useState<string>(
    editingQuotation?.deliveryLocation || 'Casablanca, Maroc'
  );
  const [commercialName, setCommercialName] = useState<string>(
    editingQuotation?.commercialName || currentUser?.name || 'Direction Commerciale'
  );

  // Quick New Customer Modal State
  const [showNewCustomerModal, setShowNewCustomerModal] = useState<boolean>(false);
  const [newCustomerForm, setNewCustomerForm] = useState<Partial<Customer>>({
    companyName: '',
    contactName: '',
    phone: '',
    email: '',
    address: '',
    city: 'Casablanca',
    ice: '',
  });

  const vatRate = companySettings.defaultVat ?? 0.20;

  // Normalize legacy HT lines (+ bake former global discount into line remise when editing)
  const seedItemsFromQuotation = (quote: Quotation | null | undefined): QuotationItem[] => {
    if (!quote?.items?.length) return [];
    const legacyGlobalDiscount = Number(quote.discountPercent ?? 0);
    return quote.items.map(raw => {
      const base = normalizeQuotationItem(raw, quote.vatRate ?? vatRate);
      const hasOwnLineDiscount = Number(raw.discountPercent ?? 0) > 0;
      // Legacy quotes used a quotation-level discount; map it onto lines once for editing.
      if (legacyGlobalDiscount > 0 && !hasOwnLineDiscount) {
        return normalizeQuotationItem(
          { ...base, discountPercent: legacyGlobalDiscount },
          quote.vatRate ?? vatRate
        );
      }
      return base;
    });
  };

  // Form State - Step 2: Line items
  const [items, setItems] = useState<QuotationItem[]>(
    () => seedItemsFromQuotation(editingQuotation)
  );

  // Catalog picker search & filter
  const [catalogSearch, setCatalogSearch] = useState<string>('');
  const [catalogCategory, setCatalogCategory] = useState<string>('Tous');

  // Form State - Step 3: Delivery & Conditions
  const [deliveryIncluded, setDeliveryIncluded] = useState<boolean>(
    editingQuotation?.deliveryIncluded !== undefined ? Boolean(editingQuotation.deliveryIncluded) : true
  );
  const [deliveryFee, setDeliveryFee] = useState<number>(
    editingQuotation?.deliveryFee !== undefined ? Number(editingQuotation.deliveryFee) : 0
  );
  const [depositPercentage, setDepositPercentage] = useState<number>(
    editingQuotation?.depositPercentage || companySettings.defaultDepositPercentage || 50
  );
  const [paymentTerms, setPaymentTerms] = useState<string>(
    editingQuotation?.paymentTerms || companySettings.defaultPaymentTerms || '50% à la commande, solde à la livraison'
  );
  const [deliveryDelay, setDeliveryDelay] = useState<string>(
    editingQuotation?.deliveryDelay || companySettings.defaultDeliveryTerms || 'Selon disponibilité'
  );
  const [validityDays, setValidityDays] = useState<number>(
    editingQuotation?.validityDays || companySettings.quotationValidity || 30
  );
  const [specialNotes, setSpecialNotes] = useState<string>(
    editingQuotation?.notes || ''
  );
  const [visualMode] = useState<QuotationVisualMode>('luxury');

  // Derived financial calculations (TTC-first, per-line discount)
  const financials = calculateQuotationTotals(items, {
    deliveryFee,
    deliveryIncluded,
    vatRate,
    depositPercentage,
  });
  const {
    productsTotalTTC,
    deliveryTTC: effectiveDeliveryFee,
    vatAmount,
    totalHT,
    totalTTC,
    depositAmountTTC,
    balanceDueTTC,
  } = financials;

  // Le client du devis est toujours proposé, même s'il n'est pas encore dans la liste chargée.
  // Jamais de client « par défaut » : un devis ne doit pas pouvoir partir au nom d'un autre.
  const quoteCustomer = editingQuotation?.customer;
  const customerOptions = useMemo(
    () =>
      quoteCustomer?.id && !customers.some(c => c.id === quoteCustomer.id)
        ? [quoteCustomer, ...customers]
        : customers,
    [customers, quoteCustomer],
  );
  const currentCustomer = customerOptions.find(c => c.id === selectedCustomerId);

  // Contenu du formulaire au dernier enregistrement, pour savoir si l'aperçu est à jour.
  const formSnapshot = JSON.stringify([
    selectedCustomerId, projectTitle, deliveryLocation, commercialName, items, deliveryIncluded,
    deliveryFee, depositPercentage, paymentTerms, deliveryDelay, validityDays, specialNotes,
  ]);
  const savedSnapshot = useRef(formSnapshot);

  // Quick Client Creation
  const handleCreateCustomerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomerForm.companyName && !newCustomerForm.contactName) {
      showToast('Veuillez renseigner le nom du client ou de la société', 'error');
      return;
    }
    try {
      const created = await createCustomer({
        companyName: newCustomerForm.companyName || newCustomerForm.contactName || 'Client Privé',
        contactName: newCustomerForm.contactName || newCustomerForm.companyName || 'Contact',
        phone: newCustomerForm.phone.trim() || '-',
        email: newCustomerForm.email.trim() || '-',
        address: newCustomerForm.address || 'Casablanca',
        city: newCustomerForm.city || 'Casablanca',
        ice: newCustomerForm.ice || '',
      });
      setSelectedCustomerId(created.id);
      setShowNewCustomerModal(false);
      showToast(`Client ${created.companyName} créé et sélectionné !`);
    } catch (err: any) {
      showToast(err.message || 'Erreur lors de la création du client', 'error');
    }
  };

  // Add product from showroom catalog
  const handleAddProduct = (prod: Product) => {
    const existingIndex = items.findIndex(i => i.productId === prod.id);
    if (existingIndex > -1) {
      const updated = [...items];
      const current = updated[existingIndex];
      const calc = calculateQuotationItem({
        quantity: current.quantity + 1,
        unitPriceTTC: current.unitPriceTTC,
        discountPercent: current.discountPercent,
      }, vatRate);
      updated[existingIndex] = { ...current, ...calc };
      setItems(updated);
      showToast(`Quantité augmentée pour ${prod.title}`);
    } else {
      const calc = calculateQuotationItem({
        quantity: 1,
        unitPriceTTC: getProductSellingPriceTTC(prod, vatRate),
        discountPercent: 0,
      }, vatRate);
      const newItem: QuotationItem = {
        id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        productId: prod.id,
        reference: prod.reference,
        title: prod.title,
        description: prod.description,
        image: prod.image,
        unit: prod.unit || 'Pièce',
        dimensions: prod.dimensions || 'Sur mesure',
        ...calc,
      };
      setItems([...items, newItem]);
      showToast(`${prod.title} ajouté au devis`);
    }
  };

  // Add custom line item
  const handleAddCustomItem = () => {
    const calc = calculateQuotationItem({
      quantity: 1,
      unitPriceTTC: 5000,
      discountPercent: 0,
    }, vatRate);
    const customItem: QuotationItem = {
      id: `custom-${Date.now()}`,
      productId: undefined,
      reference: `DIV-SUR-${Math.floor(100 + Math.random() * 900)}`,
      title: 'Mobilier Agencement Sur-Mesure',
      description: 'Fabrication artisanale sur commande selon cahier des charges et finitions choisies.',
      image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&q=80',
      unit: 'Ensemble',
      dimensions: 'L 200 × P 90 × H 75 cm',
      ...calc,
    };
    setItems([...items, customItem]);
    showToast('Nouvelle ligne sur-mesure ajoutée');
  };

  const handleUpdateItem = (index: number, updates: Partial<QuotationItem>) => {
    const updated = [...items];
    const current = updated[index];
    const merged = { ...current, ...updates };
    const calc = calculateQuotationItem({
      quantity: merged.quantity,
      unitPriceTTC: merged.unitPriceTTC,
      discountPercent: merged.discountPercent,
      unitPriceHT: merged.unitPriceHT,
    }, vatRate);
    updated[index] = { ...merged, ...calc };
    setItems(updated);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  // Save Quotation
  const handleSave = async (
    silent: boolean = false,
    options?: { restoreStep?: number }
  ): Promise<Quotation | null> => {
    if (saveBusy) return null;

    const customer = currentCustomer;
    if (!customer) {
      setCurrentStep(1);
      showToast('Veuillez sélectionner un client', 'error');
      return null;
    }
    if (items.length === 0) {
      showToast('Veuillez ajouter au moins un produit au devis', 'error');
      return null;
    }

    const normalizedItems = items.map(item => normalizeQuotationItem(item, vatRate));
    const totals = calculateQuotationTotals(normalizedItems, {
      deliveryFee,
      deliveryIncluded,
      vatRate,
      depositPercentage,
    });

    const quoteData = {
      customerId: customer.id,
      customer,
      commercialName,
      projectTitle,
      deliveryLocation,
      validityDays,
      deliveryDelay,
      paymentTerms,
      notes: specialNotes,
      deliveryFee: Number(deliveryFee) || 0,
      deliveryIncluded,
      depositPercentage,
      discountPercent: 0,
      discountAmount: 0,
      items: normalizedItems,
      productsTotalTTC: totals.productsTotalTTC,
      totalHT: totals.totalHT,
      vatRate,
      vatAmount: totals.vatAmount,
      totalTTC: totals.totalTTC,
      status: editingQuotation?.status || 'Brouillon',
      visualMode,
    };

    setSaveBusy(true);
    try {
      let savedQuote: Quotation;
      if (editingQuotation && editingQuotation.id) {
        savedQuote = await updateQuotation(editingQuotation.id, quoteData);
      } else {
        savedQuote = await createQuotation(quoteData);
        prepareBuilder(savedQuote);
        if (silent) {
          navigate(paths.quotationEdit(savedQuote.quotationNumber), {
            replace: true,
            state: { restoreStep: options?.restoreStep ?? currentStep },
          });
        }
      }

      setLastSavedQuotation(savedQuote);
      savedSnapshot.current = formSnapshot;

      if (!silent) {
        showToast('Devis sauvegardé.');
        navigate(paths.quotations);
      }

      return savedQuote;
    } catch (e: any) {
      showToast(
        e.message ||
          'Impossible de sauvegarder le devis. Veuillez vérifier les informations saisies.',
        'error',
      );
      return null;
    } finally {
      setSaveBusy(false);
    }
  };

  const handleGoToStep4 = async () => {
    // Rien n'a changé depuis l'enregistrement : l'aperçu est déjà le bon.
    if (lastSavedQuotation?.id && savedSnapshot.current === formSnapshot) {
      setCurrentStep(4);
      return;
    }
    const saved = await handleSave(true, { restoreStep: 4 });
    if (saved) {
      setCurrentStep(4);
    }
  };

  // Generate a live preview quotation object for Step 4
  const previewQuotation: Quotation = lastSavedQuotation || {
    id: editingQuotation?.id || 'new-quotation',
    quotationNumber: editingQuotation?.quotationNumber || 'DEV-2026-0009',
    customerId: currentCustomer?.id || '',
    customer: currentCustomer as Customer,
    commercialId: currentUser?.id || editingQuotation?.commercialId || 'usr-1',
    commercialName,
    projectTitle,
    deliveryLocation,
    date: editingQuotation?.date || new Date().toISOString().split('T')[0],
    validityDays,
    deliveryDelay,
    paymentTerms,
    notes: specialNotes,
    deliveryFee: Number(deliveryFee) || 0,
    deliveryIncluded,
    depositPercentage,
    discountPercent: 0,
    discountAmount: 0,
    items: items.map(item => normalizeQuotationItem(item, vatRate)),
    productsTotalTTC,
    totalHT,
    vatRate,
    vatAmount,
    totalTTC,
    status: editingQuotation?.status || 'Brouillon',
    createdAt: editingQuotation?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    publicToken: editingQuotation?.publicToken || 'prestige-token-preview',
    publicLinkEnabled: true,
    visualMode,
  };

  // Filter catalog items
  const filteredCatalog = products.filter(p => {
    const matchCat = catalogCategory === 'Tous' || p.category === catalogCategory;
    const matchSearch =
      p.title.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      p.reference.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      (p.material || '').toLowerCase().includes(catalogSearch.toLowerCase());
    return matchCat && matchSearch;
  });

  const categories = ['Tous', 'Salon', 'Salle à manger', 'Chambre & Suite', 'Luminaires & Déco', 'Bureau & Prestige'];

  const stepsList = [
    { number: 1, label: '01 — CLIENT', shortLabel: 'Client' },
    { number: 2, label: '02 — ARTICLES', shortLabel: 'Articles' },
    { number: 3, label: '03 — LIVRAISON & CONDITIONS', shortLabel: 'Livraison' },
    { number: 4, label: '04 — APERÇU', shortLabel: 'Aperçu' },
  ];

  return (
    <div className="h-full w-full bg-[#050505] text-white flex flex-col overflow-y-auto">
      {/* Top Header Bar */}
      <div className="no-print bg-[#0a0a0a] border-b border-zinc-800 px-6 sm:px-10 py-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sticky top-0 z-40 shadow-xl shrink-0">
        <div className="flex items-center gap-4 min-w-0">
          <button
            onClick={closeBuilder}
            className="p-2 border border-zinc-800 rounded-none text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors cursor-pointer shrink-0"
            title="Quitter le concepteur"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            {currentStep === 4 ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300/90 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    Proposition Commerciale Prête
                  </span>
                  <span className="font-mono text-xs font-bold text-[#C9A227] bg-[#C9A227]/10 border border-[#C9A227]/30 px-2 py-0.5">
                    {previewQuotation.quotationNumber}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 font-light mt-1 truncate">
                  Format A4 Prestige • Prêt pour signature client
                </p>
              </>
            ) : (
              <>
                <h2 className="text-sm sm:text-base font-light text-white tracking-wide uppercase flex flex-wrap items-center gap-2">
                  <span>{editingQuotation?.id ? `Modifier ${editingQuotation.quotationNumber}` : 'Nouveau Devis Commercial'}</span>
                  <span className="text-[10px] font-mono tracking-wider uppercase text-[#C9A227] bg-[#C9A227]/10 px-2 py-0.5 border border-[#C9A227]/30">
                    A4 Prestige
                  </span>
                </h2>
                <p className="text-xs text-zinc-400 font-light">
                  GROUPE DIVANYA LUXURY • Showroom Casablanca
                </p>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto justify-end">
          <button
            onClick={() => handleSave(false)}
            disabled={saveBusy}
            className="py-2 px-4 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white text-xs font-semibold uppercase tracking-wider rounded-none border border-zinc-800 transition-colors cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {saveBusy ? 'Sauvegarde...' : 'Sauvegarder'}
          </button>
          <button
            onClick={async () => {
              if (currentStep !== 4) {
                await handleGoToStep4();
                return;
              }
              if (!isPersistedQuotation(previewQuotation)) {
                showToast('Enregistrez le devis avant l’aperçu PDF.', 'error');
                return;
              }
              try {
                setPdfBusy('preview');
                const win = openQuotationPdfPreview(previewQuotation);
                if (!win) {
                  showToast('Autorisez les pop-ups pour ouvrir l’aperçu PDF.', 'error');
                }
              } catch {
                showToast('Impossible de générer le devis. Veuillez réessayer.', 'error');
              } finally {
                setPdfBusy(null);
              }
            }}
            disabled={saveBusy || pdfBusy !== null}
            className="py-2 px-4 bg-[#C9A227] hover:bg-white text-black text-xs font-bold uppercase tracking-widest rounded-none shadow-none flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
          >
            <Eye className="w-3.5 h-3.5 text-black stroke-[2.5]" />
            <span>{pdfBusy === 'preview' ? 'Ouverture...' : 'Aperçu Devis'}</span>
          </button>

          {currentStep === 4 && (
            <>
              {/* <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="py-2 px-3.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-white text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#C9A227]" />
                <span>Modifier</span>
              </button> */}
              <button
                type="button"
                disabled={pdfBusy !== null}
                onClick={async () => {
                  if (!isPersistedQuotation(previewQuotation)) {
                    showToast('Enregistrez le devis avant le téléchargement.', 'error');
                    return;
                  }
                  try {
                    setPdfBusy('download');
                    await downloadQuotationPdf(previewQuotation);
                  } catch {
                    showToast('Impossible de générer le devis. Veuillez réessayer.', 'error');
                  } finally {
                    setPdfBusy(null);
                  }
                }}
                className="py-2 px-3.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-white text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                title="Télécharger le PDF"
              >
                <Download className="w-3.5 h-3.5 text-[#C9A227]" />
                <span>{pdfBusy === 'download' ? 'Génération...' : 'Télécharger'}</span>
              </button>
              <WhatsAppButton
                busy={pdfBusy === 'share'}
                disabled={pdfBusy !== null && pdfBusy !== 'share'}
                className="rounded-none tracking-widest"
                label="Envoyer PDF"
                busyLabel="Préparation..."
                title="Envoyer le devis en PDF sur WhatsApp"
                onClick={async () => {
                  if (!isPersistedQuotation(previewQuotation)) {
                    showToast('Enregistrez le devis avant de le partager.', 'error');
                    return;
                  }
                  try {
                    setPdfBusy('share');
                    const payload = await shareQuotationWhatsApp(previewQuotation.id);
                    if (!payload.phoneValid) {
                      showToast('Le numéro WhatsApp du client est invalide. Choisissez un contact dans WhatsApp.');
                    }
                    if (payload.status) {
                      setLastSavedQuotation(prev =>
                        prev ? { ...prev, status: payload.status as Quotation['status'] } : prev,
                      );
                    }
                  } catch (e: any) {
                    showToast(e?.message || 'Impossible de préparer le partage WhatsApp.', 'error');
                  } finally {
                    setPdfBusy(null);
                  }
                }}
              />
            </>
          )}
        </div>
      </div>

      {/* Stepper Navigation Bar: 01 Client → 02 Articles → 03 Livraison & Conditions → 04 Aperçu */}
      <div className="no-print bg-[#070707] border-b border-zinc-800 px-4 lg:px-10 py-3 shrink-0">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2 overflow-x-auto scrollbar-none">
          {stepsList.map((st, idx) => {
            const isCurrent = currentStep === st.number;
            const isCompleted = currentStep > st.number;

            return (
              <React.Fragment key={st.number}>
                <button
                  onClick={() => (st.number === 4 ? void handleGoToStep4() : setCurrentStep(st.number))}
                  disabled={saveBusy}
                  className={`flex items-center gap-2 lg:gap-2.5 px-2 lg:px-3 py-1.5 rounded-none text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
                    isCurrent
                      ? 'text-[#C9A227] border-b-2 border-[#C9A227]'
                      : isCompleted
                      ? 'text-zinc-300 hover:text-white'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  <span
                    className={`w-6 h-6 flex items-center justify-center font-mono text-[11px] border ${
                      isCurrent
                        ? 'border-[#C9A227] bg-[#C9A227] text-black font-bold'
                        : isCompleted
                        ? 'border-zinc-700 bg-zinc-800 text-white'
                        : 'border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)]'
                    }`}
                  >
                    {isCompleted ? <Check className="w-3 h-3" /> : st.number}
                  </span>
                  <span className="hidden lg:inline">{st.label}</span>
                  <span className="lg:hidden">{st.shortLabel}</span>
                </button>

                {idx < stepsList.length - 1 && (
                  <div
                    className={`flex-1 min-w-[20px] h-[1px] ${
                      currentStep > idx + 1 ? 'bg-[#C9A227]/70' : 'bg-zinc-800'
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* STEP CONTENT CONTAINER */}
      <div className="flex-1 p-6 sm:p-10 max-w-7xl w-full mx-auto">
        {/* ============================================================ */}
        {/* STEP 1: CLIENT (Sélection ou création du client) */}
        {/* ============================================================ */}
        {currentStep === 1 && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="border-b border-zinc-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-light uppercase tracking-wider text-white flex items-center gap-2">
                  <Building className="w-4 h-4 text-[#C9A227]" />
                  <span>01 — Sélection ou Création du Client</span>
                </h3>
                <p className="text-xs text-zinc-400 font-light mt-1">
                  Associez le devis à un client existant ou enregistrez immédiatement un nouveau client.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowNewCustomerModal(true)}
                className="py-2 px-4 bg-[#C9A227]/15 hover:bg-[#C9A227] text-[#C9A227] hover:text-black border border-[#C9A227]/40 text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                <span>Nouveau Client</span>
              </button>
            </div>

            {/* Client Selector & Info Card */}
            <div className="bg-[#0a0a0a] border border-zinc-800 p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2">
                  Client Destinataire de la Proposition
                </label>
                <select
                  value={selectedCustomerId}
                  onChange={e => setSelectedCustomerId(e.target.value)}
                  className="w-full bg-[#050505] border border-zinc-800 rounded-none px-3.5 py-2.5 text-xs text-white focus:border-[#C9A227] outline-none cursor-pointer"
                >
                  <option value="" disabled>— Choisir le client —</option>
                  {customerOptions.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.companyName} — Contact : {c.contactName} ({c.city || 'Casablanca'}) {c.ice ? `• ICE: ${c.ice}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Client Details Preview Card */}
              {currentCustomer && (
                <div className="bg-[#050505] border border-zinc-800/80 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-[10px] uppercase font-mono text-zinc-500 block">Contact Principal</span>
                    <span className="text-zinc-200 font-medium">{currentCustomer.contactName || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-mono text-zinc-500 block">Téléphone</span>
                    <span className="text-zinc-300">{currentCustomer.phone || '—'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-mono text-zinc-500 block">Email</span>
                    <span className="text-zinc-300">{currentCustomer.email || '-'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-mono text-zinc-500 block">Adresse & Ville</span>
                    <span className="text-zinc-300">{[currentCustomer.address, currentCustomer.city].filter(Boolean).join(', ') || 'Casablanca'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-mono text-zinc-500 block">Identifiant ICE</span>
                    <span className="text-[#C9A227] font-mono">{currentCustomer.ice || 'Non renseigné'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-mono text-zinc-500 block">Identifiant Fiscal (IF)</span>
                    <span className="text-zinc-400 font-mono">{currentCustomer.if_num || 'Non renseigné'}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Project Parameters */}
            <div className="bg-[#0a0a0a] border border-zinc-800 p-6 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#C9A227]">
                Contexte du Projet Showroom
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-medium text-zinc-400 uppercase tracking-wider mb-1.5">
                    Intitulé du Projet
                  </label>
                  <input
                    type="text"
                    value={projectTitle}
                    onChange={e => setProjectTitle(e.target.value)}
                    placeholder="Ex: Aménagement Salon Villa Anfa"
                    className="w-full bg-[#050505] border border-zinc-800 rounded-none px-3 py-2 text-xs text-white focus:border-[#C9A227] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-zinc-400 uppercase tracking-wider mb-1.5">
                    Lieu de Livraison
                  </label>
                  <input
                    type="text"
                    value={deliveryLocation}
                    onChange={e => setDeliveryLocation(e.target.value)}
                    placeholder="Ex: Casablanca, Maroc"
                    className="w-full bg-[#050505] border border-zinc-800 rounded-none px-3 py-2 text-xs text-white focus:border-[#C9A227] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-zinc-400 uppercase tracking-wider mb-1.5">
                    Conseiller Commercial
                  </label>
                  <input
                    type="text"
                    value={commercialName}
                    onChange={e => setCommercialName(e.target.value)}
                    placeholder="Nom du commercial"
                    className="w-full bg-[#050505] border border-zinc-800 rounded-none px-3 py-2 text-xs text-white focus:border-[#C9A227] outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Step 1 Actions */}
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="py-3 px-8 bg-[#C9A227] hover:bg-white text-black text-xs font-bold uppercase tracking-widest flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>Passer aux Articles (02)</span>
                <ArrowRight className="w-4 h-4 stroke-[3]" />
              </button>
            </div>
          </div>
        )}

        {/* Quick New Customer Modal */}
        {showNewCustomerModal && (
          <div className="fixed inset-0 z-60 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#0a0a0a] border border-zinc-800 w-full max-w-lg p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <h3 className="text-sm font-light uppercase tracking-wider text-white flex items-center gap-2">
                  <User className="w-4 h-4 text-[#C9A227]" />
                  <span>Enregistrer un Nouveau Client</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowNewCustomerModal(false)}
                  className="text-zinc-500 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateCustomerSubmit} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase font-semibold text-zinc-400 mb-1">
                      Société / Raison Sociale
                    </label>
                    <input
                      type="text"
                      value={newCustomerForm.companyName}
                      onChange={e => setNewCustomerForm({ ...newCustomerForm, companyName: e.target.value })}
                      placeholder="Ex: Prestige Architecture SARL"
                      className="w-full bg-[#050505] border border-zinc-800 px-3 py-2 text-white outline-none focus:border-[#C9A227]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-semibold text-zinc-400 mb-1">
                      Nom du Contact *
                    </label>
                    <input
                      type="text"
                      value={newCustomerForm.contactName}
                      onChange={e => setNewCustomerForm({ ...newCustomerForm, contactName: e.target.value })}
                      placeholder="Ex: M. Karim Bennani"
                      className="w-full bg-[#050505] border border-zinc-800 px-3 py-2 text-white outline-none focus:border-[#C9A227]"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase font-semibold text-zinc-400 mb-1">
                      Téléphone
                    </label>
                    <input
                      type="tel"
                      value={newCustomerForm.phone}
                      placeholder="06 12 34 56 78"
                      onChange={e => setNewCustomerForm({ ...newCustomerForm, phone: e.target.value })}
                      className="w-full bg-[#050505] border border-zinc-800 px-3 py-2 text-white outline-none focus:border-[#C9A227]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-semibold text-zinc-400 mb-1">
                      Email
                    </label>
                    <input
                      type="text"
                      value={newCustomerForm.email}
                      onChange={e => setNewCustomerForm({ ...newCustomerForm, email: e.target.value })}
                      placeholder="-"
                      className="w-full bg-[#050505] border border-zinc-800 px-3 py-2 text-white outline-none focus:border-[#C9A227]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase font-semibold text-zinc-400 mb-1">
                      Adresse
                    </label>
                    <input
                      type="text"
                      value={newCustomerForm.address}
                      onChange={e => setNewCustomerForm({ ...newCustomerForm, address: e.target.value })}
                      placeholder="Boulevard d'Anfa"
                      className="w-full bg-[#050505] border border-zinc-800 px-3 py-2 text-white outline-none focus:border-[#C9A227]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-semibold text-zinc-400 mb-1">
                      Ville
                    </label>
                    <input
                      type="text"
                      value={newCustomerForm.city}
                      onChange={e => setNewCustomerForm({ ...newCustomerForm, city: e.target.value })}
                      placeholder="Casablanca"
                      className="w-full bg-[#050505] border border-zinc-800 px-3 py-2 text-white outline-none focus:border-[#C9A227]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-semibold text-zinc-400 mb-1">
                    Identifiant Commun de l'Entreprise (ICE)
                  </label>
                  <input
                    type="text"
                    value={newCustomerForm.ice}
                    onChange={e => setNewCustomerForm({ ...newCustomerForm, ice: e.target.value })}
                    placeholder="002938472000034"
                    className="w-full bg-[#050505] border border-zinc-800 px-3 py-2 text-white font-mono outline-none focus:border-[#C9A227]"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setShowNewCustomerModal(false)}
                    className="py-2 px-4 border border-zinc-800 hover:bg-zinc-900 text-zinc-400 text-xs uppercase"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="py-2 px-5 bg-[#C9A227] hover:bg-white text-black font-bold uppercase tracking-wider text-xs"
                  >
                    Créer & Sélectionner
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* STEP 2: ARTICLES (Ajout et gestion des articles avec image, désignation, dimensions, quantité, prix HT) */}
        {/* ============================================================ */}
        {currentStep === 2 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left 7 Cols: Quotation Items List */}
            <div className="lg:col-span-7 space-y-4">
              <div className="border-b border-zinc-800 pb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-light uppercase tracking-wider text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#C9A227]" />
                    <span>02 — Articles & Mobilier du Devis</span>
                  </h3>
                  <p className="text-xs text-zinc-400 font-light mt-0.5">
                    {items.length} article(s) • Image, désignation, dimensions, qté, prix TTC & remise
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  {/* Tablette portrait / téléphone : le catalogue est sous la liste, accès direct */}
                  <button
                    type="button"
                    onClick={() => document.getElementById('builder-catalog')?.scrollIntoView({ block: 'start' })}
                    className="lg:hidden py-1.5 px-3 bg-[#C9A227] text-black text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Catalogue</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAddCustomItem}
                    className="py-1.5 px-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-white uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#C9A227]" />
                    <span>Article Sur-Mesure</span>
                  </button>
                </div>
              </div>

              {items.length === 0 ? (
                <div className="bg-[#0a0a0a] border border-dashed border-zinc-800 p-12 text-center space-y-3">
                  <p className="text-xs text-zinc-400 font-light">
                    Votre devis ne contient aucun article pour le moment.
                  </p>
                  <p className="text-xs text-zinc-500">
                    Sélectionnez des pièces dans le catalogue ou créez une ligne sur-mesure.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {items.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      className="bg-[#0a0a0a] border border-zinc-800 p-4 space-y-3 transition-colors hover:border-zinc-700"
                    >
                      {/* Top: Image, Reference, Title, Delete */}
                      <div className="flex items-start gap-3">
                        <div className="w-16 h-16 bg-black border border-zinc-800 rounded-none overflow-hidden shrink-0">
                          <img
                            src={item.image}
                            alt={item.title}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-mono text-[#C9A227] tracking-wider uppercase">
                              {item.reference}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(idx)}
                              className="p-1 text-zinc-500 hover:text-rose-400 transition-colors cursor-pointer"
                              title="Supprimer cet article"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <input
                            type="text"
                            value={item.title}
                            onChange={e => handleUpdateItem(idx, { title: e.target.value })}
                            className="text-xs font-bold text-white uppercase tracking-wide bg-transparent border-b border-transparent hover:border-zinc-700 focus:border-[#C9A227] outline-none w-full"
                          />

                          <input
                            type="text"
                            value={item.description || ''}
                            onChange={e => handleUpdateItem(idx, { description: e.target.value })}
                            placeholder="Description, matière, finition..."
                            className="text-[11px] text-zinc-400 bg-transparent border-b border-transparent hover:border-zinc-700 focus:border-[#C9A227] outline-none w-full mt-0.5"
                          />
                        </div>
                      </div>

                      {/* Middle: Dimensions input */}
                      <div className="bg-[#050505] p-2 border border-zinc-800/80 flex items-center gap-2">
                        <span className="text-[10px] font-mono uppercase text-zinc-500 shrink-0">
                          Dimensions :
                        </span>
                        <input
                          type="text"
                          value={item.dimensions || ''}
                          onChange={e => handleUpdateItem(idx, { dimensions: e.target.value })}
                          placeholder="Ex: 280 x 105 x 82 cm"
                          className="w-full bg-transparent text-xs text-zinc-200 outline-none focus:text-[#C9A227]"
                        />
                      </div>

                      {/* Bottom Row: Qté | Prix unitaire TTC | Remise % | Prix Final TTC */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
                        {/* Quantity */}
                        <div>
                          <label className="block text-[9px] uppercase font-mono text-zinc-500">
                            Qté
                          </label>
                          <div className="flex items-center border border-zinc-800 bg-[#050505] mt-0.5">
                            <button
                              type="button"
                              onClick={() => handleUpdateItem(idx, { quantity: item.quantity - 1 })}
                              className="px-2 py-1 text-zinc-400 hover:text-white cursor-pointer"
                            >
                              -
                            </button>
                            <span className="px-2 font-mono text-white text-xs min-w-[1.5rem] text-center">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleUpdateItem(idx, { quantity: item.quantity + 1 })}
                              className="px-2 py-1 text-zinc-400 hover:text-white cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        {/* Unit Price TTC */}
                        <div>
                          <label className="block text-[9px] uppercase font-mono text-zinc-500">
                            Prix unitaire TTC
                          </label>
                          <input
                            type="number"
                            min={0}
                            step={50}
                            value={item.unitPriceTTC}
                            disabled={Boolean(item.productId) && !canEditCatalogPrice}
                            title={item.productId && !canEditCatalogPrice ? 'Prix du catalogue — non modifiable' : undefined}
                            onChange={e => handleUpdateItem(idx, { unitPriceTTC: Number(e.target.value) })}
                            className="w-full bg-[#050505] border border-zinc-800 px-2 py-1 text-xs text-white font-mono text-right focus:border-[#C9A227] outline-none mt-0.5 disabled:opacity-60 disabled:cursor-not-allowed"
                          />
                        </div>

                        {/* Remise % */}
                        <div>
                          <label className="block text-[9px] uppercase font-mono text-zinc-500">
                            Remise %{!canEditCatalogPrice && <span className="normal-case text-zinc-600"> (max {COMMERCIAL_MAX_DISCOUNT})</span>}
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={canEditCatalogPrice ? 100 : Math.max(COMMERCIAL_MAX_DISCOUNT, item.discountPercent ?? 0)}
                            step={1}
                            value={item.discountPercent ?? 0}
                            title={canEditCatalogPrice ? undefined : `Remise maximum ${COMMERCIAL_MAX_DISCOUNT} %`}
                            onChange={e => {
                              const wanted = Number(e.target.value);
                              const current = item.discountPercent ?? 0;
                              // Commerciaux : remise plafonnée à 20 % (une remise plus forte déjà enregistrée peut seulement baisser).
                              const capped = !canEditCatalogPrice && wanted > COMMERCIAL_MAX_DISCOUNT && wanted > current
                                ? Math.max(COMMERCIAL_MAX_DISCOUNT, current)
                                : wanted;
                              handleUpdateItem(idx, { discountPercent: capped });
                            }}
                            className="w-full bg-[#050505] border border-zinc-800 px-2 py-1 text-xs text-white font-mono text-right focus:border-[#C9A227] outline-none mt-0.5"
                          />
                        </div>

                        {/* Prix Final TTC */}
                        <div className="text-right sm:text-left">
                          <span className="block text-[9px] uppercase font-mono text-zinc-500">
                            Prix Final TTC
                          </span>
                          <span className="text-xs font-mono font-bold text-[#C9A227] mt-0.5 inline-block">
                            {formatMAD(item.finalPriceTTC)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Step 2 — Total Produits TTC */}
              {items.length > 0 && (
                <div className="bg-[#0a0a0a] border border-[#C9A227]/40 px-4 py-3 flex items-center justify-between">
                  <span className="text-xs uppercase font-mono font-bold tracking-wider text-[#C9A227]">
                    Total Produits TTC
                  </span>
                  <span className="text-sm font-mono font-bold text-white">
                    {formatMAD(productsTotalTTC)}
                  </span>
                </div>
              )}

              {/* Step 2 Navigation */}
              <div className="pt-4 border-t border-zinc-800 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="py-2.5 px-4 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Client (01)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  disabled={items.length === 0}
                  className={`py-2.5 px-6 text-xs font-bold uppercase tracking-widest flex items-center gap-2 transition-colors cursor-pointer ${
                    items.length > 0
                      ? 'bg-[#C9A227] hover:bg-white text-black'
                      : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                  }`}
                >
                  <span>Livraison & Conditions (03)</span>
                  <ArrowRight className="w-4 h-4 stroke-[3]" />
                </button>
              </div>
            </div>

            {/* Right 5 Cols: Showroom Catalog */}
            <div
              id="builder-catalog"
              className="lg:col-span-5 bg-[#0a0a0a] border border-zinc-800 p-5 flex flex-col h-[700px] max-h-[calc(100dvh-7rem)] scroll-mt-28 lg:sticky lg:top-24 lg:self-start"
            >
              <div className="space-y-3 pb-3 border-b border-zinc-800">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#C9A227] flex items-center justify-between">
                  <span>Catalogue Mobilier ({filteredCatalog.length})</span>
                  <span className="text-[10px] font-mono text-zinc-500 font-normal">Showroom Casablanca</span>
                </h4>

                {/* Search */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={e => setCatalogSearch(e.target.value)}
                    placeholder="Filtrer canapés, tables, luminaires..."
                    className="w-full bg-[#050505] border border-zinc-800 rounded-none pl-9 pr-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:border-[#C9A227] outline-none"
                  />
                </div>

                {/* Category Pills */}
                <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none">
                  {categories.map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCatalogCategory(cat)}
                      className={`px-2 py-1 text-[10px] font-semibold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap border ${
                        catalogCategory === cat
                          ? 'bg-[#C9A227] text-black border-[#C9A227]'
                          : 'bg-[#050505] text-zinc-400 hover:text-white border-zinc-800'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Products List */}
              <div className="flex-1 overflow-y-auto divide-y divide-zinc-800/80 pr-1 mt-2 space-y-2">
                {filteredCatalog.length === 0 ? (
                  <div className="py-12 text-center text-zinc-500 text-xs font-light">
                    Aucun produit ne correspond à votre recherche.
                  </div>
                ) : (
                  filteredCatalog.map(prod => (
                    <div
                      key={prod.id}
                      className="py-2.5 flex items-center justify-between gap-3 group hover:bg-zinc-900/40 px-2 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={prod.image}
                          alt={prod.title}
                          className="w-12 h-12 object-cover bg-black border border-zinc-800 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <span className="text-[9px] font-mono text-[#C9A227] block">
                            {prod.reference}
                          </span>
                          <h5 className="text-xs font-medium text-white truncate">
                            {prod.title}
                          </h5>
                          <span className="text-[10px] text-zinc-400 block truncate">
                            {prod.dimensions || 'Standard'}
                          </span>
                          <span className="flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] font-mono text-zinc-300 font-semibold">
                              {formatMAD(getProductSellingPriceTTC(prod, vatRate))} TTC
                            </span>
                            <SheetStockBadge entry={sheetStock.lookup(prod.reference)} loaded={sheetStock.loaded && sheetStock.available} />
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAddProduct(prod)}
                        className="py-1.5 px-3 bg-zinc-900 hover:bg-[#C9A227] hover:text-black border border-zinc-800 text-zinc-300 text-[11px] font-semibold uppercase tracking-wider shrink-0 transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Ajouter</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* STEP 3: LIVRAISON & CONDITIONS (Frais de livraison, conditions de règlement, acompte, délais de livraison, validité) */}
        {/* ============================================================ */}
        {currentStep === 3 && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="border-b border-zinc-800 pb-3">
              <h3 className="text-base font-light uppercase tracking-wider text-white flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#C9A227]" />
                <span>03 — Modalités de Livraison & Conditions Commerciales</span>
              </h3>
              <p className="text-xs text-zinc-400 font-light mt-1">
                Configurez les frais de transport, le pourcentage d'acompte, les délais et la validité de l'offre.
              </p>
            </div>

            {/* Section 1: Frais de Livraison */}
            <div className="bg-[#0a0a0a] border border-zinc-800 p-6 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#C9A227] flex items-center gap-2">
                <Truck className="w-4 h-4" />
                <span>1. Frais de Livraison & Expédition</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Option: Livraison Incluse */}
                <button
                  type="button"
                  onClick={() => {
                    setDeliveryIncluded(true);
                    setDeliveryFee(0);
                  }}
                  className={`p-4 border text-left flex items-start gap-3 transition-colors cursor-pointer ${
                    deliveryIncluded
                      ? 'border-[#C9A227] bg-[#C9A227]/10 text-white'
                      : 'border-zinc-800 bg-[#050505] text-zinc-400 hover:border-zinc-700'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                      deliveryIncluded ? 'border-[#C9A227] bg-[#C9A227]' : 'border-zinc-600'
                    }`}
                  >
                    {deliveryIncluded && <div className="w-1.5 h-1.5 rounded-full bg-black" />}
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider block text-white">
                      Livraison Incluse (Offerte)
                    </span>
                    <p className="text-[11px] text-zinc-400 mt-1">
                      Les frais de livraison sont inclus dans la proposition commerciale (aucun frais additionnel).
                    </p>
                  </div>
                </button>

                {/* Option: Livraison Facturée */}
                <button
                  type="button"
                  onClick={() => setDeliveryIncluded(false)}
                  className={`p-4 border text-left flex items-start gap-3 transition-colors cursor-pointer ${
                    !deliveryIncluded
                      ? 'border-[#C9A227] bg-[#C9A227]/10 text-white'
                      : 'border-zinc-800 bg-[#050505] text-zinc-400 hover:border-zinc-700'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                      !deliveryIncluded ? 'border-[#C9A227] bg-[#C9A227]' : 'border-zinc-600'
                    }`}
                  >
                    {!deliveryIncluded && <div className="w-1.5 h-1.5 rounded-full bg-black" />}
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider block text-white">
                      Livraison Facturée en Supplément
                    </span>
                    <p className="text-[11px] text-zinc-400 mt-1">
                      Spécifiez un montant forfaitaire de livraison HT qui s'ajoutera au total.
                    </p>
                  </div>
                </button>
              </div>

              {/* Amount input if delivery is billed */}
              {!deliveryIncluded && (
                <div className="pt-2 border-t border-zinc-800 flex items-center gap-4">
                  <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                    Frais de Livraison TTC :
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      step={50}
                      value={deliveryFee}
                      onChange={e => setDeliveryFee(Math.max(0, Number(e.target.value)))}
                      className="w-36 bg-[#050505] border border-zinc-800 px-3 py-1.5 text-xs text-white font-mono text-right outline-none focus:border-[#C9A227]"
                    />
                    <span className="text-xs font-mono text-zinc-400">MAD TTC</span>
                  </div>
                </div>
              )}
            </div>

            {/* Section 2: Acompte & Conditions de Règlement */}
            <div className="bg-[#0a0a0a] border border-zinc-800 p-6 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#C9A227] flex items-center gap-2">
                <CreditCard className="w-4 h-4" />
                <span>2. Acompte Requis & Conditions de Règlement</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Deposit Percentage */}
                <div>
                  <label className="block text-[11px] font-medium text-zinc-400 uppercase tracking-wider mb-1.5">
                    Acompte Requis à la Commande (%)
                  </label>
                  <div className="flex items-center gap-2">
                    {[30, 50, 70, 100].map(pct => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setDepositPercentage(pct)}
                        className={`py-1 px-2.5 text-xs font-mono font-bold transition-colors cursor-pointer border ${
                          depositPercentage === pct
                            ? 'bg-[#C9A227] text-black border-[#C9A227]'
                            : 'bg-[#050505] text-zinc-400 hover:text-white border-zinc-800'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                    <input
                      type="number"
                      min={10}
                      max={100}
                      value={depositPercentage}
                      onChange={e => setDepositPercentage(Math.min(100, Math.max(0, Number(e.target.value))))}
                      className="w-20 bg-[#050505] border border-zinc-800 px-2 py-1 text-xs text-white font-mono text-center outline-none focus:border-[#C9A227]"
                    />
                  </div>
                  <p className="text-[10px] text-zinc-500 mt-1">
                    Standard Divanya : 50% à la validation, solde à la livraison.
                  </p>
                </div>

                {/* Payment Terms Text */}
                <div>
                  <label className="block text-[11px] font-medium text-zinc-400 uppercase tracking-wider mb-1.5">
                    Libellé des Conditions de Paiement
                  </label>
                  <input
                    type="text"
                    value={paymentTerms}
                    onChange={e => setPaymentTerms(e.target.value)}
                    placeholder="Ex: 50% à la commande, solde à la livraison"
                    className="w-full bg-[#050505] border border-zinc-800 rounded-none px-3 py-2 text-xs text-white focus:border-[#C9A227] outline-none"
                  />
                </div>
              </div>

              {/* Section 3: Délais & Validité */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-zinc-800">
                <div>
                  <label className="block text-[11px] font-medium text-zinc-400 uppercase tracking-wider mb-1.5">
                    Délais de Livraison Prévus
                  </label>
                  <input
                    type="text"
                    value={deliveryDelay}
                    onChange={e => setDeliveryDelay(e.target.value)}
                    placeholder="Selon disponibilité / 2 à 4 semaines"
                    className="w-full bg-[#050505] border border-zinc-800 rounded-none px-3 py-2 text-xs text-white focus:border-[#C9A227] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-zinc-400 uppercase tracking-wider mb-1.5">
                    Validité de l'Offre Commerciale (Jours)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={7}
                      max={180}
                      value={validityDays}
                      onChange={e => setValidityDays(Number(e.target.value))}
                      className="w-28 bg-[#050505] border border-zinc-800 px-3 py-2 text-xs text-white font-mono outline-none focus:border-[#C9A227]"
                    />
                    <span className="text-xs text-zinc-400">jours à date d'émission</span>
                  </div>
                </div>
              </div>

              {/* Special notes */}
              <div className="pt-2">
                <label className="block text-[11px] font-medium text-zinc-400 uppercase tracking-wider mb-1.5">
                  Notes Commerciales Particulières (Optionnel)
                </label>
                <textarea
                  rows={2}
                  value={specialNotes}
                  onChange={e => setSpecialNotes(e.target.value)}
                  placeholder="Précisions sur les accès au chantier, étage, finitions spécifiques..."
                  className="w-full bg-[#050505] border border-zinc-800 p-2.5 text-xs text-zinc-300 outline-none focus:border-[#C9A227]"
                />
              </div>
            </div>

            {/* Financial Breakdown Live Summary */}
            <div className="bg-[#0a0a0a] border border-[#C9A227]/40 p-6 space-y-3">
              <span className="text-xs uppercase font-mono font-bold tracking-wider text-[#C9A227] block">
                Synthèse Financière en Temps Réel
              </span>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-zinc-400">
                  <span>Total Produits TTC</span>
                  <span className="font-mono text-white font-medium">{formatMAD(productsTotalTTC)}</span>
                </div>

                <div className="flex justify-between text-zinc-400">
                  <span>TVA incluse ({(vatRate * 100).toFixed(0)}%)</span>
                  <span className="font-mono text-white font-medium">{formatMAD(vatAmount)}</span>
                </div>

                <div className="flex justify-between text-zinc-400">
                  <span>Frais de Livraison</span>
                  <span className={`font-mono font-bold ${deliveryIncluded ? 'text-[#047857]' : 'text-white'}`}>
                    {deliveryIncluded ? 'INCLUS' : formatMAD(effectiveDeliveryFee)}
                  </span>
                </div>

                <div className="pt-3 border-t border-zinc-800 flex justify-between items-baseline">
                  <div>
                    <span className="text-sm font-semibold uppercase tracking-wider text-white block">
                      Total TTC
                    </span>
                    <span className="text-[10px] text-zinc-500">Montant final à régler</span>
                  </div>
                  <span className="text-2xl font-light font-mono text-[#C9A227] tracking-tight">
                    {formatMAD(totalTTC)}
                  </span>
                </div>

                {/* Deposit Details */}
                <div className="pt-2 border-t border-dashed border-zinc-800 grid grid-cols-2 gap-4 text-xs">
                  <div className="bg-zinc-900/60 p-3 border border-zinc-800">
                    <span className="text-[10px] uppercase font-mono text-zinc-400 block">
                      Acompte Exigé ({depositPercentage}%)
                    </span>
                    <span className="text-sm font-bold text-[#C9A227] font-mono">
                      {formatMAD(depositAmountTTC)}
                    </span>
                  </div>

                  <div className="bg-zinc-900/60 p-3 border border-zinc-800">
                    <span className="text-[10px] uppercase font-mono text-zinc-400 block">
                      Solde Restant à la Livraison
                    </span>
                    <span className="text-sm font-bold text-white font-mono">
                      {formatMAD(balanceDueTTC)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 3 Navigation */}
            <div className="flex items-center justify-between pt-4 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="py-2.5 px-4 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Modifier les Articles (02)</span>
              </button>

              <button
                type="button"
                onClick={handleGoToStep4}
                className="py-3 px-8 bg-[#C9A227] hover:bg-white text-black text-xs font-bold uppercase tracking-widest flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>Aperçu Devis</span>
                <Check className="w-4 h-4 stroke-[3]" />
              </button>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* STEP 4: APERÇU (Aperçu direct du devis 2 pages + actions : Modifier, Télécharger PDF, Imprimer, Partager) */}
        {/* ============================================================ */}
        {currentStep === 4 && (
          <div className="space-y-6">
            {/* DIRECT 2-PAGE VIEW CONTAINER — actions live in the top header row */}
            <div className="bg-[#050505] p-2 lg:p-6">
              <FitToWidth>
                <Quotation3PageDocument
                  quotation={previewQuotation}
                  companySettings={companySettings}
                  visualMode={visualMode}
                />
              </FitToWidth>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
