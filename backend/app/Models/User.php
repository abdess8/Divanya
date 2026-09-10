<?php

namespace App\Models;

use App\Models\Concerns\HasPermissions;
use App\Models\Concerns\HasStringPrimaryKey;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

#[Fillable([
    'id', 'name', 'first_name', 'last_name', 'email', 'phone', 'avatar',
    'active', 'password', 'role_id', 'last_login_at',
])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, HasPermissions, HasStringPrimaryKey, Notifiable;

    public function opportunities(): HasMany
    {
        return $this->hasMany(Opportunity::class, 'commercial_id');
    }

    public function quotations(): HasMany
    {
        return $this->hasMany(Quotation::class, 'commercial_id');
    }

    public function assignedCustomers(): HasMany
    {
        return $this->hasMany(Customer::class, 'assigned_to');
    }

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'last_login_at' => 'datetime',
            'password' => 'hashed',
            'active' => 'boolean',
        ];
    }
}
