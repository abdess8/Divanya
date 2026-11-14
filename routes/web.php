<?php

use App\Http\Controllers\QuotationController;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;

/*
|--------------------------------------------------------------------------
| SPA shell routes
|--------------------------------------------------------------------------
| The React app owns client-side navigation. Laravel serves the same Blade
| shell for every app URL so refresh / deep links work. API remains under /api.
*/

$spa = fn () => view('app');

Route::get('/', $spa)->name('dashboard');

Route::get('/clients/{any?}', $spa)->where('any', '.*')->name('clients.index');
Route::get('/produits/{any?}', $spa)->where('any', '.*')->name('products.index');
Route::get('/opportunites/{any?}', $spa)->where('any', '.*')->name('opportunities.index');

Route::middleware(['auth', 'active'])->group(function (): void {
    Route::get('/devis/{reference}/preview', [QuotationController::class, 'preview'])
        ->name('quotations.preview');
    Route::get('/devis/{reference}/download', [QuotationController::class, 'download'])
        ->name('quotations.download');
});

Route::get('/quote/{token}/pdf', [QuotationController::class, 'publicPdf'])
    ->name('quotations.public.pdf');

Route::get('/devis/nouveau', $spa)->name('quotations.create');
Route::get('/devis/{reference}/edit', $spa)->name('quotations.edit');
Route::get('/devis/{reference}', $spa)->name('quotations.show');
Route::get('/devis', $spa)->name('quotations.index');

Route::get('/users/create', $spa)->name('users.create');
Route::get('/users/{id}/edit', $spa)->name('users.edit');
Route::get('/users/{id}', $spa)->name('users.show');
Route::get('/users', $spa)->name('users.index');

Route::get('/roles/create', $spa)->name('roles.create');
Route::get('/roles/{id}/edit', $spa)->name('roles.edit');
Route::get('/roles/{id}', $spa)->name('roles.show');
Route::get('/roles', $spa)->name('roles.index');

Route::get('/permissions/{any?}', $spa)->where('any', '.*')->name('permissions.index');

Route::get('/finance/{tab?}', $spa)->name('finance.index');
Route::get('/entreprise', $spa)->name('company.index');
Route::get('/apparence', $spa)->name('appearance.index');
Route::get('/audit', $spa)->name('audit.index');

Route::get('/quote/public/{token}', $spa)->name('quotations.public');

// Serve public-disk files when the storage symlink is missing (shared hosts).
Route::get('/storage/{path}', function (string $path) {
    $path = str_replace('\\', '/', $path);
    if ($path === '' || str_contains($path, '..')) {
        abort(404);
    }

    if (! Storage::disk('public')->exists($path)) {
        abort(404);
    }

    return response()->file(Storage::disk('public')->path($path), [
        'Cache-Control' => 'public, max-age=604800',
    ]);
})->where('path', '.*')->name('storage.public');

// Fallback for any other non-API frontend path (keeps refresh-safe SPA behaviour).
Route::get('/{path}', $spa)
    ->where('path', '^(?!api(?:/|$)|sanctum(?:/|$)|assets(?:/|$)|build(?:/|$)|storage(?:/|$)|uploads(?:/|$)|up(?:/|$)).*')
    ->name('spa.fallback');
