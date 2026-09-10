<?php

namespace App\Models\Concerns;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

trait HasAssignedVisibility
{
    /**
     * Restrict a listing to records the user may see.
     * Users with `{module}.read` see everything; `{module}.read_assigned` is scoped.
     */
    public function scopeVisibleTo(Builder $query, User $user, string $module, string $column = 'commercial_id'): Builder
    {
        if ($user->canReadAll($module)) {
            return $query;
        }

        if ($user->hasPermission($module.'.read_assigned')) {
            return $query->where($column, $user->id);
        }

        return $query->whereRaw('0 = 1');
    }
}
