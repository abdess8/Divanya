<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payment_methods', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('code')->unique();
            $table->text('description')->nullable();
            $table->boolean('is_default')->default(false);
            $table->string('status')->default('active');
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('payment_terms', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('code')->unique();
            $table->text('description')->nullable();
            $table->json('installments');
            $table->boolean('is_default')->default(false);
            $table->string('status')->default('active');
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('discount_rules', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('type'); // percent | fixed | role_max
            $table->decimal('value', 12, 4)->default(0);
            $table->string('role_slug')->nullable();
            $table->text('description')->nullable();
            $table->boolean('is_default')->default(false);
            $table->string('status')->default('active');
            $table->timestamps();

            $table->index(['type', 'role_slug']);
        });

        Schema::table('company_settings', function (Blueprint $table) {
            $table->string('currency_position')->default('after')->after('currency_symbol');
            $table->unsignedTinyInteger('decimal_places')->default(2)->after('currency_position');
            $table->string('decimal_separator', 4)->default(',')->after('decimal_places');
            $table->string('thousands_separator', 4)->default(' ')->after('decimal_separator');
            $table->string('price_mode')->default('ht')->after('thousands_separator');
            $table->boolean('display_ht')->default(true)->after('price_mode');
            $table->boolean('display_vat')->default(true)->after('display_ht');
            $table->boolean('display_ttc')->default(true)->after('display_vat');
            $table->unsignedBigInteger('default_payment_term_id')->nullable()->after('default_payment_terms');
            $table->unsignedBigInteger('default_payment_method_id')->nullable()->after('default_payment_term_id');
            $table->decimal('default_discount', 8, 4)->default(0)->after('default_payment_method_id');
            $table->boolean('delivery_included_default')->default(false)->after('default_discount');
            $table->decimal('default_delivery_fee', 12, 2)->default(0)->after('delivery_included_default');
            $table->boolean('delivery_taxable')->default(true)->after('default_delivery_fee');
            $table->string('rounding_mode')->default('round')->after('delivery_taxable');
            $table->boolean('discount_before_vat')->default(true)->after('rounding_mode');
            $table->unsignedTinyInteger('quotation_number_padding')->default(4)->after('quotation_prefix');
            $table->unsignedInteger('quotation_start_number')->default(1)->after('quotation_number_padding');
        });
    }

    public function down(): void
    {
        Schema::table('company_settings', function (Blueprint $table) {
            $table->dropColumn([
                'currency_position',
                'decimal_places',
                'decimal_separator',
                'thousands_separator',
                'price_mode',
                'display_ht',
                'display_vat',
                'display_ttc',
                'default_payment_term_id',
                'default_payment_method_id',
                'default_discount',
                'delivery_included_default',
                'default_delivery_fee',
                'delivery_taxable',
                'rounding_mode',
                'discount_before_vat',
                'quotation_number_padding',
                'quotation_start_number',
            ]);
        });

        Schema::dropIfExists('discount_rules');
        Schema::dropIfExists('payment_terms');
        Schema::dropIfExists('payment_methods');
    }
};
