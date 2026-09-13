<?php

namespace Tests\Feature;

use App\Models\Quotation;
use App\Models\User;
use Database\Seeders\CrmDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class QuotationPdfAndPublicActionsTest extends TestCase
{
    use RefreshDatabase;

    private User $directrice;

    private Quotation $quotation;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CrmDemoSeeder::class);
        $this->directrice = User::query()->findOrFail('usr-1');
        $this->quotation = Quotation::query()->where('public_token', 'd8f92a7e9301bc42e61')->firstOrFail();
        $this->quotation->update([
            'public_link_enabled' => true,
            'status' => 'Envoyé',
            'accepted_at' => null,
            'rejected_at' => null,
            'rejection_reason' => null,
            'viewed_at' => null,
        ]);
    }

    public function test_authenticated_preview_streams_pdf_inline(): void
    {
        $this->actingAs($this->directrice);

        $response = $this->get('/devis/'.$this->quotation->quotation_number.'/preview');

        $response->assertOk();
        $this->assertStringContainsString('application/pdf', (string) $response->headers->get('Content-Type'));
        $disposition = (string) $response->headers->get('Content-Disposition');
        $this->assertStringContainsString('inline', $disposition);
        $this->assertStringStartsWith('%PDF', $response->getContent());
    }

    public function test_authenticated_download_attaches_pdf(): void
    {
        $this->actingAs($this->directrice);

        $response = $this->get('/devis/'.$this->quotation->quotation_number.'/download');

        $response->assertOk();
        $this->assertStringContainsString('application/pdf', (string) $response->headers->get('Content-Type'));
        $disposition = (string) $response->headers->get('Content-Disposition');
        $this->assertStringContainsString('attachment', $disposition);
        $this->assertStringContainsString('DIVANYA_Devis_', $disposition);
        $this->assertStringStartsWith('%PDF', $response->getContent());
    }

    public function test_public_view_records_viewed_at_and_accept_reject_flow(): void
    {
        $this->getJson('/api/quotations/public/'.$this->quotation->public_token)
            ->assertOk()
            ->assertJsonPath('quotation.clientStatus', 'open');

        $this->quotation->refresh();
        $this->assertNotNull($this->quotation->viewed_at);

        $this->postJson('/api/quotations/public/'.$this->quotation->public_token.'/accept')
            ->assertOk()
            ->assertJsonPath('clientStatus', 'accepted');

        $this->quotation->refresh();
        $this->assertSame('Accepté', $this->quotation->status);
        $this->assertNotNull($this->quotation->accepted_at);

        $this->postJson('/api/quotations/public/'.$this->quotation->public_token.'/accept')
            ->assertStatus(409)
            ->assertJsonPath('error', 'Devis accepté');
    }

    public function test_public_reject_records_reason(): void
    {
        $quote = Quotation::query()->where('id', '!=', $this->quotation->id)->firstOrFail();
        $quote->update([
            'public_link_enabled' => true,
            'status' => 'Envoyé',
            'accepted_at' => null,
            'rejected_at' => null,
        ]);

        $this->postJson('/api/quotations/public/'.$quote->public_token.'/reject', [
            'reason' => 'Budget insuffisant',
        ])->assertOk()->assertJsonPath('clientStatus', 'rejected');

        $quote->refresh();
        $this->assertSame('Refusé', $quote->status);
        $this->assertSame('Budget insuffisant', $quote->rejection_reason);
        $this->assertNotNull($quote->rejected_at);
    }

    public function test_share_payload_returns_whatsapp_url(): void
    {
        $this->actingAs($this->directrice);

        $this->postJson('/api/quotations/'.$this->quotation->id.'/share')
            ->assertOk()
            ->assertJsonStructure(['publicUrl', 'whatsappUrl', 'message', 'phoneValid'])
            ->assertJsonPath('publicLinkEnabled', true);
    }
}
