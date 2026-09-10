export function formatMAD(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) {
    return "0,00 MAD";
  }
  const parts = amount.toFixed(2).split(".");
  const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const decimalPart = parts[1];
  return `${integerPart},${decimalPart} MAD`;
}

export function formatDateFR(dateStr?: string): string {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const months = [
      "janv.", "févr.", "mars", "avr.", "mai", "juin",
      "juil.", "août", "sept.", "oct.", "nov.", "déc."
    ];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  } catch {
    return dateStr;
  }
}

export function formatDateFRLong(dateStr?: string): string {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const months = [
      "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
      "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"
    ];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  } catch {
    return dateStr;
  }
}

export function formatRelativeTime(dateStr?: string): string {
  if (!dateStr) return "Récemment";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "Récemment";
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 5) return "À l'instant";
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    if (diffDays === 1) return "Hier";
    if (diffDays < 30) return `Il y a ${diffDays}j`;
    return formatDateFR(dateStr);
  } catch {
    return "Récemment";
  }
}

export function calculateValidityDate(dateStr?: string, validityDays: number = 30): { formatted: string; daysLeft: number; isExpired: boolean } {
  try {
    let baseDate = new Date();
    if (dateStr) {
      const parsed = new Date(dateStr);
      if (!isNaN(parsed.getTime())) {
        baseDate = parsed;
      } else {
        // Support French long dates like "3 octobre 2026" or "3 oct. 2026"
        const monthsMap: Record<string, number> = {
          janvier: 0, janv: 0, fevrier: 1, février: 1, fevr: 1, févr: 1,
          mars: 2, avril: 3, avr: 3, mai: 4, juin: 5, juillet: 6, juil: 6,
          aout: 7, août: 7, septembre: 8, sept: 8, octobre: 9, oct: 9,
          novembre: 10, nov: 10, decembre: 11, décembre: 11, déc: 11, dec: 11,
        };
        const match = dateStr
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .match(/(\d{1,2})\s+([a-z.]+)\s+(\d{4})/);
        if (match) {
          const monthKey = match[2].replace(/\./g, '');
          const month = monthsMap[monthKey];
          if (month !== undefined) {
            baseDate = new Date(Number(match[3]), month, Number(match[1]));
          }
        }
      }
    }

    const expiryDate = new Date(baseDate.getTime() + validityDays * 86400000);
    const now = new Date();
    const diffTime = expiryDate.getTime() - now.getTime();
    const daysLeft = Math.ceil(diffTime / 86400000);

    return {
      formatted: formatDateFR(expiryDate.toISOString()),
      daysLeft,
      isExpired: daysLeft < 0,
    };
  } catch {
    return {
      formatted: "Dans 30 jours",
      daysLeft: 30,
      isExpired: false,
    };
  }
}

export function generateQuotationNumber(existingCount: number = 0): string {
  const year = new Date().getFullYear();
  const nextNum = (existingCount + 1).toString().padStart(4, "0");
  return `DEV-${year}-${nextNum}`;
}

export function generatePublicToken(): string {
  return 'd' + Math.random().toString(36).substring(2, 12) + Date.now().toString(36);
}

