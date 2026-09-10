<?php

namespace App\Policies;

use App\Models\Customer;
use App\Models\User;
use App\Services\Access;
use Illuminate\Database\Eloquent\Model;

class CustomerPolicy extends AssignedPolicy
{
    protected function module(): string
    {
        return 'customers';
    }

    protected function assignedTo(Model $model): ?string
    {
        return $model instanceof Customer ? $model->assigned_to : null;
    }

    public function view(User $user, Model $model): bool
    {
        if (! $model instanceof Customer) {
            return false;
        }

        if (Access::canAccessAssigned($user, $this->module(), $model->assigned_to)) {
            return true;
        }

        if (! $user->hasPermission('customers.read_assigned')) {
            return false;
        }

        return $model->opportunities()->where('commercial_id', $user->id)->exists()
            || $model->quotations()->where('commercial_id', $user->id)->exists();
    }
}
