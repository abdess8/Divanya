<?php

namespace App\Support;

class WhatsAppPhone
{
    /**
     * Normalize a Moroccan (or already international) phone number for wa.me.
     * Returns digits only with country code (e.g. 2126XXXXXXXX) or null if invalid.
     */
    public static function normalize(?string $phone): ?string
    {
        if ($phone === null || trim($phone) === '') {
            return null;
        }

        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        if ($digits === '') {
            return null;
        }

        if (str_starts_with($digits, '00')) {
            $digits = substr($digits, 2);
        }

        if (str_starts_with($digits, '0') && strlen($digits) === 10) {
            $digits = '212'.substr($digits, 1);
        }

        if (str_starts_with($digits, '212') && strlen($digits) === 12) {
            $local = substr($digits, 3, 1);

            return in_array($local, ['5', '6', '7'], true) ? $digits : null;
        }

        // Already international non-MA numbers: 10–15 digits, not starting with 0
        if (! str_starts_with($digits, '0') && strlen($digits) >= 10 && strlen($digits) <= 15) {
            return $digits;
        }

        return null;
    }
}
