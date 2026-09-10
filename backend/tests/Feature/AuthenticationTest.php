<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\RbacSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RbacSeeder::class);
        $this->withHeader('Referer', config('app.url'));
    }

    public function test_active_user_can_login_and_read_their_session_user(): void
    {
        $user = User::factory()->superAdmin()->create([
            'email' => 'user@example.test',
            'password' => 'secret-password',
        ]);

        $this->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'secret-password',
        ])
            ->assertOk()
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonPath('user.role', 'superadmin')
            ->assertJsonPath('role.slug', 'superadmin')
            ->assertJsonFragment(['users.create']);

        $this->assertAuthenticatedAs($user);

        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', $user->email);
    }

    public function test_logout_invalidates_the_authenticated_session(): void
    {
        $user = User::factory()->superAdmin()->create([
            'email' => 'user@example.test',
            'password' => 'secret-password',
        ]);

        $this->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'secret-password',
        ])->assertOk();

        $this->postJson('/api/auth/logout')->assertNoContent();
        $this->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_authentication_endpoints_reject_unauthenticated_requests(): void
    {
        $this->getJson('/api/auth/me')->assertUnauthorized();
        $this->postJson('/api/auth/logout')->assertUnauthorized();
        $this->getJson('/api/users')->assertUnauthorized();
    }

    public function test_inactive_user_cannot_login_or_keep_using_a_session(): void
    {
        $user = User::factory()->superAdmin()->create([
            'email' => 'user@example.test',
            'password' => 'secret-password',
            'active' => false,
        ]);

        $this->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'secret-password',
        ])
            ->assertForbidden()
            ->assertJsonPath('message', 'Ce compte est désactivé.');

        $this->assertGuest();

        $this->actingAs($user)
            ->getJson('/api/auth/me')
            ->assertForbidden();
    }

    public function test_sales_user_cannot_reach_admin_endpoints_even_with_spoofed_headers(): void
    {
        $sales = User::factory()->sales()->create(['email' => 'sales@example.test']);

        $this->actingAs($sales)
            ->withHeader('x-user-role', 'superadmin')
            ->getJson('/api/users')
            ->assertForbidden();

        $this->actingAs($sales)
            ->getJson('/api/products')
            ->assertOk();
    }

    public function test_authenticated_user_can_change_password(): void
    {
        $user = User::factory()->sales()->create([
            'email' => 'sales@example.test',
            'password' => 'secret-password',
        ]);

        $this->actingAs($user)
            ->putJson('/api/auth/password', [
                'current_password' => 'secret-password',
                'password' => 'NewPass123',
                'password_confirmation' => 'NewPass123',
            ])
            ->assertOk();

        $this->postJson('/api/auth/logout');
        $this->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'NewPass123',
        ])->assertOk();
    }
}
