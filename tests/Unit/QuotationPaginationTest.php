<?php

namespace Tests\Unit;

use App\Support\QuotationPagination;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class QuotationPaginationTest extends TestCase
{
    /** @return array<string, array{int}> */
    public static function itemCounts(): array
    {
        return ['aucun' => [0], '1' => [1], '3' => [3], '6' => [6], '9' => [9], '12' => [12], '25' => [25], '60' => [60]];
    }

    #[DataProvider('itemCounts')]
    public function test_every_item_is_placed_once_and_the_summary_page_is_not_empty(int $count): void
    {
        $item = ['title' => 'Canapé modulaire', 'dimensions' => 'L 280 cm', 'reference' => 'DIV-001'];

        foreach ([false, true] as $hasBankDetails) {
            $pages = QuotationPagination::split(array_fill(0, $count, $item), $hasBankDetails);

            $this->assertSame($count, array_sum($pages));
            if ($count > 1) {
                $this->assertGreaterThan(0, min($pages));
            }
        }
    }

    public function test_short_quotation_keeps_a_single_articles_page(): void
    {
        $item = ['title' => 'Canapé modulaire', 'dimensions' => 'L 280 cm', 'reference' => 'DIV-001'];

        $this->assertSame([3], QuotationPagination::split(array_fill(0, 3, $item), true));
    }
}
