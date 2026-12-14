<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\User;
use App\Services\StockFeedService;
use Database\Seeders\CrmDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class StockFeedTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CrmDemoSeeder::class);
        Cache::flush();
        config(['services.stock_feed.url' => 'https://feed.test/exec']);
    }

    private function fakeFeed(array $stock, array $prices, int $count = 900): void
    {
        Http::fake(['feed.test/*' => Http::response([
            'ok' => true, 'at' => '2026-12-14T10:00:00Z', 'count' => $count, 'stock' => $stock, 'prices' => $prices,
        ])]);
    }

    public function test_commercial_sees_sheet_stock_for_catalog_references(): void
    {
        $this->fakeFeed(['DIV-SOF-001' => ['q' => 3, 'c' => false], 'OTHER-REF' => ['q' => 9, 'c' => false]], []);

        $this->actingAs(User::query()->findOrFail('usr-2'))->getJson('/api/stock-feed')
            ->assertOk()
            ->assertJsonPath('available', true)
            ->assertJsonPath('stock.DIV-SOF-001.q', 3)
            ->assertJsonMissingPath('stock.OTHER-REF');
    }

    public function test_price_differences_use_prix_final_then_prix(): void
    {
        $this->fakeFeed([], [
            'DIV-SOF-001' => ['p' => 12000, 'f' => 9000],
            'DIV-TAB-002' => ['p' => 4000, 'f' => null],
        ]);

        $items = collect($this->actingAs(User::query()->findOrFail('usr-1'))
            ->getJson('/api/stock-feed/price-differences')->assertOk()->json('items'))->keyBy('reference');

        $this->assertEquals(9000, $items['DIV-SOF-001']['sheetPrice']);
        $this->assertEquals(4000, $items['DIV-TAB-002']['sheetPrice']);
    }

    public function test_admin_applies_sheet_price_and_ht_is_recomputed(): void
    {
        $this->fakeFeed([], ['DIV-SOF-001' => ['p' => 12000, 'f' => 9000]]);

        $this->actingAs(User::query()->findOrFail('usr-1'))
            ->postJson('/api/stock-feed/apply-prices', ['productIds' => ['prod-1', 'prod-2']])
            ->assertOk()->assertJsonPath('updated', 1);

        $p = Product::query()->findOrFail('prod-1');
        $this->assertEquals(9000, $p->selling_price_ttc);
        $this->assertEquals(7500, $p->selling_price_ht);
        $this->assertEquals(3840, Product::query()->findOrFail('prod-2')->selling_price_ttc);
        $this->assertDatabaseHas('audit_logs', ['action' => 'Prix depuis fichier stock', 'entity_id' => 'prod-1']);
    }

    public function test_commercial_cannot_change_prices_from_the_sheet(): void
    {
        $this->fakeFeed([], ['DIV-SOF-001' => ['p' => 12000, 'f' => null]]);
        $sales = User::query()->findOrFail('usr-2');

        $this->actingAs($sales)->getJson('/api/stock-feed/price-differences')->assertForbidden();
        $this->actingAs($sales)->postJson('/api/stock-feed/apply-prices', ['productIds' => ['prod-1']])->assertForbidden();
        $this->assertEquals(10200, Product::query()->findOrFail('prod-1')->selling_price_ttc);
    }

    public function test_incomplete_feed_is_ignored(): void
    {
        $this->fakeFeed(['DIV-SOF-001' => ['q' => 0, 'c' => false]], [], count: 12);

        $this->actingAs(User::query()->findOrFail('usr-2'))->getJson('/api/stock-feed')
            ->assertOk()->assertJsonPath('available', false);
    }

    public function test_reference_normalisation(): void
    {
        $this->assertSame('MAS-010-10A', StockFeedService::norm(" mas\u{2011}010 -10a "));
    }
}
