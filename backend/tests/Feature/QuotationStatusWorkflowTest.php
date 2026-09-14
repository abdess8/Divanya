<?php

namespace Tests\Feature;

use App\Models\Quotation;
use App\Models\User;
use App\Support\QuotationStatus;
use Database\Seeders\CrmDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class QuotationStatusWorkflowTest extends TestCase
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
            'status' => QuotationStatus::BROUILLON,
            'accepted_at' => null,
            'rejected_at' => null,
            'rejection_reason' => null,
            'viewed_at' => null,
        ]);
    }

    public function test_share_marks_brouillon_as_envoye(): void
    {
        $this->actingAs($this->directrice);

        $this->postJson('/api/quotations/'.$this->quotation->id.'/share')
            ->assertOk()
            ->assertJsonPath('status', QuotationStatus::ENVOYE);

        $this->assertSame(QuotationStatus::ENVOYE, $this->quotation->fresh()->status);
    }

    public function test_client_accept_and_reject_are_mutually_exclusive(): void
    {
        $this->quotation->update(['status' => QuotationStatus::ENVOYE]);

        $this->postJson('/api/quotations/public/'.$this->quotation->public_token.'/accept')
            ->assertOk()
            ->assertJsonPath('clientStatus', 'accepted');

        $this->assertSame(QuotationStatus::ACCEPTE, $this->quotation->fresh()->status);

        $this->postJson('/api/quotations/public/'.$this->quotation->public_token.'/reject', [
            'reason' => 'Trop cher',
        ])->assertStatus(409);
    }

    public function test_invalid_internal_status_transition_is_blocked(): void
    {
        $this->actingAs($this->directrice);
        $this->quotation->update(['status' => QuotationStatus::ACCEPTE, 'accepted_at' => now()]);

        $this->putJson('/api/quotations/'.$this->quotation->id, [
            'status' => QuotationStatus::REFUSE,
        ])->assertStatus(422);

        $this->assertSame(QuotationStatus::ACCEPTE, $this->quotation->fresh()->status);
    }

    public function test_duplicate_resets_status_token_and_client_history(): void
    {
        $this->actingAs($this->directrice);
        $this->quotation->update([
            'status' => QuotationStatus::ACCEPTE,
            'accepted_at' => now(),
            'viewed_at' => now(),
            'rejection_reason' => 'should not copy',
            'client_action_ip' => '1.2.3.4',
        ]);
        $originalToken = $this->quotation->public_token;

        $copy = $this->postJson('/api/quotations/'.$this->quotation->id.'/duplicate')
            ->assertCreated()
            ->json();

        $this->assertSame(QuotationStatus::BROUILLON, $copy['status']);
        $this->assertNotSame($originalToken, $copy['publicToken']);
        $this->assertSame(64, strlen($copy['publicToken']));

        $fresh = Quotation::query()->findOrFail($copy['id']);
        $this->assertNull($fresh->accepted_at);
        $this->assertNull($fresh->rejected_at);
        $this->assertNull($fresh->viewed_at);
        $this->assertNull($fresh->rejection_reason);
        $this->assertNull($fresh->client_action_ip);
    }

    public function test_status_updates_endpoint_respects_visibility(): void
    {
        $this->actingAs($this->directrice);

        $this->getJson('/api/quotations/updates')
            ->assertOk()
            ->assertJsonStructure(['quotations', 'serverTime']);
    }

    public function test_can_transition_helpers(): void
    {
        $this->assertTrue(QuotationStatus::canTransition(QuotationStatus::BROUILLON, QuotationStatus::ENVOYE));
        $this->assertTrue(QuotationStatus::canTransition(QuotationStatus::ENVOYE, QuotationStatus::ACCEPTE));
        $this->assertTrue(QuotationStatus::canTransition(QuotationStatus::ENVOYE, QuotationStatus::REFUSE));
        $this->assertFalse(QuotationStatus::canTransition(QuotationStatus::ACCEPTE, QuotationStatus::REFUSE));
        $this->assertFalse(QuotationStatus::canTransition(QuotationStatus::REFUSE, QuotationStatus::ACCEPTE));
    }
}
