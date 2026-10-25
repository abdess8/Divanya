<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StoreBanner extends Model
{
    protected $guarded = [];

    protected function casts(): array
    {
        return [
            'points' => 'array',
            'is_active' => 'boolean',
        ];
    }
}
