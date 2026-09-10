<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DiscountRule extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return [
            'value' => 'float',
            'is_default' => 'boolean',
        ];
    }

    public static function maxPercentForRole(?string $roleSlug): ?float
    {
        if (! $roleSlug) {
            return null;
        }

        $rule = static::query()
            ->where('type', 'role_max')
            ->where('role_slug', $roleSlug)
            ->where('status', 'active')
            ->first();

        return $rule ? (float) $rule->value : null;
    }
}
