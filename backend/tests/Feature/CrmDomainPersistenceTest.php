<?php

namespace Tests\Feature;

use App\Http\Resources\CompanySettingResource;
use App\Http\Resources\OpportunityResource;
use App\Http\Resources\QuotationResource;
use App\Models\AuditLog;
use App\Models\CompanySetting;
use App\Models\Customer;
use App\Models\Opportunity;
use App\Models\Product;
use App\Models\Quotation;
use App\Models\User;
use Database\Seeders\CrmDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CrmDomainPersistenceTest extends TestCase
{
    use RefreshDatabase;

    public function test_demo_data_and_relationships_are_persisted(): void
    {
        $this->seed(CrmDemoSeeder::class);

        $this->assertDatabaseCount('users', 3);
        $this->assertDatabaseCount('products', 8);
        $this->assertDatabaseCount('customers', 4);
        $this->assertDatabaseCount('opportunities', 8);
        $this->assertDatabaseCount('opportunity_activities', 13);
        $this->assertDatabaseCount('opportunity_attachments', 4);
        $this->assertDatabaseCount('quotations', 2);
        $this->assertDatabaseCount('quotation_items', 7);
        $this->assertDatabaseCount('company_settings', 1);
        $this->assertDatabaseCount('audit_logs', 4);

        $opportunity = Opportunity::query()->findOrFail('opp-1');
        $this->assertSame('cust-1', $opportunity->customer->id);
        $this->assertSame('usr-2', $opportunity->commercial->id);
        $this->assertCount(4, $opportunity->activities);
        $this->assertCount(2, $opportunity->attachments);
        $this->assertSame(['quot-1'], $opportunity->quotations->pluck('id')->all());

        $quotation = Quotation::query()->findOrFail('quot-1');
        $this->assertSame('Kabbaj Architecture & Design', $quotation->customer->company_name);
        $this->assertCount(5, $quotation->items);
        $this->assertSame('prod-1', $quotation->items->first()->product->id);
    }

    public function test_resources_match_frontend_camel_case_contracts(): void
    {
        $this->seed(CrmDemoSeeder::class);

        $opportunity = json_decode(
            (new OpportunityResource(Opportunity::query()->findOrFail('opp-1')))->response()->getContent(),
            true,
            flags: JSON_THROW_ON_ERROR,
        )['data'];
        $this->assertSame('Aménagement Salon Villa Anfa', $opportunity['projectName']);
        $this->assertSame($opportunity['projectName'], $opportunity['title']);
        $this->assertSame('cust-1', $opportunity['clientId']);
        $this->assertSame($opportunity['clientId'], $opportunity['customerId']);
        $this->assertSame(25920, $opportunity['weightedValue']);
        $this->assertSame(['quot-1'], $opportunity['quotationIds']);
        $this->assertCount(4, $opportunity['activities']);

        $quotation = json_decode(
            (new QuotationResource(Quotation::query()->findOrFail('quot-1')))->response()->getContent(),
            true,
            flags: JSON_THROW_ON_ERROR,
        )['data'];
        $this->assertSame('DEV-2026-0008', $quotation['quotationNumber']);
        $this->assertSame('Kabbaj Architecture & Design', $quotation['customer']['companyName']);
        $this->assertSame('Yassine Mansouri', $quotation['commercialName']);
        $this->assertCount(5, $quotation['items']);
        $this->assertSame(43800, $quotation['totalTTC']);

        $settings = json_decode(
            (new CompanySettingResource(CompanySetting::singleton()))->response()->getContent(),
            true,
            flags: JSON_THROW_ON_ERROR,
        )['data'];
        $this->assertSame('GROUPE DIVANYA LUXURY', $settings['companyName']);
        $this->assertSame(0.2, $settings['defaultVat']);

        $this->assertSame('usr-1', User::query()->findOrFail('usr-1')->id);
        $this->assertSame('prod-1', Product::query()->findOrFail('prod-1')->id);
        $this->assertSame('cust-1', Customer::query()->findOrFail('cust-1')->id);
        $this->assertSame('log-1', AuditLog::query()->findOrFail('log-1')->id);
    }
}
