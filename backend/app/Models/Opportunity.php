<?php

namespace App\Models;

use App\Models\Concerns\HasAssignedVisibility;
use App\Models\Concerns\HasStringPrimaryKey;
use Database\Factories\OpportunityFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Opportunity extends Model
{
    /** @use HasFactory<OpportunityFactory> */
    use HasAssignedVisibility, HasFactory, HasStringPrimaryKey;

    protected $guarded = [];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function commercial(): BelongsTo
    {
        return $this->belongsTo(User::class, 'commercial_id');
    }

    public function activities(): HasMany
    {
        return $this->hasMany(OpportunityActivity::class)
            ->orderByDesc('created_at')
            ->orderByDesc('id');
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(OpportunityAttachment::class);
    }

    public function quotations(): HasMany
    {
        return $this->hasMany(Quotation::class);
    }

    protected function casts(): array
    {
        return [
            'estimated_amount_ht' => 'float',
            'estimated_amount_ttc' => 'float',
            'probability' => 'integer',
            'expected_closing_date' => 'date',
            'archived' => 'boolean',
        ];
    }
}
