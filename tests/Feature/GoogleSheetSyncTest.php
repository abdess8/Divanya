<?php

namespace Tests\Feature;

use App\Models\Quotation;
use App\Models\User;
use App\Services\GoogleSheetSync;
use Database\Seeders\CrmDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class GoogleSheetSyncTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CrmDemoSeeder::class);
        config(['services.gsheet.url' => 'https://sheet.test/exec', 'services.gsheet.token' => 'tok', 'app.url' => 'https://sales.test']);
        Http::fake(['sheet.test/*' => Http::response(['ok' => true, 'rows' => [2]])]);
    }

    public function test_dashboard_quotation_is_sent_as_its_own_row(): void
    {
        $q = Quotation::query()->with(['customer', 'commercial', 'items'])->findOrFail('quot-1');

        $this->assertTrue(app(GoogleSheetSync::class)->push($q));

        Http::assertSent(function (Request $r) use ($q) {
            $row = $r['rows'][0];

            return $r->url() === 'https://sheet.test/exec' && $r['token'] === 'tok'
                && $row['ref'] === $q->quotation_number && $row['num'] === $q->quotation_number
                && ! isset($row['onlyUpdate']) && $row['name'] !== '' && $row['products'] !== ''
                && $row['link'] === 'https://sales.test/quote/public/'.$q->public_token
                && $row['commercial'] === $q->commercial->name;
        });
    }

    public function test_site_quotation_only_updates_its_dv_row(): void
    {
        $q = Quotation::query()->findOrFail('quot-1');
        $q->update(['notes' => "Demande reçue depuis divanya.ma (DV-4321).\nMessage du client : test", 'status' => 'Envoyé']);

        $row = app(GoogleSheetSync::class)->row($q->fresh(['customer', 'commercial', 'items']));

        $this->assertSame('DV-4321', $row['ref']);
        $this->assertTrue($row['onlyUpdate']);
        $this->assertSame('Devis envoyé', $row['statut']);
        $this->assertArrayNotHasKey('phone', $row);
    }

    public function test_saving_a_quotation_pushes_it_after_the_response(): void
    {
        $user = User::query()->findOrFail('usr-1');
        $this->actingAs($user)->putJson('/api/quotations/quot-1', ['projectTitle' => 'Projet renommé'])->assertOk();
        // Le client de test appelle terminate() après la réponse, comme le serveur.

        Http::assertSent(fn (Request $r) => $r['rows'][0]['message'] === 'Devis créé dans le tableau de bord : Projet renommé');
    }

    public function test_nothing_is_sent_without_configuration(): void
    {
        config(['services.gsheet.url' => '']);
        $this->assertFalse(app(GoogleSheetSync::class)->push(Quotation::query()->findOrFail('quot-1')));
        Http::assertNothingSent();
    }

    public function test_sheet_failure_never_breaks_the_dashboard(): void
    {
        Http::fake(['sheet.test/*' => fn () => throw new \RuntimeException('down')]);
        $this->assertFalse(app(GoogleSheetSync::class)->push(Quotation::query()->findOrFail('quot-1')));
    }
}
