<?php

namespace App\Services;

use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class SettingsImageService
{
    private const MAX_BYTES = 5 * 1024 * 1024;

    public function store(string $value, string $kind): string
    {
        if (! str_starts_with($value, 'data:')) {
            if (! preg_match('#^(https?://|/)#i', $value)) {
                throw ValidationException::withMessages([$kind => 'Une URL HTTP(S), un chemin public ou une image base64 est attendu.']);
            }

            return $value;
        }

        if (! preg_match('#^data:image/(png|jpeg|webp);base64,([A-Za-z0-9+/=\r\n]+)$#', $value, $matches)) {
            throw ValidationException::withMessages([$kind => 'Image base64 invalide. Formats autorisés : PNG, JPEG et WEBP.']);
        }

        $binary = base64_decode(preg_replace('/\s+/', '', $matches[2]), true);
        if ($binary === false || strlen($binary) > self::MAX_BYTES) {
            throw ValidationException::withMessages([$kind => 'Image invalide ou supérieure à 5 Mo.']);
        }

        $mime = (new \finfo(FILEINFO_MIME_TYPE))->buffer($binary);
        $extensions = ['image/png' => 'png', 'image/jpeg' => 'jpg', 'image/webp' => 'webp'];
        if (! isset($extensions[$mime])) {
            throw ValidationException::withMessages([$kind => 'Le contenu ne correspond pas à une image PNG, JPEG ou WEBP.']);
        }

        $path = "company/{$kind}-".Str::lower((string) Str::ulid()).'.'.$extensions[$mime];
        Storage::disk('public')->put($path, $binary);

        return Storage::disk('public')->url($path);
    }
}
