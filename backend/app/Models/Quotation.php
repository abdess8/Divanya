<?php

namespace App\Models;

use App\Models\Concerns\HasAssignedVisibility;
use App\Models\Concerns\HasStringPrimaryKey;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Quotation extends Model
{
    use HasAssignedVisibility, HasStringPrimaryKey;

    protected $guarded = [];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function commercial(): BelongsTo
    {
        return $this->belongsTo(User::class, 'commercial_id');
    }

    public function opportunity(): BelongsTo
    {
        return $this->belongsTo(Opportunity::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(QuotationItem::class);
    }

    protected function casts(): array
    {
        return [
            'delivery_fee' => 'float',
            'delivery_included' => 'boolean',
            'deposit_percentage' => 'integer',
            'total_ht' => 'float',
            'vat_rate' => 'float',
            'vat_amount' => 'float',
            'total_ttc' => 'float',
            'public_link_enabled' => 'boolean',
        ];
    }
}
