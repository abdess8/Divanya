<?php

namespace App\Policies;

use App\Models\Product;
use App\Models\User;

class ProductPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasPermission('products.read');
    }

    public function view(User $user, Product $product): bool
    {
        return $user->hasPermission('products.read');
    }

    public function create(User $user): bool
    {
        return $user->hasPermission('products.create');
    }

    public function update(User $user, Product $product): bool
    {
        return $user->hasPermission('products.update');
    }

    public function delete(User $user, Product $product): bool
    {
        return $user->hasPermission('products.delete');
    }

    public function import(User $user): bool
    {
        return $user->hasPermission('products.import') || $user->hasPermission('products.create');
    }
}
