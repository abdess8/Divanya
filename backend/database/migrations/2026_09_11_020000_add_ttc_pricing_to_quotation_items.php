<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('quotation_items', function (Blueprint $table) {
            $table->decimal('unit_price_ttc', 12, 2)->nullable()->after('unit_price_ht');
            $table->decimal('discount_percent', 5, 2)->default(0)->after('quantity');
            $table->decimal('final_price_ttc', 12, 2)->nullable()->after('discount_percent');
        });

        // Backfill TTC from HT using each quotation's vat_rate (fallback 20%).
        $items = DB::table('quotation_items')
            ->leftJoin('quotations', 'quotations.id', '=', 'quotation_items.quotation_id')
            ->select([
                'quotation_items.id',
                'quotation_items.unit_price_ht',
                'quotation_items.quantity',
                'quotation_items.total_ht',
                'quotations.vat_rate',
            ])
            ->get();

        foreach ($items as $item) {
            $vatRate = (float) ($item->vat_rate ?? 0.2);
            if ($vatRate < 0) {
                $vatRate = 0.2;
            }
            $unitTtc = round((float) $item->unit_price_ht * (1 + $vatRate), 2);
            $qty = max(1, (int) $item->quantity);
            $finalTtc = round($qty * $unitTtc, 2);

            DB::table('quotation_items')->where('id', $item->id)->update([
                'unit_price_ttc' => $unitTtc,
                'discount_percent' => 0,
                'final_price_ttc' => $finalTtc,
            ]);
        }
    }

    public function down(): void
    {
        Schema::table('quotation_items', function (Blueprint $table) {
            $table->dropColumn(['unit_price_ttc', 'discount_percent', 'final_price_ttc']);
        });
    }
};
