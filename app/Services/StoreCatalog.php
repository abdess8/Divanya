<?php

namespace App\Services;

use App\Models\CompanySetting;
use App\Models\Product;
use App\Models\StoreBanner;
use App\Models\StoreCollection;
use App\Models\StoreFeaturedProduct;
use App\Models\StoreInquiry;
use App\Models\StoreMenuItem;
use App\Models\StoreOrder;
use App\Models\StoreOrderItem;
use App\Models\StoreSetting;
use App\Models\StoreSlide;
use App\Models\StoreTrustItem;

class StoreCatalog
{
    public function home(): array
    {
        return [
            'settings' => $this->settingsPayload(StoreSetting::current()),
            'slides' => StoreSlide::query()->where('is_active', true)->orderBy('sort_order')->orderBy('id')->get()
                ->map(fn (StoreSlide $slide) => $this->slidePayload($slide))->values(),
            'collections' => StoreCollection::query()->where('is_active', true)->where('show_on_home', true)->orderBy('sort_order')->orderBy('id')->get()
                ->map(fn (StoreCollection $collection) => $this->collectionPayload($collection))->values(),
            'featured' => $this->featuredProducts(),
            'banners' => StoreBanner::query()->where('is_active', true)->orderBy('id')->get()
                ->map(fn (StoreBanner $banner) => $this->bannerPayload($banner))->values(),
            'menus' => StoreMenuItem::query()->where('is_active', true)->orderBy('sort_order')->orderBy('id')->get()
                ->map(fn (StoreMenuItem $item) => $this->menuPayload($item))->values(),
            'trust' => StoreTrustItem::query()->where('is_active', true)->orderBy('sort_order')->orderBy('id')->get()
                ->map(fn (StoreTrustItem $item) => $this->trustPayload($item))->values(),
            'categories' => Product::query()->where('active', true)->distinct()->orderBy('category')->pluck('category')->values(),
        ];
    }

