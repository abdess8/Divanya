<?php

namespace Tests\Unit;

use App\Services\QuotationPricing;
use PHPUnit\Framework\TestCase;

class QuotationPricingTest extends TestCase
{
    public function test_line_final_price_cases(): void
    {
        $cases = [
            ['qty' => 1, 'unit' => 10000, 'discount' => 10, 'expected' => 9000],
            ['qty' => 2, 'unit' => 5000, 'discount' => 5, 'expected' => 9500],
            ['qty' => 1, 'unit' => 8000, 'discount' => 15, 'expected' => 6800],
            ['qty' => 3, 'unit' => 1000, 'discount' => 10, 'expected' => 2700],
            ['qty' => 2, 'unit' => 1000, 'discount' => 0, 'expected' => 2000],
            ['qty' => 1, 'unit' => 1000, 'discount' => 100, 'expected' => 0],
        ];

        foreach ($cases as $case) {
            $calc = QuotationPricing::calculateItem([
                'quantity' => $case['qty'],
                'unitPriceTTC' => $case['unit'],
                'discountPercent' => $case['discount'],
            ], 0.2);

            $this->assertSame(
                (float) $case['expected'],
                $calc['finalPriceTTC'],
                "Failed case qty={$case['qty']} unit={$case['unit']} discount={$case['discount']}"
            );
        }
    }

    public function test_products_total_and_vat_extraction(): void
    {
        $totals = QuotationPricing::calculateTotals([
            ['unitPriceTTC' => 10000, 'quantity' => 1, 'discountPercent' => 10],
            ['unitPriceTTC' => 5000, 'quantity' => 2, 'discountPercent' => 5],
            ['unitPriceTTC' => 8000, 'quantity' => 1, 'discountPercent' => 15],
        ], 0.2, 100, false);

        $this->assertSame(25300.0, $totals['productsTotalTTC']);
        $this->assertSame(4216.67, $totals['vatAmount']);
        $this->assertSame(100.0, $totals['deliveryTTC']);
        $this->assertSame(25400.0, $totals['totalTTC']);
    }
}
