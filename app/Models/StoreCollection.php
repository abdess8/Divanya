<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StoreCollection extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
            'is_active' => 'boolean',
            'show_on_home' => 'boolean',
        ];
    }
}
