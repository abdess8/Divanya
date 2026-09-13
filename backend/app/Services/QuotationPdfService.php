<?php

namespace App\Services;

use App\Models\CompanySetting;
use App\Models\Quotation;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Spatie\Browsershot\Browsershot;
use Symfony\Component\HttpFoundation\Response;

class QuotationPdfService
{
    public function makeHtml(Quotation $quotation): string
    {
        $quotation->loadMissing(['customer', 'items', 'commercial']);
        $settings = CompanySetting::singleton();

        // Official brand mark — exact file, never regenerated or restyled as text.
        $logoSrc = $this->toDataUri(
            $this->resolvePublicAsset(null, 'divanya-logo-official.png')
            ?? $this->resolvePublicAsset($settings->logo_url, 'divanya-logo-transparent.png')
            ?? $this->resolvePublicAsset(null, 'divanya-logo.png')
        );

        $showroomSrc = $this->toDataUri(
            $this->resolvePublicAsset($settings->showroom_image, 'showroom-facade.jpg')
        );

        $items = $quotation->items->map(function ($item) {
            $item->pdf_image_src = $this->toDataUri($this->resolveItemImage($item->image));

            return $item;
        });

        return view('pdf.quotations.luxury', [
            'quotation' => $quotation,
            'customer' => $quotation->customer,
            'items' => $items,
            'settings' => $settings,
            'logoSrc' => $logoSrc,
            'showroomSrc' => $showroomSrc,
            'productsTotalTtc' => (float) $quotation->items->sum(fn ($item) => (float) ($item->final_price_ttc ?? 0)),
            'deliveryDisplay' => $quotation->delivery_included ? 0.0 : (float) ($quotation->delivery_fee ?? 0),
            'fontFaceCss' => $this->fontFaceCss(),
        ])->render();
    }

    public function makePdfBinary(Quotation $quotation): string
    {
        $html = $this->makeHtml($quotation);

        return $this->browsershot($html)->pdf();
    }

    public function filename(Quotation $quotation): string
    {
        $quotation->loadMissing('customer');
        $client = Str::of((string) ($quotation->customer?->company_name ?: $quotation->customer?->contact_name ?: 'Client'))
            ->ascii()
            ->replaceMatches('/[^A-Za-z0-9]+/', '_')
            ->trim('_')
            ->limit(40, '')
            ->value();

        $reference = preg_replace('/[^A-Za-z0-9\-]+/', '_', (string) $quotation->quotation_number) ?: 'DEVIS';

        return $client !== ''
            ? "DIVANYA_Devis_{$reference}_{$client}.pdf"
            : "DIVANYA_Devis_{$reference}.pdf";
    }

    public function streamInline(Quotation $quotation): Response
    {
        return $this->pdfResponse($quotation, 'inline');
    }

    public function download(Quotation $quotation): Response
    {
        return $this->pdfResponse($quotation, 'attachment');
    }

