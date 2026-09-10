<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CompanySetting extends Model
{
    protected $guarded = [];

    public $incrementing = false;

    protected $keyType = 'int';

    public static function singleton(): self
    {
        return static::query()->findOrFail(1);
    }

    protected static function booted(): void
    {
        static::creating(function (self $settings): void {
            $settings->id = 1;
        });
    }

    protected function casts(): array
    {
        return [
            'default_vat' => 'float',
            'quotation_validity' => 'integer',
            'default_deposit_percentage' => 'integer',
            'decimal_places' => 'integer',
            'display_ht' => 'boolean',
            'display_vat' => 'boolean',
            'display_ttc' => 'boolean',
            'default_discount' => 'float',
            'delivery_included_default' => 'boolean',
            'default_delivery_fee' => 'float',
            'delivery_taxable' => 'boolean',
            'discount_before_vat' => 'boolean',
            'quotation_number_padding' => 'integer',
            'quotation_start_number' => 'integer',
        ];
    }

    public function vatMultiplier(): float
    {
        return 1 + (float) $this->default_vat;
    }
}
