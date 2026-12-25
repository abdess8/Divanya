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

        if (str_starts_with($digits, '212')) {
            // Numéro complet tapé après l'indicatif : « +212 0661… » ou « +212 6 0661… ».
            $digits = preg_replace('/^2126?0(?=[567]\d{8}$)/', '212', $digits) ?? $digits;

            return preg_match('/^212[567]\d{8}$/', $digits) === 1 ? $digits : null;
        }

        // Already international non-MA numbers: 10–15 digits, not starting with 0
        if (! str_starts_with($digits, '0') && strlen($digits) >= 10 && strlen($digits) <= 15) {
            return $digits;
        }

        return null;
    }
}
