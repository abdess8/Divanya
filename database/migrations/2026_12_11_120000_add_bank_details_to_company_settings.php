<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('company_settings', function (Blueprint $table) {
            $table->string('bank_name')->nullable();
            $table->string('bank_rib')->nullable();
            $table->string('bank_iban')->nullable();
            $table->string('bank_swift')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('company_settings', function (Blueprint $table) {
            $table->dropColumn(['bank_name', 'bank_rib', 'bank_iban', 'bank_swift']);
        });
    }
};
