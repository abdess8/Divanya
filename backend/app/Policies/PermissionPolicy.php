<?php

namespace App\Policies;

use App\Models\Permission;
use App\Models\User;

class PermissionPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('permissions.read');
    }

    public function view(User $user, Permission $permission): bool
    {
        return $user->hasPermission('permissions.read');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('permissions.create');
    }

    public function update(User $user, Permission $permission): bool
    {
        return $user->hasPermission('permissions.update');
    }

    public function delete(User $user, Permission $permission): bool
    {
        if (! $user->hasPermission('permissions.delete') || $permission->is_system) {
            return false;
        }

        return $permission->roles()->where('status', 'active')->doesntExist();
    }
}
