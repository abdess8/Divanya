<?php

namespace Database\Factories;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected static ?string $password;

    public function definition(): array
    {
        return [
            'id' => 'usr-'.Str::lower((string) Str::ulid()),
            'first_name' => fake()->firstName(),
            'last_name' => fake()->lastName(),
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'phone' => fake()->phoneNumber(),
            'avatar' => null,
            'active' => true,
            'email_verified_at' => now(),
            'password' => static::$password ??= 'password',
            'remember_token' => Str::random(10),
            'role_id' => $this->roleId('sales'),
        ];
    }

    public function superAdmin(): static
    {
        return $this->state(fn () => ['role_id' => $this->roleId('superadmin')]);
    }

    public function salesManager(): static
    {
        return $this->state(fn () => ['role_id' => $this->roleId('sales_manager')]);
    }

    public function sales(): static
    {
        return $this->state(fn () => ['role_id' => $this->roleId('sales')]);
    }

    public function viewer(): static
    {
        return $this->state(fn () => ['role_id' => $this->roleId('viewer')]);
    }

    public function unverified(): static
    {
        return $this->state(fn (array $attributes) => [
            'email_verified_at' => null,
        ]);
    }

    private function roleId(string $slug): int
    {
        $role = Role::query()->firstOrCreate(
            ['slug' => $slug],
            ['name' => $slug, 'is_system' => true, 'status' => 'active'],
        );

        return (int) $role->id;
    }
}