    private function pdfResponse(Quotation $quotation, string $disposition): Response
    {
        $filename = $this->filename($quotation);
        $binary = $this->makePdfBinary($quotation);

        return response($binary, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => $disposition.'; filename="'.$filename.'"',
            'Content-Length' => (string) strlen($binary),
            'Cache-Control' => 'private, max-age=0, must-revalidate',
        ]);
    }

    private function browsershot(string $html): Browsershot
    {
        $shot = Browsershot::html($html)
            ->format('A4')
            ->margins(0, 0, 0, 0)
            ->showBackground()
            ->emulateMedia('print')
            ->waitUntilNetworkIdle()
            ->timeout(90)
            ->setOption('args', [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage',
                '--font-render-hinting=none',
            ]);

        $chrome = $this->chromePath();
        if ($chrome) {
            $shot->setChromePath($chrome);
        }

        $node = $this->nodePath();
        if ($node) {
            $shot->setNodeBinary($node);
        }

        $npm = $this->npmPath();
        if ($npm) {
            $shot->setNpmBinary($npm);
        }

        return $shot;
    }

    private function nodePath(): ?string
    {
        $candidates = [
            env('NODE_BINARY'),
            'C:\\laragon\\bin\\nodejs\\node-v22\\node.exe',
            'C:\\Program Files\\nodejs\\node.exe',
            '/usr/bin/node',
        ];

        foreach ($candidates as $path) {
            if (is_string($path) && $path !== '' && is_file($path)) {
                return $path;
            }
        }

        return null;
    }

    private function npmPath(): ?string
    {
        $candidates = [
            env('NPM_BINARY'),
            'C:\\laragon\\bin\\nodejs\\node-v22\\npm.cmd',
            'C:\\Program Files\\nodejs\\npm.cmd',
            '/usr/bin/npm',
        ];

        foreach ($candidates as $path) {
            if (is_string($path) && $path !== '' && is_file($path)) {
                return $path;
            }
        }

        return null;
    }

    private function chromePath(): ?string
    {
        $candidates = [
            env('CHROME_PATH'),
            'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
            'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
            '/usr/bin/google-chrome',
            '/usr/bin/chromium-browser',
            '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        ];

        foreach ($candidates as $path) {
            if (is_string($path) && $path !== '' && is_file($path)) {
                return $path;
            }
        }

        return null;
    }

    private function fontFaceCss(): string
    {
        $faces = [
            ['family' => 'Lato', 'file' => 'Lato-Regular.ttf', 'weight' => '400', 'style' => 'normal'],
            ['family' => 'Lato', 'file' => 'Lato-Bold.ttf', 'weight' => '700', 'style' => 'normal'],
            ['family' => 'Lato', 'file' => 'Lato-Italic.ttf', 'weight' => '400', 'style' => 'italic'],
            ['family' => 'Alex Brush', 'file' => 'AlexBrush-Regular.ttf', 'weight' => '400', 'style' => 'normal'],
        ];

        $css = '';
        foreach ($faces as $face) {
            $path = public_path('fonts/'.$face['file']);
            if (! is_file($path)) {
                continue;
            }
            $uri = $this->toDataUri($path);
            if (! $uri) {
                continue;
            }
            $css .= "@font-face{font-family:'{$face['family']}';src:url('{$uri}') format('truetype');font-weight:{$face['weight']};font-style:{$face['style']};font-display:block;}";
        }

        return $css;
    }

    private function toDataUri(?string $pathOrUri): ?string
    {
        if ($pathOrUri === null || $pathOrUri === '') {
            return null;
        }

        if (str_starts_with($pathOrUri, 'data:')) {
            return $pathOrUri;
        }

        if (str_starts_with($pathOrUri, 'http://') || str_starts_with($pathOrUri, 'https://')) {
            try {
                $binary = @file_get_contents($pathOrUri);
                if ($binary === false || $binary === '') {
                    return $pathOrUri;
                }
                $mime = $this->guessMimeFromBytes($binary) ?? 'image/jpeg';

                return 'data:'.$mime.';base64,'.base64_encode($binary);
            } catch (\Throwable) {
                return $pathOrUri;
            }
        }

        if (! is_file($pathOrUri)) {
            return null;
        }

        $binary = @file_get_contents($pathOrUri);
        if ($binary === false || $binary === '') {
            return null;
        }

        $mime = mime_content_type($pathOrUri) ?: ($this->guessMimeFromBytes($binary) ?? 'image/png');

        return 'data:'.$mime.';base64,'.base64_encode($binary);
    }

    private function guessMimeFromBytes(string $binary): ?string
    {
        if (str_starts_with($binary, "\x89PNG")) {
            return 'image/png';
        }
        if (str_starts_with($binary, "\xFF\xD8\xFF")) {
            return 'image/jpeg';
        }
        if (str_starts_with($binary, 'GIF8')) {
            return 'image/gif';
        }

        return null;
    }

    private function resolveItemImage(?string $url): ?string
    {
        if (! is_string($url) || $url === '') {
            return null;
        }

        if (str_starts_with($url, 'data:') || str_starts_with($url, 'http://') || str_starts_with($url, 'https://')) {
            return $url;
        }

        return $this->resolvePublicAsset($url, '');
    }

    private function resolvePublicAsset(?string $url, string $fallback): ?string
    {
        $candidates = [];

        if (is_string($url) && $url !== '') {
            if (str_starts_with($url, 'data:') || str_starts_with($url, 'http://') || str_starts_with($url, 'https://')) {
                return $url;
            }

            if (str_starts_with($url, '/storage/')) {
                $candidates[] = storage_path('app/public/'.ltrim(substr($url, strlen('/storage/')), '/'));
            }

            $relative = ltrim(parse_url($url, PHP_URL_PATH) ?: $url, '/');
            $candidates[] = public_path($relative);
            $candidates[] = storage_path('app/public/'.$relative);
        }

        if ($fallback !== '') {
            $candidates[] = public_path($fallback);
        }

        $candidates[] = public_path('divanya-logo-official.png');
        $candidates[] = public_path('divanya-logo-transparent.png');
        $candidates[] = public_path('divanya-logo.png');

        foreach ($candidates as $path) {
            if (is_string($path) && $path !== '' && is_file($path)) {
                return $path;
            }
        }

        return null;
    }
}
