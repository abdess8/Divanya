<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\Quotation;
use App\Models\User;
use Database\Seeders\CrmDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class QuotationSyncTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CrmDemoSeeder::class);
        Quotation::query()->update(['updated_at' => now()->subDay()]);
        Customer::query()->update(['updated_at' => now()->subDay()]);
        $this->actingAs(User::query()->findOrFail('usr-1'));
    }

    public function test_updates_are_empty_when_nothing_changed(): void
    {
        $this->sync()->assertOk()->assertJsonCount(0, 'quotations');
    }

    public function test_a_changed_client_refreshes_its_quotations(): void
    {
        $quotation = Quotation::query()->firstOrFail();
        $quotation->customer->update(['company_name' => 'Nouveau Nom']);

        $rows = $this->sync()->assertOk()->json('quotations');

        $this->assertContains($quotation->id, array_column($rows, 'id'));
        foreach ($rows as $row) {
            $this->assertSame('Nouveau Nom', $row['customer']['companyName']);
        }
    }

    public function test_changing_the_client_of_a_quotation_returns_the_new_client(): void
    {
        $quotation = Quotation::query()->firstOrFail();
        $other = Customer::query()->whereKeyNot($quotation->customer_id)->firstOrFail();

        $this->putJson('/api/quotations/'.$quotation->id, ['customerId' => $other->id])
            ->assertOk()
            ->assertJsonPath('customerId', $other->id)
            ->assertJsonPath('customer.companyName', $other->company_name);
    }

    private function sync()
    {
        return $this->getJson('/api/quotations/updates?since='.urlencode(now()->subHour()->toISOString()));
    }
}
