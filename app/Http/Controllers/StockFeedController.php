<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Services\AuditService;
use App\Services\StockFeedService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StockFeedController extends Controller
{
    public function __construct(
        private readonly StockFeedService $feed,
        private readonly AuditService $audit,
    ) {}

    /** Stock du fichier pour les références du catalogue : { REF: { q, c } }. */
    public function stock(): JsonResponse
    {
        $feed = $this->feed->feed();
        if ($feed === null) {
            return response()->json(['available' => false, 'at' => null, 'stock' => (object) []]);
        }
        $stock = [];
        foreach (Product::query()->pluck('reference') as $reference) {
            $key = StockFeedService::norm($reference);
            if (isset($feed['stock'][$key])) {
                $stock[$key] = $feed['stock'][$key];
            }
        }

        return response()->json(['available' => true, 'at' => $feed['at'], 'stock' => (object) $stock]);
    }

    public function priceDifferences(): JsonResponse
    {
        $feed = $this->feed->feed();

        return response()->json([
            'available' => $feed !== null,
            'at' => $feed['at'] ?? null,
            'items' => $this->feed->priceDifferences(),
        ]);
    }

    public function applyPrices(Request $request): JsonResponse
    {
        $data = $request->validate([
            'productIds' => ['required', 'array', 'min:1', 'max:1000'],
            'productIds.*' => ['string'],
        ]);
        $changed = $this->feed->applyPrices($data['productIds']);
        foreach ($changed as $row) {
            $p = $row['product'];
            $this->audit->record($request, 'Prix depuis fichier stock', 'Produit', $p->id,
                "{$p->reference} : ".number_format($row['old'], 2, ',', ' ').' → '.number_format($row['new'], 2, ',', ' ').' MAD TTC');
        }

        return response()->json(['updated' => count($changed)]);
    }
}
