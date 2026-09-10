<?php

namespace App\Providers;

use App\Models\Customer;
use App\Models\Opportunity;
use App\Models\Quotation;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Route::bind('opportunity', function (string $value) {
            $user = request()->user();
            if (! $user) {
                abort(401);
            }

            return Opportunity::query()->visibleTo($user, 'opportunities')->findOrFail($value);
        });

        Route::bind('quotation', function (string $value) {
            $user = request()->user();
            if (! $user) {
                abort(401);
            }

            return Quotation::query()->visibleTo($user, 'quotations')->findOrFail($value);
        });

        Route::bind('customer', function (string $value) {
            $user = request()->user();
            if (! $user) {
                abort(401);
            }

            return Customer::query()->visibleTo($user)->findOrFail($value);
        });
    }
}
