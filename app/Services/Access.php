<?php

namespace App\Services;

use App\Models\User;

class Access
{
    /**
     * Resolve the assigned user for a new/updated record.
     * Callers cannot spoof ownership unless they can update the whole module.
     */
    public static function assignedUserId(User $actor, string $module, ?string $requestedId): string
    {
        if ($requestedId && $requestedId !== $actor->id && $actor->canUpdateAll($module)) {
            return $requestedId;
        }

        return $actor->id;
    }

    public static function canAccessAssigned(User $user, string $module, ?string $assignedTo): bool
    {
        if ($user->canReadAll($module)) {
            return true;
        }

        return $user->hasPermission($module.'.read_assigned') && $assignedTo === $user->id;
    }

    public static function canMutateAssigned(User $user, string $module, ?string $assignedTo): bool
    {
        if ($user->canUpdateAll($module)) {
            return true;
        }

        return $user->hasPermission($module.'.update_assigned') && $assignedTo === $user->id;
    }
}
