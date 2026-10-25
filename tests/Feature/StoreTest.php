<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\User;
use Database\Seeders\CrmDemoSeeder;
use Database\Seeders\StoreSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StoreTest extends TestCase
{
    use RefreshDatabase;

    private User $directrice;

    private User $commercial;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CrmDemoSeeder::class);
        $this->seed(StoreSeeder::class);
        $this->directrice = User::query()->findOrFail('usr-1');
        $this->commercial = User::query()->findOrFail('usr-2');
    }

    public function test_public_store_uses_catalogue_products_without_purchase_prices(): void
    {
        $response = $this->getJson('/api/store');

        $response->assertOk()
            ->assertJsonPath('settings.brandName', 'Divanya Luxury')
            ->assertJsonPath('collections.0.slug', 'pierre-souple')
            ->assertJsonPath('featured.0.id', 'prod-1')
            ->assertJsonPath('featured.0.badge', 'Nouveau');

        $this->assertStringNotContainsString('purchasePrice', $response->getContent());
        $this->assertStringNotContainsString('purchase_price', $response->getContent());

        $this->getJson('/api/store/collections/pierre-souple')
            ->assertOk()
            ->assertJsonPath('products.0.category', 'Salon');

        $this->getJson('/api/store/products/prod-1')
            ->assertOk()
            ->assertJsonPath('reference', 'DIV-SOF-001');

        Product::query()->whereKey('prod-8')->update(['active' => false]);
        $this->getJson('/api/store/products/prod-8')->assertNotFound();
        $this->getJson('/api/products')->assertUnauthorized();
    }

    public function test_guest_order_uses_catalogue_price_and_can_be_tracked(): void
    {
        $created = $this->postJson('/api/store/orders', [
            'customerName' => 'Amina El Fassi',
            'email' => 'amina@example.test',
            'phone' => '0600000000',
            'city' => 'Casablanca',
            'address' => 'Rue des Palmiers',
            'items' => [
                ['productId' => 'prod-1', 'quantity' => 2, 'unitPrice' => 1],
            ],
        ])->assertCreated();

        $this->assertEquals(20400, $created->json('order.totalTTC'));
        $reference = $created->json('order.reference');

        $this->getJson('/api/store/orders/track?reference='.$reference.'&email=amina@example.test')
            ->assertOk()
            ->assertJsonPath('order.reference', $reference);

        $this->postJson('/api/store/orders', [
            'customerName' => 'Amina El Fassi',
            'email' => 'amina@example.test',
            'phone' => '0600000000',
            'city' => 'Casablanca',
            'address' => 'Rue des Palmiers',
            'items' => [['productId' => 'missing', 'quantity' => 1]],
        ])->assertStatus(422);

        $this->postJson('/api/store/inquiries', [
            'type' => 'devis_pro',
            'name' => 'Mehdi Kabbaj',
            'email' => 'mehdi@example.test',
            'phone' => '0611111111',
            'company' => 'Atelier K',
            'message' => 'Besoin d’un devis pour une villa.',
        ])->assertCreated();
    }

    public function test_store_admin_is_restricted_and_updates_collections(): void
    {
        $this->getJson('/api/store/admin')->assertUnauthorized();

        $this->actingAs($this->commercial)
            ->putJson('/api/store/admin/collections', ['items' => []])
            ->assertForbidden();

        $this->actingAs($this->directrice)
            ->putJson('/api/store/admin/collections', [
                'items' => [[
                    'name' => 'Pierre du Maroc',
                    'slug' => 'pierre-du-maroc',
                    'description' => 'Surfaces minérales.',
                    'image' => '/store/pierre-souple.jpg',
                    'productCategory' => 'Salon',
                    'sortOrder' => 0,
                    'isActive' => true,
                    'showOnHome' => true,
                ]],
            ])->assertOk()
            ->assertJsonPath('collections.0.name', 'Pierre du Maroc');

        $this->getJson('/api/store/collections/pierre-du-maroc')
            ->assertOk()
            ->assertJsonPath('collection.name', 'Pierre du Maroc')
            ->assertJsonPath('products.0.category', 'Salon');

        $this->actingAs($this->directrice)
            ->getJson('/api/store/admin/inquiries')
            ->assertOk();
    }
}