    public function admin(): array
    {
        return [
            'settings' => $this->settingsPayload(StoreSetting::current()),
            'slides' => StoreSlide::query()->orderBy('sort_order')->orderBy('id')->get()->map(fn (StoreSlide $slide) => $this->slidePayload($slide))->values(),
            'collections' => StoreCollection::query()->orderBy('sort_order')->orderBy('id')->get()->map(fn (StoreCollection $collection) => $this->collectionPayload($collection))->values(),
            'featured' => StoreFeaturedProduct::query()->with('product')->orderBy('sort_order')->orderBy('id')->get()->map(function (StoreFeaturedProduct $row) {
                return [
                    'id' => $row->id,
                    'productId' => $row->product_id,
                    'badge' => $row->badge,
                    'sortOrder' => $row->sort_order,
                    'product' => $row->product ? $this->productPayload($row->product, $row->badge) : null,
                ];
            })->values(),
            'banners' => StoreBanner::query()->orderBy('id')->get()->map(fn (StoreBanner $banner) => $this->bannerPayload($banner))->values(),
            'menus' => StoreMenuItem::query()->orderBy('sort_order')->orderBy('id')->get()->map(fn (StoreMenuItem $item) => $this->menuPayload($item))->values(),
            'trust' => StoreTrustItem::query()->orderBy('sort_order')->orderBy('id')->get()->map(fn (StoreTrustItem $item) => $this->trustPayload($item))->values(),
            'catalog' => Product::query()->orderBy('title')->get()->map(fn (Product $product) => $this->productPayload($product) + [
                'active' => (bool) $product->active,
            ])->values(),
            'categories' => Product::query()->distinct()->orderBy('category')->pluck('category')->values(),
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function searchProducts(?string $term, ?string $category): array
    {
        $query = Product::query()->where('active', true)->orderBy('title');

        if ($category) {
            $query->where('category', $category);
        }

        $term = trim((string) $term);
        if ($term !== '') {
            $like = '%'.addcslashes($term, '%_\\').'%';
            $query->where(function ($inner) use ($like) {
                $inner->where('title', 'like', $like)
                    ->orWhere('reference', 'like', $like)
                    ->orWhere('category', 'like', $like)
                    ->orWhere('subcategory', 'like', $like)
                    ->orWhere('description', 'like', $like)
                    ->orWhere('material', 'like', $like)
                    ->orWhere('color', 'like', $like);
            });
        }

        return $query->limit(80)->get()->map(fn (Product $product) => $this->productPayload($product))->all();
    }

    public function publicProduct(Product $product): ?array
    {
        if (! $product->active) {
            return null;
        }

        $badge = StoreFeaturedProduct::query()->where('product_id', $product->id)->value('badge');

        return $this->productPayload($product, $badge);
    }

    /**
     * @return array{collection: array<string, mixed>, products: list<array<string, mixed>>}|null
     */
    public function collectionPage(string $slug): ?array
    {
        $collection = StoreCollection::query()->where('slug', $slug)->where('is_active', true)->first();
        if (! $collection) {
            return null;
        }

        return [
            'collection' => $this->collectionPayload($collection),
            'products' => $this->productsForCollection($collection),
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function productsForCollection(StoreCollection $collection): array
    {
        $query = Product::query()->where('active', true)->orderBy('title');
        if ($collection->product_category) {
            $category = $collection->product_category;
            $query->where(function ($inner) use ($category) {
                $inner->where('category', $category)->orWhere('subcategory', $category);
            });
        }

        return $query->get()->map(fn (Product $product) => $this->productPayload($product))->all();
    }

    public function orderPayload(StoreOrder $order): array
    {
        $order->loadMissing('items');

        return [
            'id' => $order->id,
            'reference' => $order->reference,
            'customerName' => $order->customer_name,
            'email' => $order->email,
            'phone' => $order->phone,
            'city' => $order->city,
            'address' => $order->address,
            'notes' => $order->notes,
            'status' => $order->status,
            'totalTTC' => (float) $order->total_ttc,
            'createdAt' => $order->created_at?->toIso8601String(),
            'items' => $order->items->map(fn (StoreOrderItem $item) => [
                'id' => $item->id,
                'productId' => $item->product_id,
                'title' => $item->title,
                'reference' => $item->reference_code,
                'image' => $item->image,
                'unitPriceTTC' => (float) $item->unit_price_ttc,
                'quantity' => $item->quantity,
                'lineTotal' => (float) $item->line_total,
            ])->values(),
        ];
    }

    public function inquiryPayload(StoreInquiry $inquiry): array
    {
        return [
            'id' => $inquiry->id,
            'type' => $inquiry->type,
            'name' => $inquiry->name,
            'email' => $inquiry->email,
            'phone' => $inquiry->phone,
            'company' => $inquiry->company,
            'city' => $inquiry->city,
            'message' => $inquiry->message,
            'status' => $inquiry->status,
            'createdAt' => $inquiry->created_at?->toIso8601String(),
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function featuredProducts(): array
    {
        $rows = StoreFeaturedProduct::query()->with('product')->orderBy('sort_order')->orderBy('id')->get();
        $items = [];
        foreach ($rows as $row) {
            if (! $row->product || ! $row->product->active) {
                continue;
            }
            $items[] = $this->productPayload($row->product, $row->badge);
        }

        if ($items !== []) {
            return $items;
        }

        return Product::query()->where('active', true)->orderBy('title')->limit(6)->get()
            ->map(fn (Product $product) => $this->productPayload($product))
            ->all();
    }

    public function settingsPayload(StoreSetting $settings): array
    {
        return [
            'brandName' => $settings->brand_name,
            'brandSubtitle' => $settings->brand_subtitle,
            'searchPlaceholder' => $settings->search_placeholder,
            'currencyLabel' => $settings->currency_label,
            'contactEmail' => $settings->contact_email,
            'contactPhone' => $settings->contact_phone,
            'contactAddress' => $settings->contact_address,
            'contactCity' => $settings->contact_city,
            'aboutTitle' => $settings->about_title,
            'aboutBody' => $settings->about_body,
            'proTitle' => $settings->pro_title,
            'proIntro' => $settings->pro_intro,
            'proPoints' => array_values($settings->pro_points ?? []),
            'sectionKicker' => $settings->section_kicker,
            'sectionTitle' => $settings->section_title,
            'collectionsTitle' => $settings->collections_title,
            'footerText' => $settings->footer_text,
            'logoUrl' => CompanySetting::query()->find(1)?->logo_url ?: '/divanya-logo-transparent.png',
        ];
    }

    public function slidePayload(StoreSlide $slide): array
    {
        return [
            'id' => $slide->id,
            'eyebrow' => $slide->eyebrow,
            'title' => $slide->title,
            'subtitle' => $slide->subtitle,
            'mobileSubtitle' => $slide->mobile_subtitle,
            'image' => $slide->image,
            'primaryLabel' => $slide->primary_label,
            'primaryHref' => $slide->primary_href,
            'secondaryLabel' => $slide->secondary_label,
            'secondaryHref' => $slide->secondary_href,
            'sortOrder' => $slide->sort_order,
            'isActive' => $slide->is_active,
        ];
    }

    public function collectionPayload(StoreCollection $collection): array
    {
        return [
            'id' => $collection->id,
            'name' => $collection->name,
            'slug' => $collection->slug,
            'description' => $collection->description,
            'image' => $collection->image,
            'productCategory' => $collection->product_category,
            'sortOrder' => $collection->sort_order,
            'isActive' => $collection->is_active,
            'showOnHome' => $collection->show_on_home,
        ];
    }

    public function bannerPayload(StoreBanner $banner): array
    {
        return [
            'id' => $banner->id,
            'slot' => $banner->slot,
            'eyebrow' => $banner->eyebrow,
            'title' => $banner->title,
            'mobileTitle' => $banner->mobile_title,
            'subtitle' => $banner->subtitle,
            'body' => $banner->body,
            'image' => $banner->image,
            'ctaLabel' => $banner->cta_label,
            'ctaHref' => $banner->cta_href,
            'points' => array_values($banner->points ?? []),
            'isActive' => $banner->is_active,
        ];
    }

    public function menuPayload(StoreMenuItem $item): array
    {
        return [
            'id' => $item->id,
            'label' => $item->label,
            'href' => $item->href,
            'style' => $item->style,
            'sortOrder' => $item->sort_order,
            'isActive' => $item->is_active,
        ];
    }

    public function trustPayload(StoreTrustItem $item): array
    {
        return [
            'id' => $item->id,
            'icon' => $item->icon,
            'title' => $item->title,
            'subtitle' => $item->subtitle,
            'sortOrder' => $item->sort_order,
            'isActive' => $item->is_active,
        ];
    }

    public function productPayload(Product $product, ?string $badge = null): array
    {
        return [
            'id' => $product->id,
            'reference' => $product->reference,
            'title' => $product->title,
            'category' => $product->category,
            'subcategory' => $product->subcategory,
            'description' => $product->description,
            'shortDescription' => $product->short_description,
            'image' => $product->image,
            'additionalImages' => $product->additional_images ?? [],
            'unit' => $product->unit,
            'sellingPriceHT' => (float) $product->selling_price_ht,
            'vat' => (float) $product->vat,
            'sellingPriceTTC' => (float) $product->selling_price_ttc,
            'dimensions' => $product->dimensions,
            'material' => $product->material,
            'color' => $product->color,
            'brand' => $product->brand,
            'stockStatus' => $product->stock_status,
            'badge' => $badge,
        ];
    }
}
