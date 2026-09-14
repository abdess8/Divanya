<?php

namespace App\Models;

use App\Models\Concerns\HasAssignedVisibility;
use App\Models\Concerns\HasStringPrimaryKey;
use App\Support\QuotationStatus;
use Carbon\Carbon;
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

    public function isExpired(): bool
    {
        if ($this->status === QuotationStatus::EXPIRE) {
            return true;
        }

        try {
            $base = Carbon::parse($this->date ?: $this->created_at);

            return $base->copy()->startOfDay()->addDays((int) $this->validity_days)->isPast();
        } catch (\Throwable) {
            return false;
        }
    }

    public function clientDecisionLocked(): bool
    {
        return in_array($this->status, [QuotationStatus::ACCEPTE, QuotationStatus::REFUSE, QuotationStatus::EXPIRE], true)
            || $this->accepted_at !== null
            || $this->rejected_at !== null
            || $this->isExpired();
    }

    public function publicStatusLabel(): string
    {
        if ($this->status === QuotationStatus::ACCEPTE || $this->accepted_at) {
            return 'accepted';
        }
        if ($this->status === QuotationStatus::REFUSE || $this->rejected_at) {
            return 'rejected';
        }
        if ($this->isExpired()) {
            return 'expired';
        }

        return 'open';
    }

    protected function casts(): array
    {
        return [
            'delivery_fee' => 'float',
            'delivery_included' => 'boolean',
            'deposit_percentage' => 'integer',
            'discount_percent' => 'float',
            'discount_amount' => 'float',
            'total_ht' => 'float',
            'vat_rate' => 'float',
            'vat_amount' => 'float',
            'total_ttc' => 'float',
            'public_link_enabled' => 'boolean',
            'viewed_at' => 'datetime',
            'accepted_at' => 'datetime',
            'rejected_at' => 'datetime',
        ];
    }
}
