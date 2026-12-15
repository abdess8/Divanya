<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use App\Models\User;
use Database\Seeders\CrmDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CrmApiTest extends TestCase
{
    use RefreshDatabase;

    private User $directrice;

    private User $commercial;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CrmDemoSeeder::class);
        $this->directrice = User::query()->findOrFail('usr-1');
        $this->commercial = User::query()->findOrFail('usr-2');
    }

    public function test_health_and_public_quotation_are_unauthenticated_but_private_lists_are_not(): void
    {
        $this->getJson('/api/health')->assertOk()->assertJsonPath('status', 'ok');
        $this->getJson('/api/quotations/public/d8f92a7e9301bc42e61')
            ->assertOk()
            ->assertJsonStructure(['quotation' => ['quotationNumber', 'items'], 'companySettings' => ['companyName']]);
        $this->getJson('/api/products')->assertUnauthorized()->assertJsonStructure(['error']);
        $this->getJson('/api/quotations/public/not-a-real-public-token')
            ->assertNotFound();
    }

    public function test_authenticated_reads_return_unwrapped_frontend_contracts(): void
    {
        $this->actingAs($this->commercial);

        $this->getJson('/api/products')->assertOk()->assertJsonStructure([['id', 'sellingPriceHT']])->assertJsonMissingPath('data');
        $this->getJson('/api/customers')->assertOk()->assertJsonStructure([['companyName', 'contactName']]);
        $this->getJson('/api/opportunities')->assertOk()->assertJsonStructure([['projectName', 'clientId', 'weightedValue', 'activities']]);
        $this->getJson('/api/quotations')->assertOk()->assertJsonStructure([['quotationNumber', 'customer', 'items']]);
        $this->getJson('/api/settings')->assertOk()->assertJsonPath('companyName', 'GROUPE DIVANYA LUXURY');
    }

    public function test_directrice_can_crud_products_and_import_with_report_and_audit(): void
    {
        $this->actingAs($this->directrice);
        $created = $this->postJson('/api/products', [
            'reference' => 'DIV-API-1', 'title' => 'Fauteuil API', 'sellingPriceHT' => 1000,
        ])->assertCreated()->assertJsonPath('sellingPriceTTC', 1200)->json();

        $this->postJson('/api/products', [
            'reference' => 'DIV-API-3', 'title' => 'Commode API', 'sellingPriceHT' => 1000,
            'category' => 'Chambre & Suite', 'image' => 'https://divanya.ma/commode.jpg', 'description' => 'Commode en laque',
        ])->assertCreated()
            ->assertJsonPath('category', 'Chambre & Suite')
            ->assertJsonPath('image', 'https://divanya.ma/commode.jpg')
            ->assertJsonPath('description', 'Commode en laque');
        $this->assertSame('Salon', $created['category']);

        $this->putJson('/api/products/'.$created['id'], ['sellingPriceHT' => 1500, 'vat' => 0.1])
            ->assertOk()->assertJsonPath('sellingPriceTTC', 1650);
        $this->postJson('/api/products/import', ['items' => [
            ['reference' => 'DIV-API-1', 'title' => 'Fauteuil importé', 'price_ht' => 2000],
            ['reference' => 'DIV-API-2', 'title' => 'Canapé importé', 'price_ht' => 3000],
            ['reference' => '', 'title' => 'Erreur', 'price_ht' => 0],
        ]])->assertOk()
            ->assertJsonPath('totalRows', 3)
            ->assertJsonPath('importedCount', 1)
            ->assertJsonPath('updatedCount', 1)
            ->assertJsonPath('errorsCount', 1);
        $this->deleteJson('/api/products/'.$created['id'])->assertOk()->assertJsonPath('deletedId', $created['id']);
        $this->assertTrue(AuditLog::query()->where('action', 'Import en masse de produits')->exists());
    }

    public function test_directrice_can_crud_customers_and_opportunities_with_activity_duplicate_and_archive(): void
    {
        $this->actingAs($this->directrice);
        $customer = $this->postJson('/api/customers', [
            'companyName' => 'Client API', 'contactName' => 'Contact API', 'email' => 'contact@example.test',
        ])->assertCreated()->json();
        $this->putJson('/api/customers/'.$customer['id'], ['city' => 'Rabat'])->assertJsonPath('city', 'Rabat');

        $opportunity = $this->postJson('/api/opportunities', [
            'title' => 'Projet API', 'customerId' => $customer['id'], 'estimatedValue' => 12000, 'probability' => 25,
        ])->assertCreated()->assertJsonPath('weightedValue', 3000)->json();
        $this->postJson("/api/opportunities/{$opportunity['id']}/activity", ['type' => 'note', 'title' => 'Relance'])
            ->assertOk()->assertJsonPath('activities.0.title', 'Relance');
        $this->postJson("/api/opportunities/{$opportunity['id']}/archive")
            ->assertOk()->assertJsonPath('archived', true);
        $copy = $this->postJson("/api/opportunities/{$opportunity['id']}/duplicate")
            ->assertCreated()->assertJsonPath('status', 'Nouveau contact')->json();
        $this->deleteJson("/api/opportunities/{$copy['id']}")->assertOk();
        $this->deleteJson("/api/opportunities/{$opportunity['id']}")->assertOk();
        $this->deleteJson("/api/customers/{$customer['id']}")->assertOk();
    }

    public function test_quotation_totals_numbering_duplication_and_public_link_are_server_controlled(): void
    {
        $this->actingAs($this->directrice);
        // unitPriceHT 1000 → TTC 1200 × qty 2 = 2400 products TTC
        // delivery 100 TTC → total TTC 2500; VAT included = 2400 × 0.2/1.2 = 400; HT = 2000
        $quotation = $this->postJson('/api/quotations', [
            'customerId' => 'cust-2',
            'items' => [[
                'productId' => 'prod-1', 'reference' => 'DIV-SAL-001', 'title' => 'Canapé',
                'description' => '', 'image' => '', 'unit' => 'Pièce', 'unitPriceHT' => 1000, 'quantity' => 2,
            ]],
            'deliveryFee' => 100,
            'deliveryIncluded' => false,
            'vatRate' => 0.2,
            'totalHT' => 1,
            'totalTTC' => 1,
        ])->assertCreated()
            ->assertJsonPath('totalHT', 2000)
            ->assertJsonPath('vatAmount', 400)
            ->assertJsonPath('totalTTC', 2500)
            ->assertJsonPath('productsTotalTTC', 2400)
            ->assertJsonPath('quotationNumber', 'DEV-2026-0009')
            ->json();

        $this->assertSame(64, strlen($quotation['publicToken']));
        $this->putJson("/api/quotations/{$quotation['id']}", [
            'deliveryIncluded' => true,
        ])->assertOk()->assertJsonPath('totalHT', 2000)->assertJsonPath('totalTTC', 2400);
        $copy = $this->postJson("/api/quotations/{$quotation['id']}/duplicate")
            ->assertCreated()->assertJsonPath('quotationNumber', 'DEV-2026-0010')->json();
        $this->postJson("/api/quotations/{$quotation['id']}/public-link", ['enabled' => false])
            ->assertOk()->assertJsonPath('publicLinkEnabled', false);
        $this->getJson('/api/quotations/public/'.$quotation['publicToken'])->assertNotFound()->assertJsonStructure(['error']);
        $this->deleteJson("/api/quotations/{$copy['id']}")->assertOk();
    }

    public function test_quotation_line_discount_applies_on_ttc_prices(): void
    {
        $this->actingAs($this->directrice);
        // unitPriceTTC 10000, qty 1, remise 10% → final 9000
        // VAT included = 9000 × 0.2/1.2 = 1500; HT = 7500; total TTC = 9000
        $this->postJson('/api/quotations', [
            'customerId' => 'cust-2',
            'items' => [[
                'productId' => 'prod-1', 'reference' => 'DIV-SAL-001', 'title' => 'Canapé',
                'description' => '', 'image' => '', 'unit' => 'Pièce',
                'unitPriceTTC' => 10000, 'quantity' => 1, 'discountPercent' => 10,
            ]],
            'deliveryIncluded' => true,
            'vatRate' => 0.2,
        ])->assertCreated()
            ->assertJsonPath('productsTotalTTC', 9000)
            ->assertJsonPath('discountPercent', 0)
            ->assertJsonPath('discountAmount', 0)
            ->assertJsonPath('vatAmount', 1500)
            ->assertJsonPath('totalTTC', 9000)
            ->assertJsonPath('items.0.unitPriceTTC', 10000)
            ->assertJsonPath('items.0.discountPercent', 10)
            ->assertJsonPath('items.0.finalPriceTTC', 9000);
    }

    public function test_quotation_required_line_calculation_cases(): void
    {
        $this->actingAs($this->directrice);
        // Cases 1–5 + delivery 100 → products 25300, vat 4216.67, total 25400
        $this->postJson('/api/quotations', [
            'customerId' => 'cust-2',
            'items' => [
                [
                    'productId' => 'prod-1', 'reference' => 'A1', 'title' => 'Article 1',
                    'description' => '', 'image' => '', 'unit' => 'Pièce',
                    'unitPriceTTC' => 10000, 'quantity' => 1, 'discountPercent' => 10,
                ],
                [
                    'productId' => 'prod-2', 'reference' => 'A2', 'title' => 'Article 2',
                    'description' => '', 'image' => '', 'unit' => 'Pièce',
                    'unitPriceTTC' => 5000, 'quantity' => 2, 'discountPercent' => 5,
                ],
                [
                    'productId' => 'prod-3', 'reference' => 'A3', 'title' => 'Article 3',
                    'description' => '', 'image' => '', 'unit' => 'Pièce',
                    'unitPriceTTC' => 8000, 'quantity' => 1, 'discountPercent' => 15,
                ],
            ],
            'deliveryFee' => 100,
            'deliveryIncluded' => false,
            'vatRate' => 0.2,
        ])->assertCreated()
            ->assertJsonPath('items.0.finalPriceTTC', 9000)
            ->assertJsonPath('items.1.finalPriceTTC', 9500)
            ->assertJsonPath('items.2.finalPriceTTC', 6800)
            ->assertJsonPath('productsTotalTTC', 25300)
            ->assertJsonPath('vatAmount', 4216.67)
            ->assertJsonPath('totalTTC', 25400);
    }

    public function test_settings_accept_urls_and_store_validated_base64_images(): void
    {
        Storage::fake('public');
        $this->actingAs($this->directrice);
        $png = base64_encode(hex2bin('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415408d763f8cfc0f01f00050001ff89993d1d0000000049454e44ae426082'));

        $response = $this->putJson('/api/settings', [
            'logoUrl' => 'data:image/png;base64,'.$png,
            'showroomImage' => 'https://example.test/showroom.webp',
        ])->assertOk();

        $this->assertStringStartsWith('/storage/company/logo-', $response->json('logoUrl'));
        $response->assertJsonPath('showroomImage', 'https://example.test/showroom.webp');
        Storage::disk('public')->assertExists(str_replace('/storage/', '', $response->json('logoUrl')));
        $this->putJson('/api/settings', ['logoUrl' => 'data:image/svg+xml;base64,PHN2Zz4='])
            ->assertUnprocessable()->assertJsonStructure(['error', 'errors']);
    }

    public function test_user_crud_and_audit_log_contracts_are_directrice_only(): void
    {
        $this->actingAs($this->directrice);
        $salesRoleId = \App\Models\Role::query()->where('slug', 'sales')->value('id');
        $user = $this->postJson('/api/users', [
            'name' => 'Nouveau Commercial', 'email' => 'new@example.test', 'roleId' => $salesRoleId,
        ])->assertCreated()->assertJsonMissingPath('password')->json();
        $this->putJson("/api/users/{$user['id']}", ['phone' => '+212600000000'])->assertOk();
        $this->getJson('/api/audit-logs')->assertOk()->assertJsonStructure([['userId', 'userRole', 'entityId', 'timestamp']]);
        $this->deleteJson("/api/users/{$user['id']}")->assertOk();

        $this->actingAs($this->commercial);
        $this->getJson('/api/users')->assertForbidden()->assertJsonPath('error', 'Accès refusé');
        $this->getJson('/api/audit-logs')->assertForbidden();
        $this->putJson('/api/settings', ['companyName' => 'Interdit'])->assertForbidden();
    }

    public function test_commercial_cannot_use_admin_or_catalog_mutations(): void
    {
        $this->actingAs($this->commercial);
        $cases = [
            ['post', '/api/products', []],
            ['post', '/api/products/import', []],
            ['delete', '/api/products/prod-8', []],
            ['post', '/api/opportunities/opp-1/duplicate', []],
            ['post', '/api/opportunities/opp-1/archive', []],
            ['post', '/api/quotations/quot-1/duplicate', []],
            ['post', '/api/quotations/quot-1/public-link', []],
            ['delete', '/api/opportunities/opp-1', []],
            ['delete', '/api/quotations/quot-1', []],
        ];

        foreach ($cases as [$method, $uri, $data]) {
            $this->json(strtoupper($method), $uri, $data)
                ->assertForbidden()
                ->assertJsonPath('error', 'Accès refusé');
        }
    }
}
