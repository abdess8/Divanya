<?php

namespace App\Policies;

use App\Models\Opportunity;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;

class OpportunityPolicy extends AssignedPolicy
{
    protected function module(): string
    {
        return 'opportunities';
    }

    protected function assignedTo(Model $model): ?string
    {
        return $model instanceof Opportunity ? $model->commercial_id : null;
    }

    public function archive(User $user, Opportunity $opportunity): bool
    {
        return $user->hasPermission('opportunities.archive') && $this->view($user, $opportunity);
    }

    public function duplicate(User $user, Opportunity $opportunity): bool
    {
        return $user->hasPermission('opportunities.duplicate') && $this->view($user, $opportunity);
    }

    public function activity(User $user, Opportunity $opportunity): bool
    {
        return $this->update($user, $opportunity);
    }
}
