<?php

namespace App\Services;

/**
 * Authoritative TTC quotation pricing.
 *
 * finalPriceTTC = quantity × unitPriceTTC × (1 − discountPercent / 100)
 * productsTotalTTC = Σ finalPriceTTC
 * delivery = flat TTC fee (not re-taxed)
 * vatAmount = VAT included in product TTC (extracted)
 * totalTTC = productsTotalTTC + deliveryTTC
 */
class QuotationPricing
{
    public static function roundMoney(float $value): float
    {
        return round($value, 2);
    }

    public static function clampPercent(float $value): float
    {
        return max(0.0, min(100.0, $value));
    }

    /**
     * @param  array<string, mixed>  $item
     * @return array{
     *     quantity: int,
     *     unitPriceTTC: float,
     *     discountPercent: float,
     *     finalPriceTTC: float,
     *     unitPriceHT: float,
     *     totalHT: float
     * }
     */
    public static function calculateItem(array $item, float $vatRate): array
    {
        $rate = $vatRate >= 0 ? $vatRate : 0.2;
        $quantity = max(1, (int) ($item['quantity'] ?? 1));
        $discountPercent = self::clampPercent((float) ($item['discountPercent'] ?? 0));

        if (array_key_exists('unitPriceTTC', $item) && $item['unitPriceTTC'] !== null && $item['unitPriceTTC'] !== '') {
            $unitPriceTTC = self::roundMoney(max(0, (float) $item['unitPriceTTC']));
        } else {
            $unitPriceHT = max(0, (float) ($item['unitPriceHT'] ?? 0));
            $unitPriceTTC = self::roundMoney($unitPriceHT * (1 + $rate));
        }

        $finalPriceTTC = self::roundMoney($quantity * $unitPriceTTC * (1 - $discountPercent / 100));
        $unitPriceHT = self::roundMoney($unitPriceTTC / (1 + $rate));
        $totalHT = self::roundMoney($finalPriceTTC / (1 + $rate));

        return [
            'quantity' => $quantity,
            'unitPriceTTC' => $unitPriceTTC,
            'discountPercent' => $discountPercent,
            'finalPriceTTC' => $finalPriceTTC,
            'unitPriceHT' => $unitPriceHT,
            'totalHT' => $totalHT,
        ];
    }

    /**
     * @param  array<int, array<string, mixed>>  $items
     * @return array{
     *     items: array<int, array{
     *         quantity: int,
     *         unitPriceTTC: float,
     *         discountPercent: float,
     *         finalPriceTTC: float,
     *         unitPriceHT: float,
     *         totalHT: float
     *     }>,
     *     productsTotalTTC: float,
     *     deliveryTTC: float,
     *     vatAmount: float,
     *     totalHT: float,
     *     totalTTC: float
     * }
     */
    public static function calculateTotals(
        array $items,
        float $vatRate,
        float $deliveryFee = 0,
        bool $deliveryIncluded = false,
    ): array {
        $rate = $vatRate >= 0 ? $vatRate : 0.2;
        $calculatedItems = [];
        $productsTotalTTC = 0.0;

        foreach ($items as $item) {
            $calc = self::calculateItem($item, $rate);
            $calculatedItems[] = $calc;
            $productsTotalTTC += $calc['finalPriceTTC'];
        }

        $productsTotalTTC = self::roundMoney($productsTotalTTC);
        $deliveryTTC = $deliveryIncluded ? 0.0 : self::roundMoney(max(0, $deliveryFee));
        $vatAmount = self::roundMoney($productsTotalTTC * $rate / (1 + $rate));
        $totalHT = self::roundMoney($productsTotalTTC - $vatAmount);
        $totalTTC = self::roundMoney($productsTotalTTC + $deliveryTTC);

        return [
            'items' => $calculatedItems,
            'productsTotalTTC' => $productsTotalTTC,
            'deliveryTTC' => $deliveryTTC,
            'vatAmount' => $vatAmount,
            'totalHT' => $totalHT,
            'totalTTC' => $totalTTC,
        ];
    }
}
