<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\User;
use Database\Seeders\CrmDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class QuotationPriceLockTest extends TestCase
{
    use RefreshDatabase;

    private float $catalogTTC;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CrmDemoSeeder::class);
        $this->catalogTTC = (float) Product::query()->findOrFail('prod-1')->selling_price_ttc;
    }

    private function line(array $extra = []): array
    {
        return array_merge([
            'productId' => 'prod-1', 'reference' => 'DIV-SAL-001', 'title' => 'Canapé',
            'description' => '', 'image' => '', 'unit' => 'Pièce', 'quantity' => 1,
        ], $extra);
    }

    public function test_commercial_cannot_change_catalog_price_but_keeps_ttc_remise(): void
    {
        $sales = User::query()->findOrFail('usr-2');

        $res = $this->actingAs($sales)->postJson('/api/quotations', [
            'customerId' => 'cust-1',
            'items' => [$this->line(['unitPriceTTC' => 1, 'discountPercent' => 15])],
            'deliveryIncluded' => true,
            'vatRate' => 0.2,
        ])->assertCreated();

        $this->assertEquals($this->catalogTTC, $res->json('items.0.unitPriceTTC'));
        $this->assertEquals(15, $res->json('items.0.discountPercent'));
        $this->assertEquals(round($this->catalogTTC * 0.85, 2), $res->json('items.0.finalPriceTTC'));
    }

    public function test_commercial_can_still_price_a_custom_line(): void
    {
        $sales = User::query()->findOrFail('usr-2');

        $this->actingAs($sales)->postJson('/api/quotations', [
            'customerId' => 'cust-1',
            'items' => [[
                'reference' => 'DIV-SUR-123', 'title' => 'Sur-mesure', 'description' => '', 'image' => '',
                'unit' => 'Pièce', 'unitPriceTTC' => 7777, 'quantity' => 1,
            ]],
            'deliveryIncluded' => true,
            'vatRate' => 0.2,
        ])->assertCreated()->assertJsonPath('items.0.unitPriceTTC', 7777);
    }

    public function test_editing_an_old_quotation_keeps_its_saved_price(): void
    {
        $sales = User::query()->findOrFail('usr-2');
        $id = $this->actingAs($sales)->postJson('/api/quotations', [
            'customerId' => 'cust-1', 'items' => [$this->line(['unitPriceTTC' => 1])], 'deliveryIncluded' => true, 'vatRate' => 0.2,
        ])->assertCreated()->json('id');

        Product::query()->whereKey('prod-1')->update(['selling_price_ttc' => $this->catalogTTC + 1000]);

        $res = $this->actingAs($sales)->putJson('/api/quotations/'.$id, [
            'items' => [$this->line(['unitPriceTTC' => 5, 'quantity' => 2])],
        ])->assertOk();
        $this->assertEquals($this->catalogTTC, $res->json('items.0.unitPriceTTC'));
    }

    public function test_admin_can_still_set_a_price(): void
    {
        $admin = User::query()->findOrFail('usr-1');

        $this->actingAs($admin)->postJson('/api/quotations', [
            'customerId' => 'cust-1',
            'items' => [$this->line(['unitPriceTTC' => 4321])],
            'deliveryIncluded' => true,
            'vatRate' => 0.2,
        ])->assertCreated()->assertJsonPath('items.0.unitPriceTTC', 4321);
    }

    public function test_commercial_remise_is_capped_at_20_percent(): void
    {
        $sales = User::query()->findOrFail('usr-2');

        $this->actingAs($sales)->postJson('/api/quotations', [
            'customerId' => 'cust-1',
            'items' => [$this->line(['unitPriceTTC' => 1, 'discountPercent' => 25])],
            'deliveryIncluded' => true,
            'vatRate' => 0.2,
        ])->assertStatus(422)->assertJsonValidationErrors('items.0.discountPercent');

        $this->actingAs($sales)->postJson('/api/quotations', [
            'customerId' => 'cust-1',
            'items' => [$this->line(['unitPriceTTC' => 1, 'discountPercent' => 20])],
            'deliveryIncluded' => true,
            'vatRate' => 0.2,
        ])->assertCreated()->assertJsonPath('items.0.discountPercent', 20);
    }

    public function test_old_line_above_20_percent_keeps_its_remise(): void
    {
        $admin = User::query()->findOrFail('usr-1');
        $sales = User::query()->findOrFail('usr-2');
        $id = $this->actingAs($admin)->postJson('/api/quotations', [
            'customerId' => 'cust-1', 'commercialId' => 'usr-2',
            'items' => [$this->line(['unitPriceTTC' => 1000, 'discountPercent' => 27])],
            'deliveryIncluded' => true, 'vatRate' => 0.2,
        ])->assertCreated()->json('id');

        $res = $this->actingAs($sales)->putJson('/api/quotations/'.$id, [
            'items' => [$this->line(['unitPriceTTC' => 1000, 'discountPercent' => 27, 'quantity' => 2])],
        ])->assertOk();
        $this->assertEquals(27, $res->json('items.0.discountPercent'));

        $this->actingAs($sales)->putJson('/api/quotations/'.$id, [
            'items' => [$this->line(['unitPriceTTC' => 1000, 'discountPercent' => 30])],
        ])->assertStatus(422);
    }

    public function test_admin_remise_is_not_capped(): void
    {
        $admin = User::query()->findOrFail('usr-1');

        $this->actingAs($admin)->postJson('/api/quotations', [
            'customerId' => 'cust-1',
            'items' => [$this->line(['unitPriceTTC' => 1000, 'discountPercent' => 40])],
            'deliveryIncluded' => true,
            'vatRate' => 0.2,
        ])->assertCreated()->assertJsonPath('items.0.discountPercent', 40);
    }
}
