<?php

namespace App\Support;

/**
 * Répartit les articles d'un devis sur autant de pages A4 que nécessaire.
 * Hauteurs en pixels (96 dpi), volontairement prudentes : mieux vaut une page
 * de plus qu'un article ou un total coupé.
 *
 * Même règle côté écran : resources/js/lib/quotationPagination.ts.
 */
class QuotationPagination
{
    /** Hauteur disponible pour les lignes : première page d'articles (avec le bloc client). */
    private const FIRST_PAGE = 760;

    /** Hauteur disponible pour les lignes : pages suivantes (sans le bloc client). */
    private const NEXT_PAGE = 830;

    /** Conditions + récapitulatif + « Merci », sur la dernière page. */
    private const SUMMARY = 365;

    /** Lignes « Virement bancaire » en plus dans les conditions de règlement. */
    private const BANK_DETAILS = 45;

    private const TITLE_CHARS_PER_LINE = 40;

    /**
     * @param  array<int, array{title: ?string, dimensions: ?string, reference: ?string}>  $items
     * @return array<int, int> Nombre d'articles par page (au moins une page).
     */
    public static function split(array $items, bool $hasBankDetails): array
    {
        $heights = array_map(self::rowHeight(...), array_values($items));
        $summary = self::SUMMARY + ($hasBankDetails ? self::BANK_DETAILS : 0);
        $total = count($heights);
        $pages = [];
        $index = 0;

        while (true) {
            $capacity = $pages === [] ? self::FIRST_PAGE : self::NEXT_PAGE;
            $remaining = array_slice($heights, $index);

            if (array_sum($remaining) + $summary <= $capacity) {
                $pages[] = count($remaining);

                return $pages;
            }

            // Il reste toujours au moins un article avec le récapitulatif.
            $limit = max(1, count($remaining) - 1);
            $count = 0;
            $used = 0;
            while ($count < $limit && ($count === 0 || $used + $remaining[$count] <= $capacity)) {
                $used += $remaining[$count];
                $count++;
            }

            $pages[] = $count;
            $index += $count;

            if ($index >= $total) {
                $pages[] = 0;

                return $pages;
            }
        }
    }

    /** @param  array{title: ?string, dimensions: ?string, reference: ?string}  $item */
    private static function rowHeight(array $item): int
    {
        $titleLines = max(1, (int) ceil(mb_strlen((string) ($item['title'] ?? '')) / self::TITLE_CHARS_PER_LINE));
        $details = (filled($item['dimensions'] ?? null) ? 1 : 0) + (filled($item['reference'] ?? null) ? 1 : 0);

        return max(54, 24 + $titleLines * 15 + $details * 15);
    }
}
