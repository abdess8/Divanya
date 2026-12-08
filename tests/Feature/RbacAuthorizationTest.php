<?php

namespace Tests\Feature;

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\CrmDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RbacAuthorizationTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $sales;

    private User $otherSales;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(CrmDemoSeeder::class);
        $this->admin = User::query()->findOrFail('usr-1');
        $this->sales = User::query()->findOrFail('usr-2');
        $this->otherSales = User::query()->findOrFail('usr-3');
    }

    public function test_sales_can_read_assigned_opportunity_but_not_a_colleague(): void
    {
        $this->actingAs($this->sales)
            ->getJson('/api/opportunities/opp-1')
            ->assertOk()
            ->assertJsonPath('id', 'opp-1');

        $this->actingAs($this->sales)
            ->getJson('/api/opportunities/opp-3')
            ->assertNotFound();

        $ids = collect($this->actingAs($this->sales)->getJson('/api/opportunities')->json())->pluck('id');
        $this->assertTrue($ids->contains('opp-1'));
        $this->assertFalse($ids->contains('opp-3'));
    }

    public function test_sales_manager_can_read_team_opportunities(): void
    {
        $manager = User::factory()->salesManager()->create(['email' => 'manager@example.test']);

        $ids = collect($this->actingAs($manager)->getJson('/api/opportunities')->json())->pluck('id');
        $this->assertTrue($ids->contains('opp-1'));
        $this->assertTrue($ids->contains('opp-3'));
    }

    public function test_sales_can_create_an_assigned_opportunity(): void
    {
        $this->actingAs($this->sales)
            ->postJson('/api/opportunities', [
                'title' => 'Projet assigné',
                'customerId' => 'cust-1',
                'estimatedValue' => 12000,
                'commercialId' => $this->otherSales->id,
            ])
            ->assertCreated()
            ->assertJsonPath('commercialId', $this->sales->id);
    }

    public function test_unauthorized_user_cannot_create_role_or_modify_users(): void
    {
        $this->actingAs($this->sales)->postJson('/api/roles', [
            'name' => 'Intrus',
            'slug' => 'intrus',
        ])->assertForbidden();

        $this->actingAs($this->sales)->postJson('/api/users', [
            'name' => 'Intrus',
            'email' => 'intrus@example.test',
            'roleId' => Role::query()->where('slug', 'sales')->value('id'),
        ])->assertForbidden();
    }

    public function test_super_admin_can_create_role_and_assign_permissions(): void
    {
        $permissionId = Permission::query()->where('slug', 'products.read')->value('id');

        $role = $this->actingAs($this->admin)->postJson('/api/roles', [
            'name' => 'Atelier',
            'slug' => 'atelier',
            'permissions' => [$permissionId],
        ])->assertCreated()->json();

        $this->actingAs($this->admin)
            ->putJson('/api/roles/'.$role['id'], [
                'permissions' => [$permissionId],
            ])
            ->assertOk()
            ->assertJsonPath('permissions.0', 'products.read');
    }

    public function test_permission_controls_product_mutations_independently(): void
    {
        $this->actingAs($this->sales)->postJson('/api/products', [
            'reference' => 'DIV-NO',
            'title' => 'Interdit',
            'sellingPriceHT' => 100,
        ])->assertForbidden();

        $this->actingAs($this->admin)->postJson('/api/products', [
            'reference' => 'DIV-YES',
            'title' => 'Autorisé',
            'sellingPriceHT' => 100,
        ])->assertCreated();
    }

    public function test_unauthorized_users_cannot_modify_settings(): void
    {
        $this->actingAs($this->sales)
            ->putJson('/api/settings', ['companyName' => 'Hack'])
            ->assertForbidden();

        $this->actingAs($this->admin)
            ->putJson('/api/settings', ['companyName' => 'DIVANYA TEST'])
            ->assertOk()
            ->assertJsonPath('companyName', 'DIVANYA TEST');
    }

    public function test_sales_can_create_quotation_but_not_delete(): void
    {
        $created = $this->actingAs($this->sales)->postJson('/api/quotations', [
            'customerId' => 'cust-1',
            'items' => [[
                'productId' => 'prod-1', 'reference' => 'DIV-SOF-001', 'title' => 'Canapé',
                'description' => '', 'image' => '', 'unit' => 'Pièce', 'unitPriceHT' => 1000, 'quantity' => 1,
            ]],
        ])->assertCreated()->json();

        $this->actingAs($this->sales)
            ->deleteJson('/api/quotations/'.$created['id'])
            ->assertForbidden();
    }

    public function test_manager_editing_a_colleague_quotation_keeps_the_original_commercial(): void
    {
        $manager = User::factory()->salesManager()->create(['email' => 'manager@example.test']);

        $this->actingAs($manager)
            ->putJson('/api/quotations/quot-1', ['projectTitle' => 'Salon modifié'])
            ->assertOk()
            ->assertJsonPath('commercialId', 'usr-2')
            ->assertJsonPath('projectTitle', 'Salon modifié');
    }

    public function test_dashboard_payload_is_permission_scoped(): void
    {
        $salesKpis = $this->actingAs($this->sales)->getJson('/api/dashboard')
            ->assertOk()
            ->assertJsonPath('scope', 'assigned')
            ->assertJsonMissingPath('kpis.manager')
            ->json('kpis.sales');

        $this->assertArrayHasKey('pipelineTtc', $salesKpis);

        $this->actingAs($this->admin)->getJson('/api/dashboard')
            ->assertOk()
            ->assertJsonPath('scope', 'team')
            ->assertJsonStructure(['kpis' => ['sales', 'manager', 'admin']]);
    }
}
