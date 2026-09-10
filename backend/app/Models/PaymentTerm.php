<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PaymentTerm extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return [
            'installments' => 'array',
            'is_default' => 'boolean',
            'sort_order' => 'integer',
        ];
    }
}
