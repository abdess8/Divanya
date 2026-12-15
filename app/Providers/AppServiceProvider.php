<?php

namespace App\Providers;

use App\Models\Customer;
use App\Models\Opportunity;
use App\Models\Quotation;
use App\Services\GoogleSheetSync;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Route;
use Throwable;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Quotation::saved(fn (Quotation $q) => GoogleSheetSync::schedule((string) $q->id));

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

        $this->migrateAfterGitSync();
    }

    /**
     * Sans accès SSH, `php artisan migrate --force` n'est pas lancé après une synchro Git.
     * Une fois par nouvel ensemble de migrations, la première requête web les applique
     * (verrou fichier : une seule requête à la fois), comme scripts/hostinger-deploy.sh.
     */
    private function migrateAfterGitSync(): void
    {
        if ($this->app->runningInConsole() || $this->app->runningUnitTests()) {
            return;
        }
        $files = glob(database_path('migrations/*.php')) ?: [];
        sort($files);
        $marker = storage_path('framework/migrated-'.md5(implode('|', array_map('basename', $files))));
        if (is_file($marker)) {
            return;
        }
        $lock = @fopen(storage_path('framework/migrate.lock'), 'c');
        if (! $lock || ! flock($lock, LOCK_EX | LOCK_NB)) {
            return;
        }
        try {
            if (! is_file($marker)) {
                Artisan::call('migrate', ['--force' => true]);
                foreach (glob(storage_path('framework/migrated-*')) ?: [] as $old) {
                    @unlink($old);
                }
                file_put_contents($marker, date('c')."\n".Artisan::output());
            }
        } catch (Throwable $e) {
            Log::error('Migration automatique après synchro Git : '.$e->getMessage());
        } finally {
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }
}
