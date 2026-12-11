<?php

namespace Tests\Feature;

use App\Models\Quotation;
use App\Models\User;
use App\Services\QuotationPdfService;
use Database\Seeders\CrmDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class QuotationBankDetailsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CrmDemoSeeder::class);
    }

    public function test_admin_saves_bank_details_and_they_appear_on_the_pdf(): void
    {
        $this->actingAs(User::query()->findOrFail('usr-1'))->putJson('/api/settings', [
            'bankName' => 'Banque Test',
            'bankRib' => 'RIB-TEST-0001',
            'bankIban' => 'IBAN-TEST-0001',
            'bankSwift' => 'SWIFTTEST',
        ])->assertOk()
            ->assertJsonPath('bankName', 'Banque Test')
            ->assertJsonPath('bankRib', 'RIB-TEST-0001');

        $this->skipWithoutGd();
        $html = app(QuotationPdfService::class)->makeHtml(Quotation::query()->firstOrFail());
        $this->assertStringContainsString('RIB : RIB-TEST-0001', $html);
        $this->assertStringContainsString('IBAN : IBAN-TEST-0001', $html);
        $this->assertStringContainsString('SWIFT : SWIFTTEST', $html);
        $this->assertStringContainsString('Virement bancaire — Banque Test', $html);
    }

    public function test_pdf_shows_no_bank_block_when_rib_is_empty(): void
    {
        $this->skipWithoutGd();
        $html = app(QuotationPdfService::class)->makeHtml(Quotation::query()->firstOrFail());
        $this->assertStringNotContainsString('Virement bancaire', $html);
    }

    private function skipWithoutGd(): void
    {
        if (! function_exists('imagecreatetruecolor')) {
            $this->markTestSkipped('Extension GD absente : rendu PDF non testable ici.');
        }
    }
}
