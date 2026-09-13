<?php

namespace App\Models;

use App\Models\Concerns\HasStringPrimaryKey;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class QuotationItem extends Model
{
    use HasStringPrimaryKey;

    protected $guarded = [];

    public function quotation(): BelongsTo
    {
        return $this->belongsTo(Quotation::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    protected function casts(): array
    {
        return [
            'unit_price_ht' => 'float',
            'unit_price_ttc' => 'float',
            'quantity' => 'integer',
            'discount_percent' => 'float',
            'final_price_ttc' => 'float',
            'total_ht' => 'float',
        ];
    }
}
