export function formatPrice(amount: number, currency = 'DH'): string {
  return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Math.round(amount))} ${currency}`;
}

export function displayTitle(title: string): string {
  const compact = title.trim();
  if (compact.length < 2 || compact !== compact.toLocaleUpperCase('fr-FR')) {
    return compact;
  }

  return compact
    .toLocaleLowerCase('fr-FR')
    .replace(/(^|[\s'’-])(\p{L})/gu, (_match, sep: string, char: string) => sep + char.toLocaleUpperCase('fr-FR'));
}

export function productPath(id: string): string {
  return `/boutique/produits/${encodeURIComponent(id)}`;
}

export function collectionPath(slug: string): string {
  return `/boutique/collections/${encodeURIComponent(slug)}`;
}

/** Showroom WhatsApp already stored on the company record (06 61 15 32 79). */
export const showroomWhatsAppUrl = 'https://wa.me/212661153279';
