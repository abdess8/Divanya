<?php

use App\Http\Controllers\Admin\StoreAdminController;
use App\Http\Controllers\AuditLogController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\BootstrapController;
use App\Http\Controllers\CustomerController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FinanceController;
use App\Http\Controllers\OpportunityController;
use App\Http\Controllers\PermissionController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\ProductImportController;
use App\Http\Controllers\QuotationController;
use App\Http\Controllers\RoleController;
use App\Http\Controllers\SettingsController;
use App\Http\Controllers\Store\PublicStoreController;
use App\Http\Controllers\TaxRateController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok', 'time' => now()->toISOString()]));

Route::get('/store', [PublicStoreController::class, 'show']);
Route::get('/store/products', [PublicStoreController::class, 'products']);
Route::get('/store/products/{product}', [PublicStoreController::class, 'product']);
Route::get('/store/collections/{slug}', [PublicStoreController::class, 'collection']);
Route::post('/store/orders', [PublicStoreController::class, 'storeOrder'])->middleware('throttle:10,1');
Route::post('/store/inquiries', [PublicStoreController::class, 'storeInquiry'])->middleware('throttle:10,1');
Route::get('/store/orders/track', [PublicStoreController::class, 'trackOrder'])->middleware('throttle:20,1');
Route::get('/quotations/public/{token}', [QuotationController::class, 'publicShow']);
Route::get('/quotations/public/{token}/pdf', [QuotationController::class, 'publicPdf']);
Route::post('/quotations/public/{token}/accept', [QuotationController::class, 'publicAccept'])->middleware('throttle:10,1');
Route::post('/quotations/public/{token}/reject', [QuotationController::class, 'publicReject'])->middleware('throttle:10,1');

Route::prefix('auth')->group(function (): void {
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

    Route::middleware(['auth:sanctum', 'active'])->group(function (): void {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::put('/password', [AuthController::class, 'password']);
    });
});

