<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TaxRate extends Model
{
    protected $fillable = [
        'name',
        'rate',
        'description',
        'is_default',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'rate' => 'float',
            'is_default' => 'boolean',
        ];
    }

    public static function defaultRate(): float
    {
        $rate = static::query()->where('is_default', true)->where('status', 'active')->value('rate');

        if ($rate !== null) {
            return (float) $rate;
        }

        return (float) (CompanySetting::query()->find(1)?->default_vat ?? 0.20);
    }
}
