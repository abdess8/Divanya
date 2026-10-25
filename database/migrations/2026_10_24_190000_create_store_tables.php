<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('store_settings', function (Blueprint $table) {
            $table->unsignedTinyInteger('id')->primary();
            $table->string('brand_name');
            $table->string('brand_subtitle');
            $table->string('search_placeholder');
            $table->string('currency_label')->default('DH');
            $table->string('contact_email');
            $table->string('contact_phone');
            $table->string('contact_address');
            $table->string('contact_city');
            $table->string('about_title');
            $table->text('about_body');
            $table->string('pro_title');
            $table->text('pro_intro');
            $table->json('pro_points');
            $table->string('section_kicker');
            $table->string('section_title');
            $table->string('collections_title');
            $table->text('footer_text');
            $table->timestamps();
        });

        Schema::create('store_slides', function (Blueprint $table) {
            $table->id();
            $table->string('eyebrow');
            $table->string('title');
            $table->text('subtitle');
            $table->text('mobile_subtitle')->nullable();
            $table->string('image', 2000);
            $table->string('primary_label');
            $table->string('primary_href');
            $table->string('secondary_label')->nullable();
            $table->string('secondary_href')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('store_collections', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description');
            $table->string('image', 2000);
            $table->string('product_category')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->boolean('show_on_home')->default(true);
            $table->timestamps();
        });

        Schema::create('store_featured_products', function (Blueprint $table) {
            $table->id();
            $table->string('product_id');
            $table->string('badge')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->foreign('product_id')->references('id')->on('products')->cascadeOnDelete();
            $table->unique('product_id');
        });

        Schema::create('store_banners', function (Blueprint $table) {
            $table->id();
            $table->string('slot')->unique();
            $table->string('eyebrow')->nullable();
            $table->string('title');
            $table->string('mobile_title')->nullable();
            $table->text('subtitle')->nullable();
            $table->text('body')->nullable();
            $table->string('image', 2000)->nullable();
            $table->string('cta_label')->nullable();
            $table->string('cta_href')->nullable();
            $table->json('points')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('store_menu_items', function (Blueprint $table) {
            $table->id();
            $table->string('label');
            $table->string('href');
            $table->string('style')->default('link');
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('store_trust_items', function (Blueprint $table) {
            $table->id();
            $table->string('icon');
            $table->string('title');
            $table->string('subtitle');
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('store_orders', function (Blueprint $table) {
            $table->id();
            $table->string('reference')->unique();
            $table->string('customer_name');
            $table->string('email');
            $table->string('phone');
            $table->string('city');
            $table->string('address');
            $table->text('notes')->nullable();
            $table->string('status')->default('nouveau');
            $table->decimal('total_ttc', 12, 2);
            $table->timestamps();
        });

        Schema::create('store_order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('store_order_id')->constrained()->cascadeOnDelete();
            $table->string('product_id')->nullable();
            $table->string('title');
            $table->string('reference_code');
            $table->string('image', 2000)->nullable();
            $table->decimal('unit_price_ttc', 12, 2);
            $table->unsignedInteger('quantity');
            $table->decimal('line_total', 12, 2);
            $table->timestamps();

            $table->foreign('product_id')->references('id')->on('products')->nullOnDelete();
        });

        Schema::create('store_inquiries', function (Blueprint $table) {
            $table->id();
            $table->string('type');
            $table->string('name');
            $table->string('email');
            $table->string('phone');
            $table->string('company')->nullable();
            $table->string('city')->nullable();
            $table->text('message');
            $table->string('status')->default('nouveau');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('store_inquiries');
        Schema::dropIfExists('store_order_items');
        Schema::dropIfExists('store_orders');
        Schema::dropIfExists('store_trust_items');
        Schema::dropIfExists('store_menu_items');
        Schema::dropIfExists('store_banners');
        Schema::dropIfExists('store_featured_products');
        Schema::dropIfExists('store_collections');
        Schema::dropIfExists('store_slides');
        Schema::dropIfExists('store_settings');
    }
};
