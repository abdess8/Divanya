<?php

namespace App\Services;

use App\Models\Product;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Lit le fichier Google Sheet « STOCK DIVANYA 2026 » via son flux Apps Script (lecture seule).
 * Le fichier n'est jamais modifié. Prix du devis = PRIX FINAL s'il est rempli, sinon PRIX.
 */
class StockFeedService
{
    public const CACHE_KEY = 'stock_feed:v1';

    public const LAST_GOOD_KEY = 'stock_feed:last';

    /** En dessous, le flux est considéré incomplet (fichier en cours de modification, erreur). */
    public const MIN_REFERENCES = 500;

    public static function norm(?string $reference): string
    {
        $s = mb_strtoupper((string) $reference);
        $s = (string) preg_replace('/\s+/u', '', $s);

        return (string) preg_replace('/[\x{2010}-\x{2015}]/u', '-', $s);
    }

    /** @return array{at: string, stock: array<string, array{q: float, c: bool}>, prices: array<string, array{p: ?float, f: ?float}>}|null */
    public function feed(): ?array
    {
        $cached = Cache::get(self::CACHE_KEY);
        if (is_array($cached)) {
            return $cached;
        }

        $fresh = $this->fetch();
        if ($fresh !== null) {
            Cache::put(self::CACHE_KEY, $fresh, now()->addMinutes(15));
            Cache::forever(self::LAST_GOOD_KEY, $fresh);

            return $fresh;
        }

        $last = Cache::get(self::LAST_GOOD_KEY);
        if (is_array($last)) {
            // Évite de réinterroger Google à chaque requête pendant une panne.
            Cache::put(self::CACHE_KEY, $last, now()->addMinutes(5));

            return $last;
        }

        return null;
    }

    private function fetch(): ?array
    {
        $url = (string) config('services.stock_feed.url');
        if ($url === '') {
            return null;
        }
        try {
            $res = Http::timeout(30)->get($url);
            $json = $res->json();
            if (! $res->successful() || ! is_array($json) || ($json['ok'] ?? false) !== true || (int) ($json['count'] ?? 0) < self::MIN_REFERENCES) {
                Log::warning('Flux stock : réponse refusée', ['status' => $res->status(), 'count' => $json['count'] ?? null]);

                return null;
            }

            return [
                'at' => (string) ($json['at'] ?? now()->toIso8601String()),
                'stock' => is_array($json['stock'] ?? null) ? $json['stock'] : [],
                'prices' => is_array($json['prices'] ?? null) ? $json['prices'] : [],
            ];
        } catch (\Throwable $e) {
            Log::warning('Flux stock : lecture impossible', ['error' => $e->getMessage()]);

            return null;
        }
    }

    /** Prix à utiliser dans les devis : PRIX FINAL s'il existe, sinon PRIX. */
    public static function sheetPrice(?array $entry): ?float
    {
        $value = $entry['f'] ?? null ?: ($entry['p'] ?? null);

        return $value !== null && (float) $value > 0 ? (float) $value : null;
    }

    /**
     * Produits du tableau de bord dont le prix TTC diffère du fichier stock.
     *
     * @return list<array<string, mixed>>
     */
    public function priceDifferences(): array
    {
        $feed = $this->feed();
        if ($feed === null) {
            return [];
        }
        $out = [];
        foreach (Product::query()->orderBy('reference')->get() as $product) {
            $entry = $feed['prices'][self::norm($product->reference)] ?? null;
            $sheet = self::sheetPrice($entry);
            $current = (float) $product->selling_price_ttc;
            if ($sheet === null || abs($sheet - $current) < 1) {
                continue;
            }
            $out[] = [
                'id' => $product->id,
                'reference' => $product->reference,
                'title' => $product->title,
                'image' => $product->image,
                'currentTTC' => $current,
                'sheetPrice' => $sheet,
                'sheetPrix' => isset($entry['p']) ? (float) $entry['p'] : null,
                'sheetPrixFinal' => isset($entry['f']) ? (float) $entry['f'] : null,
            ];
        }

        return $out;
    }

    /**
     * Applique le prix du fichier aux produits choisis. Les devis déjà enregistrés gardent leurs prix.
     *
     * @param  list<string>  $productIds
     * @return list<array{product: Product, old: float, new: float}>
     */
    public function applyPrices(array $productIds): array
    {
        $feed = $this->feed();
        if ($feed === null) {
            return [];
        }
        $changed = [];
        foreach (Product::query()->whereIn('id', $productIds)->get() as $product) {
            $sheet = self::sheetPrice($feed['prices'][self::norm($product->reference)] ?? null);
            if ($sheet === null) {
                continue;
            }
            $old = (float) $product->selling_price_ttc;
            if (abs($sheet - $old) < 0.01) {
                continue;
            }
            $vat = (float) ($product->vat ?? 0.2);
            $product->update([
                'selling_price_ttc' => round($sheet, 2),
                'selling_price_ht' => round($sheet / (1 + $vat), 2),
            ]);
            $changed[] = ['product' => $product, 'old' => $old, 'new' => $sheet];
        }

        return $changed;
    }
}
