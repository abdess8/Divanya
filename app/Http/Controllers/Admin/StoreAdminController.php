<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\StoreBanner;
use App\Models\StoreCollection;
use App\Models\StoreFeaturedProduct;
use App\Models\StoreInquiry;
use App\Models\StoreMenuItem;
use App\Models\StoreOrder;
use App\Models\StoreSetting;
use App\Models\StoreSlide;
use App\Models\StoreTrustItem;
use App\Services\AuditService;
use App\Services\StoreCatalog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class StoreAdminController extends Controller
{
    public function __construct(
        private readonly StoreCatalog $catalog,
        private readonly AuditService $audit,
    ) {}

    public function show(): JsonResponse
    {
        return response()->json($this->catalog->admin());
    }

    public function updateSettings(Request $request): JsonResponse
    {
        $data = $request->validate([
            'brandName' => ['required', 'string', 'max:80'],
            'brandSubtitle' => ['required', 'string', 'max:80'],
            'searchPlaceholder' => ['required', 'string', 'max:180'],
            'currencyLabel' => ['required', 'string', 'max:12'],
            'contactEmail' => ['required', 'email', 'max:160'],
            'contactPhone' => ['required', 'string', 'max:80'],
            'contactAddress' => ['required', 'string', 'max:255'],
            'contactCity' => ['required', 'string', 'max:80'],
            'aboutTitle' => ['required', 'string', 'max:160'],
            'aboutBody' => ['required', 'string', 'max:5000'],
            'proTitle' => ['required', 'string', 'max:160'],
            'proIntro' => ['required', 'string', 'max:1000'],
            'proPoints' => ['present', 'array', 'max:8'],
            'proPoints.*' => ['required', 'string', 'max:160'],
            'sectionKicker' => ['required', 'string', 'max:80'],
            'sectionTitle' => ['required', 'string', 'max:160'],
            'collectionsTitle' => ['required', 'string', 'max:160'],
            'footerText' => ['required', 'string', 'max:1000'],
        ]);

        $settings = StoreSetting::current();
        $settings->update([
            'brand_name' => trim($data['brandName']),
            'brand_subtitle' => trim($data['brandSubtitle']),
            'search_placeholder' => trim($data['searchPlaceholder']),
            'currency_label' => trim($data['currencyLabel']),
            'contact_email' => trim($data['contactEmail']),
            'contact_phone' => trim($data['contactPhone']),
            'contact_address' => trim($data['contactAddress']),
            'contact_city' => trim($data['contactCity']),
            'about_title' => trim($data['aboutTitle']),
            'about_body' => trim($data['aboutBody']),
            'pro_title' => trim($data['proTitle']),
            'pro_intro' => trim($data['proIntro']),
            'pro_points' => array_values($data['proPoints']),
            'section_kicker' => trim($data['sectionKicker']),
            'section_title' => trim($data['sectionTitle']),
            'collections_title' => trim($data['collectionsTitle']),
            'footer_text' => trim($data['footerText']),
        ]);
        $this->audit->record($request, 'Mise à jour des réglages boutique', 'Boutique', 'settings', $settings->brand_name);

        return response()->json(['settings' => $this->catalog->settingsPayload($settings->refresh())]);
    }

    public function updateSlides(Request $request): JsonResponse
    {
        $request->merge([
            'items' => collect($request->input('items', []))->map(function ($row) {
                if (! is_array($row)) {
                    return $row;
                }
                foreach (['mobileSubtitle', 'secondaryLabel', 'secondaryHref'] as $key) {
                    if (($row[$key] ?? null) === '') {
                        $row[$key] = null;
                    }
                }

                return $row;
            })->all(),
        ]);
        $rows = $request->validate([
            'items' => ['present', 'array', 'max:8'],
            'items.*.eyebrow' => ['required', 'string', 'max:80'],
            'items.*.title' => ['required', 'string', 'max:160'],
            'items.*.subtitle' => ['required', 'string', 'max:500'],
            'items.*.mobileSubtitle' => ['nullable', 'string', 'max:300'],
            'items.*.image' => ['required', 'string', 'max:2000'],
            'items.*.primaryLabel' => ['required', 'string', 'max:80'],
            'items.*.primaryHref' => ['required', 'string', 'max:255', 'regex:/^\//'],
            'items.*.secondaryLabel' => ['nullable', 'string', 'max:80'],
            'items.*.secondaryHref' => ['nullable', 'string', 'max:255', 'regex:/^\//'],
            'items.*.sortOrder' => ['nullable', 'integer', 'min:0', 'max:100'],
            'items.*.isActive' => ['nullable', 'boolean'],
        ])['items'];

        DB::transaction(function () use ($rows) {
            StoreSlide::query()->delete();
            foreach (array_values($rows) as $index => $row) {
                StoreSlide::query()->create([
                    'eyebrow' => trim($row['eyebrow']),
                    'title' => trim($row['title']),
                    'subtitle' => trim($row['subtitle']),
                    'mobile_subtitle' => $this->nullableString($row['mobileSubtitle'] ?? null),
                    'image' => trim($row['image']),
                    'primary_label' => trim($row['primaryLabel']),
                    'primary_href' => trim($row['primaryHref']),
                    'secondary_label' => $this->nullableString($row['secondaryLabel'] ?? null),
                    'secondary_href' => $this->nullableString($row['secondaryHref'] ?? null),
                    'sort_order' => $row['sortOrder'] ?? $index,
                    'is_active' => $row['isActive'] ?? true,
                ]);
            }
        });
        $this->audit->record($request, 'Mise à jour du diaporama boutique', 'Boutique', 'slides', 'Slides');

        return response()->json(['slides' => $this->catalog->admin()['slides']]);
    }

    public function updateCollections(Request $request): JsonResponse
    {
        $rows = $request->validate([
            'items' => ['present', 'array', 'max:12'],
            'items.*.name' => ['required', 'string', 'max:120'],
            'items.*.slug' => ['nullable', 'string', 'max:120'],
            'items.*.description' => ['required', 'string', 'max:500'],
            'items.*.image' => ['required', 'string', 'max:2000'],
            'items.*.productCategory' => ['nullable', 'string', 'max:120'],
            'items.*.sortOrder' => ['nullable', 'integer', 'min:0', 'max:100'],
            'items.*.isActive' => ['nullable', 'boolean'],
            'items.*.showOnHome' => ['nullable', 'boolean'],
        ])['items'];

        $used = [];
        DB::transaction(function () use ($rows, &$used) {
            StoreCollection::query()->delete();
            foreach (array_values($rows) as $index => $row) {
                $base = Str::slug($row['slug'] ?: $row['name']) ?: 'collection';
                $slug = $base;
                $n = 2;
                while (isset($used[$slug])) {
                    $slug = $base.'-'.$n;
                    $n++;
                }
                $used[$slug] = true;
                StoreCollection::query()->create([
                    'name' => trim($row['name']),
                    'slug' => $slug,
                    'description' => trim($row['description']),
                    'image' => trim($row['image']),
                    'product_category' => $this->nullableString($row['productCategory'] ?? null),
                    'sort_order' => $row['sortOrder'] ?? $index,
                    'is_active' => $row['isActive'] ?? true,
                    'show_on_home' => $row['showOnHome'] ?? true,
                ]);
            }
        });
        $this->audit->record($request, 'Mise à jour des collections boutique', 'Boutique', 'collections', 'Collections');

        return response()->json(['collections' => $this->catalog->admin()['collections']]);
    }

    public function updateFeatured(Request $request): JsonResponse
    {
        $rows = $request->validate([
            'items' => ['present', 'array', 'max:24'],
            'items.*.productId' => ['required', 'string', 'distinct', 'exists:products,id'],
            'items.*.badge' => ['nullable', 'string', 'max:40'],
            'items.*.sortOrder' => ['nullable', 'integer', 'min:0', 'max:100'],
        ])['items'];

        DB::transaction(function () use ($rows) {
            StoreFeaturedProduct::query()->delete();
            foreach (array_values($rows) as $index => $row) {
                StoreFeaturedProduct::query()->create([
                    'product_id' => $row['productId'],
                    'badge' => $this->nullableString($row['badge'] ?? null),
                    'sort_order' => $row['sortOrder'] ?? $index,
                ]);
            }
        });
        $this->audit->record($request, 'Mise à jour de la sélection boutique', 'Boutique', 'featured', 'Sélection');

        return response()->json(['featured' => $this->catalog->admin()['featured']]);
    }

    public function updateBanners(Request $request): JsonResponse
    {
        $request->merge([
            'items' => collect($request->input('items', []))->map(function ($row) {
                if (! is_array($row)) {
                    return $row;
                }
                foreach (['eyebrow', 'mobileTitle', 'subtitle', 'body', 'image', 'ctaLabel', 'ctaHref'] as $key) {
                    if (($row[$key] ?? null) === '') {
                        $row[$key] = null;
                    }
                }

                return $row;
            })->all(),
        ]);
        $rows = $request->validate([
            'items' => ['present', 'array', 'max:6'],
            'items.*.slot' => ['required', 'string', 'in:inspirations,professionnels', 'distinct'],
            'items.*.eyebrow' => ['nullable', 'string', 'max:80'],
            'items.*.title' => ['required', 'string', 'max:160'],
            'items.*.mobileTitle' => ['nullable', 'string', 'max:160'],
            'items.*.subtitle' => ['nullable', 'string', 'max:500'],
            'items.*.body' => ['nullable', 'string', 'max:1000'],
            'items.*.image' => ['nullable', 'string', 'max:2000'],
            'items.*.ctaLabel' => ['nullable', 'string', 'max:80'],
            'items.*.ctaHref' => ['nullable', 'string', 'max:255', 'regex:/^\//'],
            'items.*.points' => ['nullable', 'array', 'max:8'],
            'items.*.points.*' => ['required', 'string', 'max:160'],
            'items.*.isActive' => ['nullable', 'boolean'],
        ])['items'];

        DB::transaction(function () use ($rows) {
            StoreBanner::query()->delete();
            foreach ($rows as $row) {
                StoreBanner::query()->create([
                    'slot' => $row['slot'],
                    'eyebrow' => $this->nullableString($row['eyebrow'] ?? null),
                    'title' => trim($row['title']),
                    'mobile_title' => $this->nullableString($row['mobileTitle'] ?? null),
                    'subtitle' => $this->nullableString($row['subtitle'] ?? null),
                    'body' => $this->nullableString($row['body'] ?? null),
                    'image' => $this->nullableString($row['image'] ?? null),
                    'cta_label' => $this->nullableString($row['ctaLabel'] ?? null),
                    'cta_href' => $this->nullableString($row['ctaHref'] ?? null),
                    'points' => array_values($row['points'] ?? []),
                    'is_active' => $row['isActive'] ?? true,
                ]);
            }
        });
        $this->audit->record($request, 'Mise à jour des bannières boutique', 'Boutique', 'banners', 'Bannières');

        return response()->json(['banners' => $this->catalog->admin()['banners']]);
    }

    public function updateMenus(Request $request): JsonResponse
    {
        $rows = $request->validate([
            'items' => ['present', 'array', 'max:16'],
            'items.*.label' => ['required', 'string', 'max:80'],
            'items.*.href' => ['required', 'string', 'max:255', 'regex:/^\//'],
            'items.*.style' => ['required', 'in:link,cta'],
            'items.*.sortOrder' => ['nullable', 'integer', 'min:0', 'max:100'],
            'items.*.isActive' => ['nullable', 'boolean'],
        ])['items'];

        DB::transaction(function () use ($rows) {
            StoreMenuItem::query()->delete();
            foreach (array_values($rows) as $index => $row) {
                StoreMenuItem::query()->create([
                    'label' => trim($row['label']),
                    'href' => trim($row['href']),
                    'style' => $row['style'],
                    'sort_order' => $row['sortOrder'] ?? $index,
                    'is_active' => $row['isActive'] ?? true,
                ]);
            }
        });
        $this->audit->record($request, 'Mise à jour du menu boutique', 'Boutique', 'menus', 'Menu');

        return response()->json(['menus' => $this->catalog->admin()['menus']]);
    }

    public function updateTrust(Request $request): JsonResponse
    {
        $rows = $request->validate([
            'items' => ['present', 'array', 'max:6'],
            'items.*.icon' => ['required', 'in:truck,shield,headset,gem'],
            'items.*.title' => ['required', 'string', 'max:80'],
            'items.*.subtitle' => ['required', 'string', 'max:120'],
            'items.*.sortOrder' => ['nullable', 'integer', 'min:0', 'max:100'],
            'items.*.isActive' => ['nullable', 'boolean'],
        ])['items'];

        DB::transaction(function () use ($rows) {
            StoreTrustItem::query()->delete();
            foreach (array_values($rows) as $index => $row) {
                StoreTrustItem::query()->create([
                    'icon' => $row['icon'],
                    'title' => trim($row['title']),
                    'subtitle' => trim($row['subtitle']),
                    'sort_order' => $row['sortOrder'] ?? $index,
                    'is_active' => $row['isActive'] ?? true,
                ]);
            }
        });
        $this->audit->record($request, 'Mise à jour des garanties boutique', 'Boutique', 'trust', 'Garanties');

        return response()->json(['trust' => $this->catalog->admin()['trust']]);
    }

    public function orders(): JsonResponse
    {
        $orders = StoreOrder::query()->with('items')->latest()->limit(100)->get()
            ->map(fn (StoreOrder $order) => $this->catalog->orderPayload($order))
            ->values();

        return response()->json($orders);
    }

    public function updateOrder(Request $request, StoreOrder $order): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:nouveau,confirme,prepare,expedie,livre,annule'],
        ]);
        $order->update(['status' => $data['status']]);
        $this->audit->record($request, 'Mise à jour commande boutique', 'Boutique', (string) $order->id, $order->reference);

        return response()->json(['order' => $this->catalog->orderPayload($order->refresh())]);
    }

    public function inquiries(): JsonResponse
    {
        $rows = StoreInquiry::query()->latest()->limit(100)->get()
            ->map(fn (StoreInquiry $inquiry) => $this->catalog->inquiryPayload($inquiry))
            ->values();

        return response()->json($rows);
    }

    public function updateInquiry(Request $request, StoreInquiry $inquiry): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'in:nouveau,traite'],
        ]);
        $inquiry->update(['status' => $data['status']]);
        $this->audit->record($request, 'Mise à jour demande boutique', 'Boutique', (string) $inquiry->id, $inquiry->email);

        return response()->json(['inquiry' => $this->catalog->inquiryPayload($inquiry->refresh())]);
    }

    private function nullableString(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }
        $trimmed = trim($value);

        return $trimmed === '' ? null : $trimmed;
    }
}
