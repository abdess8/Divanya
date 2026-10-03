<?php

namespace App\Policies;

use App\Models\User;
use App\Services\Access;
use Illuminate\Database\Eloquent\Model;

abstract class AssignedPolicy
{
    abstract protected function module(): string;

    abstract protected function assignedTo(Model $model): ?string;

    public function viewAny(User $user): bool
    {
        return $user->canReadModule($this->module());
    }

    public function view(User $user, Model $model): bool
    {
        return Access::canAccessAssigned($user, $this->module(), $this->assignedTo($model));
    }

    public function create(User $user): bool
    {
        return $user->hasPermission($this->module().'.create');
    }

    public function update(User $user, Model $model): bool
    {
        return Access::canMutateAssigned($user, $this->module(), $this->assignedTo($model));
    }

    public function delete(User $user, Model $model): bool
    {
        return $user->hasPermission($this->module().'.delete') && $this->view($user, $model);
    }
}
