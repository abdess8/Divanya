<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('quotations', function (Blueprint $table) {
            $table->timestamp('viewed_at')->nullable()->after('public_link_enabled');
            $table->timestamp('accepted_at')->nullable()->after('viewed_at');
            $table->timestamp('rejected_at')->nullable()->after('accepted_at');
            $table->text('rejection_reason')->nullable()->after('rejected_at');
            $table->string('client_action_ip', 45)->nullable()->after('rejection_reason');
            $table->text('client_action_user_agent')->nullable()->after('client_action_ip');
        });
    }

    public function down(): void
    {
        Schema::table('quotations', function (Blueprint $table) {
            $table->dropColumn([
                'viewed_at',
                'accepted_at',
                'rejected_at',
                'rejection_reason',
                'client_action_ip',
                'client_action_user_agent',
            ]);
        });
    }
};
