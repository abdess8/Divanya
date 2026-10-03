import type { Product, QuotationItem } from '../types';

export interface QuotationItemTotals {
  quantity: number;
  unitPriceTTC: number;
  discountPercent: number;
  finalPriceTTC: number;
  unitPriceHT: number;
  totalHT: number;
}

export interface QuotationTotals {
  productsTotalTTC: number;
  deliveryTTC: number;
  vatAmount: number;
  totalHT: number;
  totalTTC: number;
  depositAmountTTC: number;
  balanceDueTTC: number;
}

/** Round to 2 decimal places (MAD). */
export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

export function clampQuantity(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.floor(value));
}

/**
 * Resolve a product's catalogue TTC selling price.
 * Prefer stored sellingPriceTTC; otherwise derive from HT + VAT.
 */
export function getProductSellingPriceTTC(product: Product, fallbackVatRate = 0.2): number {
  const stored = Number(product.sellingPriceTTC);
  if (Number.isFinite(stored) && stored > 0) {
    return roundMoney(stored);
  }
  const ht = Number(product.sellingPriceHT) || 0;
  const vat = Number.isFinite(Number(product.vat)) ? Number(product.vat) : fallbackVatRate;
  return roundMoney(ht * (1 + vat));
}

/**
 * Line formula (authoritative):
 * finalPriceTTC = quantity × unitPriceTTC × (1 − discountPercent / 100)
 */
export function calculateQuotationItem(
  input: {
    quantity?: number;
    unitPriceTTC?: number;
    discountPercent?: number;
    unitPriceHT?: number;
    totalHT?: number;
    vatRate?: number;
  },
  vatRate = 0.2
): QuotationItemTotals {
  const rate = Number.isFinite(vatRate) && vatRate >= 0 ? vatRate : 0.2;
  const quantity = clampQuantity(Number(input.quantity ?? 1));
  const discountPercent = clampPercent(Number(input.discountPercent ?? 0));

  let unitPriceTTC = Number(input.unitPriceTTC);
  if (!Number.isFinite(unitPriceTTC) || unitPriceTTC < 0) {
    const ht = Number(input.unitPriceHT);
    unitPriceTTC = Number.isFinite(ht) && ht >= 0 ? roundMoney(ht * (1 + rate)) : 0;
  } else {
    unitPriceTTC = roundMoney(Math.max(0, unitPriceTTC));
  }

  const finalPriceTTC = roundMoney(quantity * unitPriceTTC * (1 - discountPercent / 100));
  const unitPriceHT = roundMoney(unitPriceTTC / (1 + rate));
  const totalHT = roundMoney(finalPriceTTC / (1 + rate));

  return {
    quantity,
    unitPriceTTC,
    discountPercent,
    finalPriceTTC,
    unitPriceHT,
    totalHT,
  };
}

/** Normalize any quotation line (legacy HT or new TTC) into the TTC model. */
export function normalizeQuotationItem(
  item: QuotationItem,
  vatRate = 0.2
): QuotationItem {
  const calc = calculateQuotationItem(
    {
      quantity: item.quantity,
      unitPriceTTC: item.unitPriceTTC,
      discountPercent: item.discountPercent,
      unitPriceHT: item.unitPriceHT,
      totalHT: item.totalHT,
      vatRate,
    },
    vatRate
  );

  return {
    ...item,
    quantity: calc.quantity,
    unitPriceTTC: calc.unitPriceTTC,
    discountPercent: calc.discountPercent,
    finalPriceTTC: calc.finalPriceTTC,
    unitPriceHT: calc.unitPriceHT,
    totalHT: calc.totalHT,
  };
}

/**
 * Quotation totals (TTC-first):
 * - productsTotalTTC = Σ finalPriceTTC (after per-line discounts)
 * - delivery entered as TTC flat fee (no second VAT)
 * - vatAmount = VAT included in product TTC (extracted, never added again)
 * - totalTTC = productsTotalTTC + deliveryTTC
 */
export function calculateQuotationTotals(
  items: Array<Partial<QuotationItem> | QuotationItemTotals>,
  options: {
    deliveryFee?: number;
    deliveryIncluded?: boolean;
    vatRate?: number;
    depositPercentage?: number;
  } = {}
): QuotationTotals {
  const vatRate = Number.isFinite(options.vatRate) && (options.vatRate as number) >= 0
    ? (options.vatRate as number)
    : 0.2;
  const deliveryIncluded = Boolean(options.deliveryIncluded);
  const rawDelivery = Number(options.deliveryFee) || 0;
  const deliveryTTC = deliveryIncluded ? 0 : roundMoney(Math.max(0, rawDelivery));
  const depositPercentage = clampPercent(Number(options.depositPercentage ?? 0));

  const productsTotalTTC = roundMoney(
    items.reduce((acc, item) => {
      if ('finalPriceTTC' in item && Number.isFinite(Number(item.finalPriceTTC))) {
        return acc + Number(item.finalPriceTTC);
      }
      const calc = calculateQuotationItem(item as Partial<QuotationItem>, vatRate);
      return acc + calc.finalPriceTTC;
    }, 0)
  );

  // VAT included in TTC products (do not add VAT a second time)
  const vatAmount = roundMoney(productsTotalTTC * vatRate / (1 + vatRate));
  const totalHT = roundMoney(productsTotalTTC - vatAmount);
  const totalTTC = roundMoney(productsTotalTTC + deliveryTTC);
  const depositAmountTTC = roundMoney(totalTTC * depositPercentage / 100);
  const balanceDueTTC = roundMoney(totalTTC - depositAmountTTC);

  return {
    productsTotalTTC,
    deliveryTTC,
    vatAmount,
    totalHT,
    totalTTC,
    depositAmountTTC,
    balanceDueTTC,
  };
}
