<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('roles', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->boolean('is_system')->default(false);
            $table->string('status')->default('active');
            $table->timestamps();

            $table->index('status');
        });

        Schema::create('permissions', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('module');
            $table->string('action');
            $table->text('description')->nullable();
            $table->boolean('is_system')->default(true);
            $table->string('status')->default('active');
            $table->timestamps();

            $table->unique(['module', 'action']);
            $table->index('module');
            $table->index('status');
        });

        Schema::create('permission_role', function (Blueprint $table) {
            $table->id();
            $table->foreignId('role_id')->constrained()->cascadeOnDelete();
            $table->foreignId('permission_id')->constrained()->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['role_id', 'permission_id']);
        });

        Schema::create('tax_rates', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->decimal('rate', 5, 4);
            $table->text('description')->nullable();
            $table->boolean('is_default')->default(false);
            $table->string('status')->default('active');
            $table->timestamps();

            $table->index('status');
        });

        $now = now();
        $roleIds = [];
        foreach ([
            ['name' => 'Super Admin', 'slug' => 'superadmin', 'description' => 'Accès complet au système.', 'is_system' => true],
            ['name' => 'Responsable commercial', 'slug' => 'sales_manager', 'description' => 'Pilotage de l’équipe commerciale.', 'is_system' => true],
            ['name' => 'Commercial', 'slug' => 'sales', 'description' => 'Portefeuille assigné.', 'is_system' => true],
            ['name' => 'Lecteur', 'slug' => 'viewer', 'description' => 'Lecture seule.', 'is_system' => true],
        ] as $role) {
            $roleIds[$role['slug']] = DB::table('roles')->insertGetId($role + [
                'status' => 'active',
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        Schema::table('users', function (Blueprint $table) {
            $table->string('first_name')->nullable()->after('name');
            $table->string('last_name')->nullable()->after('first_name');
            $table->foreignId('role_id')->nullable()->after('email')->constrained()->restrictOnDelete();
            $table->timestamp('last_login_at')->nullable()->after('active');
        });

        if (Schema::hasColumn('users', 'role')) {
            DB::table('users')->where('role', 'directrice')->update(['role_id' => $roleIds['superadmin']]);
            DB::table('users')->where('role', 'commercial')->update(['role_id' => $roleIds['sales']]);
            DB::table('users')->whereNull('role_id')->update(['role_id' => $roleIds['sales']]);

            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('role');
            });
        }

        Schema::table('company_settings', function (Blueprint $table) {
            $table->string('legal_name')->nullable()->after('company_name');
            $table->string('country')->default('Maroc')->after('city');
            $table->string('currency')->default('MAD')->after('patente');
            $table->string('currency_symbol')->default('DH')->after('currency');
            $table->string('timezone')->default('Africa/Casablanca')->after('currency_symbol');
            $table->string('locale')->default('fr')->after('timezone');
            $table->string('date_format')->default('d/m/Y')->after('locale');
            $table->string('quotation_prefix')->default('DEV')->after('date_format');
            $table->string('primary_color')->default('#D99A00')->after('logo_url');
            $table->string('secondary_color')->default('#171717')->after('primary_color');
            $table->string('accent_color')->default('#C9A227')->after('secondary_color');
            $table->string('background_color')->default('#F8F9FA')->after('accent_color');
            $table->text('favicon_url')->nullable()->after('background_color');
        });

        Schema::table('customers', function (Blueprint $table) {
            $table->string('assigned_to')->nullable()->after('type');
            $table->string('created_by')->nullable()->after('assigned_to');
            $table->string('updated_by')->nullable()->after('created_by');

            $table->foreign('assigned_to')->references('id')->on('users')->nullOnDelete();
            $table->foreign('created_by')->references('id')->on('users')->nullOnDelete();
            $table->foreign('updated_by')->references('id')->on('users')->nullOnDelete();
            $table->index('assigned_to');
        });

        Schema::table('opportunities', function (Blueprint $table) {
            $table->string('created_by')->nullable()->after('archived');
            $table->string('updated_by')->nullable()->after('created_by');
            $table->foreign('created_by')->references('id')->on('users')->nullOnDelete();
            $table->foreign('updated_by')->references('id')->on('users')->nullOnDelete();
        });

        Schema::table('quotations', function (Blueprint $table) {
            $table->string('created_by')->nullable()->after('public_link_enabled');
            $table->string('updated_by')->nullable()->after('created_by');
            $table->foreign('created_by')->references('id')->on('users')->nullOnDelete();
            $table->foreign('updated_by')->references('id')->on('users')->nullOnDelete();
        });

        Schema::table('audit_logs', function (Blueprint $table) {
            $table->json('metadata')->nullable()->after('ip');
        });
    }

    public function down(): void
    {
        Schema::table('audit_logs', function (Blueprint $table) {
            $table->dropColumn('metadata');
        });

        Schema::table('quotations', function (Blueprint $table) {
            $table->dropForeign(['created_by']);
            $table->dropForeign(['updated_by']);
            $table->dropColumn(['created_by', 'updated_by']);
        });

        Schema::table('opportunities', function (Blueprint $table) {
            $table->dropForeign(['created_by']);
            $table->dropForeign(['updated_by']);
            $table->dropColumn(['created_by', 'updated_by']);
        });

        Schema::table('customers', function (Blueprint $table) {
            $table->dropForeign(['assigned_to']);
            $table->dropForeign(['created_by']);
            $table->dropForeign(['updated_by']);
            $table->dropColumn(['assigned_to', 'created_by', 'updated_by']);
        });

        Schema::table('company_settings', function (Blueprint $table) {
            $table->dropColumn([
                'legal_name', 'country', 'currency', 'currency_symbol', 'timezone',
                'locale', 'date_format', 'quotation_prefix', 'primary_color',
                'secondary_color', 'accent_color', 'background_color', 'favicon_url',
            ]);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->string('role')->default('commercial')->after('email');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['role_id']);
            $table->dropColumn(['first_name', 'last_name', 'role_id', 'last_login_at']);
        });

        Schema::dropIfExists('tax_rates');
        Schema::dropIfExists('permission_role');
        Schema::dropIfExists('permissions');
        Schema::dropIfExists('roles');
    }
};
