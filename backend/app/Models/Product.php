<?php

namespace App\Models;

use App\Models\Concerns\HasStringPrimaryKey;
use Database\Factories\ProductFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Product extends Model
{
    /** @use HasFactory<ProductFactory> */
    use HasFactory, HasStringPrimaryKey;

    protected $guarded = [];

    public function quotationItems(): HasMany
    {
        return $this->hasMany(QuotationItem::class);
    }

    protected function casts(): array
    {
        return [
            'additional_images' => 'array',
            'purchase_price' => 'float',
            'selling_price_ht' => 'float',
            'vat' => 'float',
            'selling_price_ttc' => 'float',
            'active' => 'boolean',
        ];
    }
}
