<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->string('reference')->unique();
            $table->string('title');
            $table->string('category');
            $table->string('subcategory')->nullable();
            $table->text('description');
            $table->text('short_description')->nullable();
            $table->text('image');
            $table->json('additional_images')->nullable();
            $table->string('unit');
            $table->decimal('purchase_price', 12, 2)->nullable();
            $table->decimal('selling_price_ht', 12, 2);
            $table->decimal('vat', 5, 4);
            $table->decimal('selling_price_ttc', 12, 2);
            $table->string('dimensions')->nullable();
            $table->string('material')->nullable();
            $table->string('color')->nullable();
            $table->string('brand')->nullable();
            $table->string('stock_status');
            $table->boolean('active')->default(true);
            $table->timestamps();
        });

        Schema::create('customers', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->string('company_name');
            $table->string('contact_name');
            $table->string('phone');
            $table->string('email');
            $table->text('address');
            $table->string('city');
            $table->string('ice')->nullable();
            $table->string('if_num')->nullable();
            $table->text('notes')->nullable();
            $table->string('type')->nullable();
            $table->timestamps();
        });

        Schema::create('opportunities', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->string('project_name');
            $table->string('customer_id');
            $table->string('client_type')->nullable();
            $table->string('commercial_id');
            $table->decimal('estimated_amount_ht', 12, 2);
            $table->decimal('estimated_amount_ttc', 12, 2);
            $table->unsignedTinyInteger('probability');
            $table->date('expected_closing_date');
            $table->string('status');
            $table->string('priority');
            $table->string('source');
            $table->text('description');
            $table->string('project_location');
            $table->text('notes')->nullable();
            $table->string('loss_reason')->nullable();
            $table->string('last_activity');
            $table->boolean('archived')->default(false);
            $table->timestamps();

            $table->foreign('customer_id')->references('id')->on('customers')->restrictOnDelete();
            $table->foreign('commercial_id')->references('id')->on('users')->restrictOnDelete();
        });

        Schema::create('opportunity_activities', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->string('opportunity_id');
            $table->string('type');
            $table->string('title');
            $table->text('description');
            $table->string('user');
            $table->string('date');
            $table->timestamps();

            $table->foreign('opportunity_id')->references('id')->on('opportunities')->cascadeOnDelete();
        });

        Schema::create('opportunity_attachments', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->string('opportunity_id');
            $table->string('name');
            $table->string('size');
            $table->string('type');
            $table->text('url');
            $table->date('date');
            $table->timestamps();

            $table->foreign('opportunity_id')->references('id')->on('opportunities')->cascadeOnDelete();
        });

        Schema::create('quotations', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->string('quotation_number')->unique();
            $table->string('customer_id');
            $table->string('commercial_id');
            $table->string('opportunity_id')->nullable();
            $table->string('project_title');
            $table->string('delivery_location');
            $table->string('date');
            $table->unsignedInteger('validity_days');
            $table->string('status');
            $table->string('visual_mode')->nullable();
            $table->decimal('delivery_fee', 12, 2)->nullable();
            $table->boolean('delivery_included')->nullable();
            $table->unsignedTinyInteger('deposit_percentage')->nullable();
            $table->decimal('total_ht', 12, 2);
            $table->decimal('vat_rate', 5, 4);
            $table->decimal('vat_amount', 12, 2);
            $table->decimal('total_ttc', 12, 2);
            $table->text('notes')->nullable();
            $table->string('delivery_delay');
            $table->string('payment_terms');
            $table->string('public_token')->unique();
            $table->boolean('public_link_enabled')->default(false);
            $table->timestamps();

            $table->foreign('customer_id')->references('id')->on('customers')->restrictOnDelete();
            $table->foreign('commercial_id')->references('id')->on('users')->restrictOnDelete();
            $table->foreign('opportunity_id')->references('id')->on('opportunities')->nullOnDelete();
        });

        Schema::create('quotation_items', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->string('quotation_id');
            $table->string('product_id')->nullable();
            $table->string('reference');
            $table->string('title');
            $table->text('description');
            $table->text('image');
            $table->string('unit');
            $table->string('dimensions')->nullable();
            $table->decimal('unit_price_ht', 12, 2);
            $table->unsignedInteger('quantity');
            $table->decimal('total_ht', 12, 2);
            $table->timestamps();

            $table->foreign('quotation_id')->references('id')->on('quotations')->cascadeOnDelete();
            $table->foreign('product_id')->references('id')->on('products')->nullOnDelete();
        });

        Schema::create('company_settings', function (Blueprint $table) {
            $table->unsignedTinyInteger('id')->primary();
            $table->string('company_name');
            $table->string('subtitle');
            $table->text('logo_url')->nullable();
            $table->text('address');
            $table->string('showroom');
            $table->string('city');
            $table->string('phone');
            $table->string('email');
            $table->string('website');
            $table->string('ice');
            $table->string('if_num');
            $table->string('rc');
            $table->string('patente');
            $table->decimal('default_vat', 5, 4);
            $table->unsignedInteger('quotation_validity');
            $table->string('default_quotation_mode')->nullable();
            $table->text('payment_conditions');
            $table->text('delivery_conditions');
            $table->text('presentation_text');
            $table->text('default_footer');
            $table->text('showroom_image')->nullable();
            $table->text('instagram_url')->nullable();
            $table->text('facebook_url')->nullable();
            $table->text('google_maps_url')->nullable();
            $table->string('whatsapp_number')->nullable();
            $table->string('whatsapp_number_2')->nullable();
            $table->unsignedTinyInteger('default_deposit_percentage')->nullable();
            $table->string('default_delivery_terms')->nullable();
            $table->string('default_payment_terms')->nullable();
            $table->timestamps();
        });

        Schema::create('audit_logs', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->string('user_id');
            $table->string('user_name');
            $table->string('user_role');
            $table->string('action');
            $table->string('entity');
            $table->string('entity_id');
            $table->text('entity_label')->nullable();
            $table->string('timestamp');
            $table->string('ip');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('company_settings');
        Schema::dropIfExists('quotation_items');
        Schema::dropIfExists('quotations');
        Schema::dropIfExists('opportunity_attachments');
        Schema::dropIfExists('opportunity_activities');
        Schema::dropIfExists('opportunities');
        Schema::dropIfExists('customers');
        Schema::dropIfExists('products');
    }
};
