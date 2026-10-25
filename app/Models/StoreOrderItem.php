<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StoreOrderItem extends Model
{
    protected $guarded = [];

    public function order(): BelongsTo
    {
        return $this->belongsTo(StoreOrder::class, 'store_order_id');
    }

    protected function casts(): array
    {
        return [
            'unit_price_ttc' => 'float',
            'line_total' => 'float',
            'quantity' => 'integer',
        ];
    }
}
