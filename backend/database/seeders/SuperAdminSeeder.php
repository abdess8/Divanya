<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use App\Support\PermissionCatalog;
use Illuminate\Database\Seeder;

/**
 * Ensures a single bootstrap Super Admin exists.
 * Password comes from DIVANYA_ADMIN_PASSWORD, or DivanyaDemo2026! for local use.
 */
class SuperAdminSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(RbacSeeder::class);

        $role = Role::query()->where('slug', Role::SUPERADMIN)->firstOrFail();

        if ($role->permissions()->count() === 0) {
            $role->permissions()->sync(
                Permission::query()->whereIn('slug', PermissionCatalog::slugs())->pluck('id')
            );
        }

        $password = env('DIVANYA_ADMIN_PASSWORD') ?: 'DivanyaDemo2026!';
        $existingId = User::query()->where('email', 'directrice@divanya.ma')->value('id') ?? 'usr-1';

        User::query()->updateOrCreate(
            ['email' => 'directrice@divanya.ma'],
            [
                'id' => $existingId,
                'first_name' => 'Salma',
                'last_name' => 'Benjelloun',
                'name' => 'Salma Benjelloun',
                'phone' => '+212 6 61 88 99 00',
                'role_id' => $role->id,
                'active' => true,
                'password' => $password,
            ],
        );
    }
}