Route::middleware(['auth:sanctum', 'active'])->group(function (): void {
    Route::get('/bootstrap', [BootstrapController::class, 'show']);
    Route::get('/dashboard', [DashboardController::class, 'show'])->middleware('permission:dashboard.read');

    Route::get('/products', [ProductController::class, 'index'])->middleware('permission:products.read');
    Route::get('/products/import/schema', [ProductImportController::class, 'schema'])->middleware('permission:products.import,products.create');
    Route::get('/products/import/template', [ProductImportController::class, 'template'])->middleware('permission:products.import,products.create');
    Route::post('/products/import/parse', [ProductImportController::class, 'parse'])->middleware('permission:products.import,products.create');
    Route::post('/products/import/{productImport}/preview', [ProductImportController::class, 'preview'])->middleware('permission:products.import,products.create');
    Route::post('/products/import/{productImport}/confirm', [ProductImportController::class, 'confirm'])->middleware('permission:products.import,products.create');
    Route::get('/products/import/{productImport}/errors', [ProductImportController::class, 'errors'])->middleware('permission:products.import,products.create');
    Route::post('/products/import', [ProductImportController::class, 'importItems'])->middleware('permission:products.import,products.create');
    Route::get('/products/{product}', [ProductController::class, 'show'])->middleware('permission:products.read');
    Route::post('/products', [ProductController::class, 'store'])->middleware('permission:products.create');
    Route::put('/products/{product}', [ProductController::class, 'update'])->middleware('permission:products.update');
    Route::delete('/products/{product}', [ProductController::class, 'destroy'])->middleware('permission:products.delete');

    Route::get('/customers', [CustomerController::class, 'index'])->middleware('permission:customers.read,customers.read_assigned');
    Route::get('/customers/{customer}', [CustomerController::class, 'show'])->middleware('permission:customers.read,customers.read_assigned');
    Route::post('/customers', [CustomerController::class, 'store'])->middleware('permission:customers.create');
    Route::put('/customers/{customer}', [CustomerController::class, 'update'])->middleware('permission:customers.update,customers.update_assigned');
    Route::delete('/customers/{customer}', [CustomerController::class, 'destroy'])->middleware('permission:customers.delete');

    Route::get('/opportunities', [OpportunityController::class, 'index'])->middleware('permission:opportunities.read,opportunities.read_assigned');
    Route::get('/opportunities/{opportunity}', [OpportunityController::class, 'show'])->middleware('permission:opportunities.read,opportunities.read_assigned');
    Route::post('/opportunities', [OpportunityController::class, 'store'])->middleware('permission:opportunities.create');
    Route::put('/opportunities/{opportunity}', [OpportunityController::class, 'update'])->middleware('permission:opportunities.update,opportunities.update_assigned');
    Route::post('/opportunities/{opportunity}/activity', [OpportunityController::class, 'activity'])->middleware('permission:opportunities.update,opportunities.update_assigned');
    Route::post('/opportunities/{opportunity}/duplicate', [OpportunityController::class, 'duplicate'])->middleware('permission:opportunities.duplicate');
    Route::post('/opportunities/{opportunity}/archive', [OpportunityController::class, 'archive'])->middleware('permission:opportunities.archive');
    Route::delete('/opportunities/{opportunity}', [OpportunityController::class, 'destroy'])->middleware('permission:opportunities.delete');

    Route::get('/quotations', [QuotationController::class, 'index'])->middleware('permission:quotations.read,quotations.read_assigned');
    Route::get('/quotations/updates', [QuotationController::class, 'updates'])->middleware('permission:quotations.read,quotations.read_assigned');
    Route::get('/quotations/{quotation}', [QuotationController::class, 'show'])->middleware('permission:quotations.read,quotations.read_assigned');
    Route::post('/quotations', [QuotationController::class, 'store'])->middleware('permission:quotations.create');
    Route::put('/quotations/{quotation}', [QuotationController::class, 'update'])->middleware('permission:quotations.update,quotations.update_assigned');
    Route::post('/quotations/{quotation}/duplicate', [QuotationController::class, 'duplicate'])->middleware('permission:quotations.duplicate');
    Route::post('/quotations/{quotation}/public-link', [QuotationController::class, 'publicLink'])->middleware('permission:quotations.public_link');
    Route::post('/quotations/{quotation}/share', [QuotationController::class, 'sharePayload'])->middleware('permission:quotations.public_link');
    Route::get('/quotations/{quotation}/preview', [QuotationController::class, 'preview'])->middleware('permission:quotations.read,quotations.read_assigned');
    Route::get('/quotations/{quotation}/download', [QuotationController::class, 'download'])->middleware('permission:quotations.export,quotations.print');
    Route::delete('/quotations/{quotation}', [QuotationController::class, 'destroy'])->middleware('permission:quotations.delete');

    Route::get('/settings', [SettingsController::class, 'show'])->middleware('permission:settings.read');
    Route::put('/settings', [SettingsController::class, 'update'])->middleware('permission:settings.update');

    Route::get('/tax-rates', [TaxRateController::class, 'index'])->middleware('permission:tax_rates.read,settings.read,finance.read');
    Route::post('/tax-rates', [TaxRateController::class, 'store'])->middleware('permission:tax_rates.create,finance.update');
    Route::put('/tax-rates/{tax_rate}', [TaxRateController::class, 'update'])->middleware('permission:tax_rates.update,finance.update');
    Route::delete('/tax-rates/{tax_rate}', [TaxRateController::class, 'destroy'])->middleware('permission:tax_rates.delete,finance.update');

    Route::get('/finance', [FinanceController::class, 'overview'])->middleware('permission:finance.read,tax_rates.read,settings.read');
    Route::put('/finance/settings', [FinanceController::class, 'updateSettings'])->middleware('permission:finance.update,settings.update');
    Route::post('/finance/payment-methods', [FinanceController::class, 'storePaymentMethod'])->middleware('permission:finance.update,settings.update');
    Route::put('/finance/payment-methods/{payment_method}', [FinanceController::class, 'updatePaymentMethod'])->middleware('permission:finance.update,settings.update');
    Route::delete('/finance/payment-methods/{payment_method}', [FinanceController::class, 'destroyPaymentMethod'])->middleware('permission:finance.update,settings.update');
    Route::post('/finance/payment-terms', [FinanceController::class, 'storePaymentTerm'])->middleware('permission:finance.update,settings.update');
    Route::put('/finance/payment-terms/{payment_term}', [FinanceController::class, 'updatePaymentTerm'])->middleware('permission:finance.update,settings.update');
    Route::delete('/finance/payment-terms/{payment_term}', [FinanceController::class, 'destroyPaymentTerm'])->middleware('permission:finance.update,settings.update');
    Route::post('/finance/discount-rules', [FinanceController::class, 'storeDiscountRule'])->middleware('permission:finance.update,settings.update');
    Route::put('/finance/discount-rules/{discount_rule}', [FinanceController::class, 'updateDiscountRule'])->middleware('permission:finance.update,settings.update');
    Route::delete('/finance/discount-rules/{discount_rule}', [FinanceController::class, 'destroyDiscountRule'])->middleware('permission:finance.update,settings.update');

    Route::get('/users', [UserController::class, 'index'])->middleware('permission:users.read');
    Route::get('/users/{user}', [UserController::class, 'show'])->middleware('permission:users.read');
    Route::post('/users', [UserController::class, 'store'])->middleware('permission:users.create');
    Route::put('/users/{user}', [UserController::class, 'update'])->middleware('permission:users.update');
    Route::delete('/users/{user}', [UserController::class, 'destroy'])->middleware('permission:users.delete');

    Route::get('/roles', [RoleController::class, 'index'])->middleware('permission:roles.read');
    Route::get('/roles/{role}', [RoleController::class, 'show'])->middleware('permission:roles.read');
    Route::post('/roles', [RoleController::class, 'store'])->middleware('permission:roles.create');
    Route::put('/roles/{role}', [RoleController::class, 'update'])->middleware('permission:roles.update');
    Route::delete('/roles/{role}', [RoleController::class, 'destroy'])->middleware('permission:roles.delete');

    Route::get('/permissions', [PermissionController::class, 'index'])->middleware('permission:permissions.read');
    Route::get('/permissions/{permission}', [PermissionController::class, 'show'])->middleware('permission:permissions.read');
    Route::post('/permissions', [PermissionController::class, 'store'])->middleware('permission:permissions.create');
    Route::put('/permissions/{permission}', [PermissionController::class, 'update'])->middleware('permission:permissions.update');
    Route::delete('/permissions/{permission}', [PermissionController::class, 'destroy'])->middleware('permission:permissions.delete');

    Route::get('/audit-logs', [AuditLogController::class, 'index'])->middleware('permission:audit.read');

    Route::get('/store/admin', [StoreAdminController::class, 'show'])->middleware('permission:store.read,store.update,store.orders');
    Route::put('/store/admin/settings', [StoreAdminController::class, 'updateSettings'])->middleware('permission:store.update');
    Route::put('/store/admin/slides', [StoreAdminController::class, 'updateSlides'])->middleware('permission:store.update');
    Route::put('/store/admin/collections', [StoreAdminController::class, 'updateCollections'])->middleware('permission:store.update');
    Route::put('/store/admin/featured', [StoreAdminController::class, 'updateFeatured'])->middleware('permission:store.update');
    Route::put('/store/admin/banners', [StoreAdminController::class, 'updateBanners'])->middleware('permission:store.update');
    Route::put('/store/admin/menus', [StoreAdminController::class, 'updateMenus'])->middleware('permission:store.update');
    Route::put('/store/admin/trust', [StoreAdminController::class, 'updateTrust'])->middleware('permission:store.update');
    Route::get('/store/admin/orders', [StoreAdminController::class, 'orders'])->middleware('permission:store.read,store.update,store.orders');
    Route::put('/store/admin/orders/{order}', [StoreAdminController::class, 'updateOrder'])->middleware('permission:store.orders,store.update');
    Route::get('/store/admin/inquiries', [StoreAdminController::class, 'inquiries'])->middleware('permission:store.read,store.update,store.orders');
    Route::put('/store/admin/inquiries/{inquiry}', [StoreAdminController::class, 'updateInquiry'])->middleware('permission:store.orders,store.update');
});
