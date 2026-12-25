<?php

namespace Tests\Unit;

use App\Support\WhatsAppPhone;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class WhatsAppPhoneTest extends TestCase
{
    #[DataProvider('phones')]
    public function test_normalize(?string $input, ?string $expected): void
    {
        $this->assertSame($expected, WhatsAppPhone::normalize($input));
    }

    public static function phones(): array
    {
        return [
            'local' => ['06 12 34 56 78', '212612345678'],
            'international' => ['+212 6 12 34 56 78', '212612345678'],
            '00 prefix' => ['00212612345678', '212612345678'],
            'full number after +212 6' => ['+212 6 0612345678', '212612345678'],
            'full number after +212' => ['+212 0712345678', '212712345678'],
            'landline' => ['0522123456', '212522123456'],
            'France' => ['+33612345678', '33612345678'],
            'prefix only' => ['+212 6', null],
            'too long' => ['+212 6 12 34 56 78 99', null],
            'dash' => ['-', null],
            'empty' => [null, null],
        ];
    }
}
