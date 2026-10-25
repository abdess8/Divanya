<?php

namespace App\Http\Controllers\Store;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\StoreInquiry;
use App\Models\StoreOrder;
use App\Models\StoreOrderItem;
use App\Services\StoreCatalog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PublicStoreController extends Controller
{
    public function __construct(private readonly StoreCatalog $catalog) {}

    public function show(): JsonResponse
    {
        return response()->json($this->catalog->home());
    }

    public function products(Request $request): JsonResponse
    {
        return response()->json(
            $this->catalog->searchProducts($request->string('q')->toString(), $request->string('category')->toString() ?: null)
        );
    }

    public function product(Product $product): JsonResponse
    {
        $payload = $this->catalog->publicProduct($product);
        if (! $payload) {
            return response()->json(['error' => 'Produit introuvable.'], 404);
        }

        return response()->json($payload);
    }

    public function collection(string $slug): JsonResponse
    {
        $page = $this->catalog->collectionPage($slug);
        if (! $page) {
            return response()->json(['error' => 'Collection introuvable.'], 404);
        }

        return response()->json($page);
    }

    public function storeOrder(Request $request): JsonResponse
    {
        $data = $request->validate([
            'customerName' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160'],
            'phone' => ['required', 'string', 'max:40'],
            'city' => ['required', 'string', 'max:80'],
            'address' => ['required', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1', 'max:30'],
            'items.*.productId' => ['required', 'string'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ], [
            'items.required' => 'Le panier est vide.',
            'items.min' => 'Le panier est vide.',
        ]);

        $ids = collect($data['items'])->pluck('productId')->unique()->values();
        $products = Product::query()->whereIn('id', $ids)->where('active', true)->get()->keyBy('id');
        $lines = [];
        foreach ($data['items'] as $item) {
            $product = $products->get($item['productId']);
            if (! $product) {
                continue;
            }
            $quantity = (int) $item['quantity'];
            $unit = round((float) $product->selling_price_ttc, 2);
            $lines[] = [
                'product' => $product,
                'quantity' => $quantity,
                'unit' => $unit,
                'total' => round($unit * $quantity, 2),
            ];
        }

        if ($lines === []) {
            return response()->json(['error' => 'Aucun produit disponible dans le panier.'], 422);
        }

        $order = DB::transaction(function () use ($data, $lines) {
            $sequence = StoreOrder::query()->count() + 1;
            $order = StoreOrder::query()->create([
                'reference' => 'MC-'.now()->format('Y').'-'.str_pad((string) $sequence, 4, '0', STR_PAD_LEFT),
                'customer_name' => trim($data['customerName']),
                'email' => trim($data['email']),
                'phone' => trim($data['phone']),
                'city' => trim($data['city']),
                'address' => trim($data['address']),
                'notes' => isset($data['notes']) ? trim((string) $data['notes']) : null,
                'status' => 'nouveau',
                'total_ttc' => round(collect($lines)->sum('total'), 2),
            ]);

            foreach ($lines as $line) {
                /** @var Product $product */
                $product = $line['product'];
                StoreOrderItem::query()->create([
                    'store_order_id' => $order->id,
                    'product_id' => $product->id,
                    'title' => $product->title,
                    'reference_code' => $product->reference,
                    'image' => $product->image,
                    'unit_price_ttc' => $line['unit'],
                    'quantity' => $line['quantity'],
                    'line_total' => $line['total'],
                ]);
            }

            return $order;
        });

        return response()->json(['order' => $this->catalog->orderPayload($order->refresh())], 201);
    }

    public function storeInquiry(Request $request): JsonResponse
    {
        $data = $request->validate([
            'type' => ['required', 'in:contact,devis_pro'],
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160'],
            'phone' => ['required', 'string', 'max:40'],
            'company' => ['nullable', 'string', 'max:160'],
            'city' => ['nullable', 'string', 'max:80'],
            'message' => ['required', 'string', 'max:2000'],
        ]);

        $inquiry = StoreInquiry::query()->create([
            'type' => $data['type'],
            'name' => trim($data['name']),
            'email' => trim($data['email']),
            'phone' => trim($data['phone']),
            'company' => isset($data['company']) ? trim((string) $data['company']) : null,
            'city' => isset($data['city']) ? trim((string) $data['city']) : null,
            'message' => trim($data['message']),
            'status' => 'nouveau',
        ]);

        return response()->json(['inquiry' => $this->catalog->inquiryPayload($inquiry)], 201);
    }

    public function trackOrder(Request $request): JsonResponse
    {
        $data = $request->validate([
            'reference' => ['required', 'string', 'max:40'],
            'email' => ['required', 'email', 'max:160'],
        ]);

        $order = StoreOrder::query()
            ->where('reference', trim($data['reference']))
            ->whereRaw('lower(email) = ?', [mb_strtolower(trim($data['email']))])
            ->first();

        if (! $order) {
            return response()->json(['error' => 'Aucune commande ne correspond à ces informations.'], 404);
        }

        return response()->json(['order' => $this->catalog->orderPayload($order)]);
    }
}
