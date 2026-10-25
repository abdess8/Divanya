<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StoreOrder extends Model
{
    protected $guarded = [];

    public function items(): HasMany
    {
        return $this->hasMany(StoreOrderItem::class);
    }

    protected function casts(): array
    {
        return [
            'total_ttc' => 'float',
        ];
    }
}
