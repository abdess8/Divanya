<?php

namespace App\Models;

use App\Models\Concerns\HasStringPrimaryKey;
use App\Models\User;
use Database\Factories\CustomerFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Customer extends Model
{
    /** @use HasFactory<CustomerFactory> */
    use HasFactory, HasStringPrimaryKey;

    protected $guarded = [];

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function scopeVisibleTo(Builder $query, User $user, string $module = 'customers', string $column = 'assigned_to'): Builder
    {
        if ($user->canReadAll($module)) {
            return $query;
        }

        if ($user->hasPermission($module.'.read_assigned')) {
            return $query->where(function (Builder $inner) use ($user, $column): void {
                $inner->where($column, $user->id)
                    ->orWhereHas('opportunities', fn (Builder $opportunities) => $opportunities->where('commercial_id', $user->id))
                    ->orWhereHas('quotations', fn (Builder $quotations) => $quotations->where('commercial_id', $user->id));
            });
        }

        return $query->whereRaw('0 = 1');
    }

    public function opportunities(): HasMany
    {
        return $this->hasMany(Opportunity::class);
    }

    public function quotations(): HasMany
    {
        return $this->hasMany(Quotation::class);
    }
}
