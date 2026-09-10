<?php

namespace App\Policies;

use App\Models\TaxRate;
use App\Models\User;

class TaxRatePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('tax_rates.read')
            || $user->hasPermission('finance.read')
            || $user->hasPermission('settings.read');
    }

    public function view(User $user, TaxRate $taxRate): bool
    {
        return $this->viewAny($user);
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('tax_rates.create') || $user->hasPermission('finance.update');
    }

    public function update(User $user, TaxRate $taxRate): bool
    {
        return $user->hasPermission('tax_rates.update') || $user->hasPermission('finance.update');
    }

    public function delete(User $user, TaxRate $taxRate): bool
    {
        return ($user->hasPermission('tax_rates.delete') || $user->hasPermission('finance.update'))
            && ! $taxRate->is_default;
    }
}
