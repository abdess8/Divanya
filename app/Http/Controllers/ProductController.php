<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProductRequest;
use App\Http\Resources\ProductResource;
use App\Models\CompanySetting;
use App\Models\Product;
use App\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ProductController extends Controller
{
    public function __construct(private readonly AuditService $audit) {}

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Product::class);

        return response()->json(ProductResource::collection(Product::query()->latest()->get())->resolve());
    }

    public function show(Product $product): JsonResponse
    {
        $this->authorize('view', $product);
        return response()->json((new ProductResource($product))->resolve());
    }

    public function store(ProductRequest $request): JsonResponse
    {
        $this->authorize('create', Product::class);
        if ($this->referenceExists($request->string('reference')->trim()->toString())) {
            return response()->json(['error' => "La référence {$request->input('reference')} existe déjà"], 409);
        }
        $data = $this->attributes($request->validated(), true);
        $product = Product::query()->create(['id' => 'prod-'.Str::lower((string) Str::ulid())] + $data);
        $this->audit->record($request, 'Création produit', 'Produit', $product->id, "{$product->reference} - {$product->title}");

        return response()->json((new ProductResource($product))->resolve(), 201);
    }

    public function update(ProductRequest $request, Product $product): JsonResponse
    {
        $this->authorize('update', $product);
        if ($request->has('reference') && $this->referenceExists($request->string('reference')->trim()->toString(), $product->id)) {
            return response()->json(['error' => "La référence {$request->input('reference')} existe déjà"], 409);
        }
        $product->update($this->attributes($request->validated(), false, $product));
        $this->audit->record($request, 'Modification produit', 'Produit', $product->id, $product->title);

        return response()->json((new ProductResource($product->refresh()))->resolve());
    }

    public function destroy(Request $request, Product $product): JsonResponse
    {
        $this->authorize('delete', $product);
        if ($product->quotationItems()->exists()) {
            return response()->json(['error' => 'Ce produit est utilisé dans un devis et ne peut pas être supprimé.'], 409);
        }

        $id = $product->id;
        $label = "{$product->reference} - {$product->title}";
        $product->delete();
        $this->audit->record($request, 'Suppression produit', 'Produit', $id, $label);

        return response()->json(['success' => true, 'deletedId' => $id]);
    }

    private function attributes(array $input, bool $creating, ?Product $product = null): array
    {
        $map = [
            'shortDescription' => 'short_description', 'additionalImages' => 'additional_images',
            'purchasePrice' => 'purchase_price', 'sellingPriceHT' => 'selling_price_ht',
            'sellingPriceTTC' => 'selling_price_ttc', 'stockStatus' => 'stock_status',
        ];
        $data = [];
        foreach ($input as $key => $value) {
            $data[$map[$key] ?? $key] = is_string($value) ? trim($value) : $value;
        }

        $vat = (float) ($data['vat'] ?? $product?->vat ?? CompanySetting::singleton()->default_vat);
        $price = (float) ($data['selling_price_ht'] ?? $product?->selling_price_ht ?? 0);
        $data['vat'] = $vat;
        if (! array_key_exists('selling_price_ttc', $data) || $data['selling_price_ttc'] === null) {
            $data['selling_price_ttc'] = round($price * (1 + $vat), 2);
        }

        // Les valeurs envoyées priment ; les valeurs par défaut ne comblent que les champs absents.
        return $data + ($creating ? [
            'category' => 'Salon', 'description' => '', 'image' => 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80',
            'unit' => 'Pièce', 'stock_status' => 'En stock', 'active' => true,
        ] : []);
    }

    private function referenceExists(string $reference, ?string $exceptId = null): bool
    {
        return Product::query()
            ->whereRaw('LOWER(reference) = ?', [mb_strtolower($reference)])
            ->when($exceptId, fn ($query) => $query->where('id', '!=', $exceptId))
            ->exists();
    }
}
