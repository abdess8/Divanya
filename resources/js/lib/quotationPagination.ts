/**
 * Répartit les articles d'un devis sur autant de pages A4 que nécessaire.
 * Même règle et mêmes hauteurs (px, 96 dpi) que le PDF : app/Support/QuotationPagination.php.
 */
const FIRST_PAGE = 760;
const NEXT_PAGE = 830;
const SUMMARY = 365;
const BANK_DETAILS = 45;
const TITLE_CHARS_PER_LINE = 40;

interface PaginatedItem {
  title?: string | null;
  dimensions?: string | null;
  reference?: string | null;
}

function rowHeight(item: PaginatedItem): number {
  const titleLines = Math.max(1, Math.ceil((item.title || '').length / TITLE_CHARS_PER_LINE));
  const details = (item.dimensions ? 1 : 0) + (item.reference ? 1 : 0);
  return Math.max(54, 24 + titleLines * 15 + details * 15);
}

export function paginateQuotationItems<T extends PaginatedItem>(items: T[], hasBankDetails: boolean): T[][] {
  const summary = SUMMARY + (hasBankDetails ? BANK_DETAILS : 0);
  const pages: T[][] = [];
  let remaining = items;

  for (;;) {
    const capacity = pages.length === 0 ? FIRST_PAGE : NEXT_PAGE;
    const total = remaining.reduce((sum, item) => sum + rowHeight(item), 0);
    if (total + summary <= capacity) return [...pages, remaining];

    // Il reste toujours au moins un article avec le récapitulatif.
    const limit = Math.max(1, remaining.length - 1);
    let count = 0;
    let used = 0;
    while (count < limit && (count === 0 || used + rowHeight(remaining[count]) <= capacity)) {
      used += rowHeight(remaining[count]);
      count++;
    }
    pages.push(remaining.slice(0, count));
    remaining = remaining.slice(count);
    if (remaining.length === 0) return [...pages, []];
  }
}
