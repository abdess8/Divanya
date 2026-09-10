<?php

namespace App\Models\Concerns;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Collection;

/**
 * Central authorization helpers.
 *
 * Super Admin bypass lives only here and in Gate::before() (AppServiceProvider).
 * Do not scatter slug === 'superadmin' checks in controllers.
 */
trait HasPermissions
{
    /** @var Collection<int, string>|null */
    protected ?Collection $permissionSlugCache = null;

    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class);
    }

    public function isSuperAdmin(): bool
    {
        return $this->role?->slug === Role::SUPERADMIN;
    }

    public function hasRole(string $slug): bool
    {
        return $this->role?->slug === $slug;
    }

    public function hasPermission(string $slug): bool
    {
        if ($this->isSuperAdmin()) {
            return true;
        }

        return $this->permissionSlugs()->contains($slug);
    }

    public function hasAnyPermission(array $slugs): bool
    {
        foreach ($slugs as $slug) {
            if ($this->hasPermission($slug)) {
                return true;
            }
        }

        return false;
    }

    /**
     * @return Collection<int, string>
     */
    public function permissionSlugs(): Collection
    {
        if ($this->permissionSlugCache instanceof Collection) {
            return $this->permissionSlugCache;
        }

        if ($this->isSuperAdmin()) {
            return $this->permissionSlugCache = Permission::query()->where('status', 'active')->pluck('slug');
        }

        $this->loadMissing('role.permissions');

        return $this->permissionSlugCache = $this->role?->permissions
            ->where('status', 'active')
            ->pluck('slug') ?? collect();
    }

    public function canReadModule(string $module): bool
    {
        return $this->hasPermission($module.'.read')
            || $this->hasPermission($module.'.read_assigned');
    }

    public function canReadAll(string $module): bool
    {
        return $this->hasPermission($module.'.read');
    }

    public function canUpdateModule(string $module): bool
    {
        return $this->hasPermission($module.'.update')
            || $this->hasPermission($module.'.update_assigned');
    }

    public function canUpdateAll(string $module): bool
    {
        return $this->hasPermission($module.'.update');
    }
}
