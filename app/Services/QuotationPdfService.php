<?php

namespace App\Services;

use App\Models\CompanySetting;
use App\Models\Quotation;
use App\Support\QuotationPagination;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Str;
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

        $offset = 0;
        $itemPages = collect(QuotationPagination::split(
            $items->map(fn ($item) => $item->only(['title', 'dimensions', 'reference']))->all(),
            filled($settings->bank_rib),
        ))->map(function (int $count) use ($items, &$offset) {
            $page = $items->slice($offset, $count)->values();
            $offset += $count;

            return $page;
        });

        return view('pdf.quotations.luxury', [
            'quotation' => $quotation,
            'customer' => $quotation->customer,
            'items' => $items,
            'itemPages' => $itemPages,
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

        $pdf = Pdf::loadHTML($html)
            ->setPaper('a4', 'portrait')
            ->setOption([
                'isHtml5ParserEnabled' => true,
                'isRemoteEnabled' => false,
                'isFontSubsettingEnabled' => true,
                'defaultFont' => 'DejaVu Sans',
                'chroot' => base_path(),
                'dpi' => 96,
            ]);

        $pdf->render();

        $dompdf = $pdf->getDomPDF();
        $canvas = $dompdf->getCanvas();
        $fontMetrics = $dompdf->getFontMetrics();
        $font = $fontMetrics->getFont('DejaVu Sans', 'bold');

        // Page index lives in the @page bottom margin (16mm), not in HTML footers.
        // DomPDF canvas y grows downward. text($x,$y) treats $y as the TOP of the glyphs
        // (adapter does: addText(..., flip(y) - fontHeight, ...)).
        // For ~10mm clearance below the glyphs:
        //   textTop = pageHeight - clearanceBelow - fontHeight
        $size = 7.0;
        $color = [140 / 255, 122 / 255, 93 / 255]; // #8C7A5D
        $gold = [201 / 255, 164 / 255, 74 / 255]; // #C9A44A
        $rightMargin = 28.0;
        $clearanceBelowPt = 10.0 * 72.0 / 25.4; // 10mm
        $charSpace = 1.2;
        $pageWidth = (float) $canvas->get_width();
        $pageHeight = (float) $canvas->get_height();
        $fontHeight = (float) $fontMetrics->getFontHeight($font, $size);
        $textTopY = $pageHeight - $clearanceBelowPt - $fontHeight;
        $ruleY = $textTopY - 4.0;

        $canvas->page_script(function (int $pageNumber, int $pageCount, $pdfCanvas, $metrics) use (
            $font,
            $size,
            $color,
            $gold,
            $rightMargin,
            $charSpace,
            $pageWidth,
            $textTopY,
            $ruleY
        ): void {
            $text = sprintf('PAGE %02d — %02d', $pageNumber, $pageCount);
            $textWidth = $metrics->getTextWidth($text, $font, $size) + (max(mb_strlen($text) - 1, 0) * $charSpace);
            $x = $pageWidth - $rightMargin - $textWidth;

            if ($pageNumber === 1) {
                $ruleW = 56.0;
                $pdfCanvas->line($x + $textWidth - $ruleW, $ruleY, $x + $textWidth, $ruleY, $gold, 0.7);
            }

            $pdfCanvas->text($x, $textTopY, $text, $font, $size, $color, 0.0, $charSpace);
        });

        return $dompdf->output();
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

    /**
     * DomPDF reads local TTF via @font-face file URLs (within chroot).
     * Data-URI fonts are unreliable in DomPDF.
     */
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
            // DomPDF expects forward slashes; path must stay under base_path() chroot.
            $url = str_replace('\\', '/', $path);
            $css .= "@font-face{font-family:'{$face['family']}';src:url('file://{$url}');font-weight:{$face['weight']};font-style:{$face['style']};}";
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

            if (str_starts_with($url, '/uploads/')) {
                $uploadsRelative = ltrim(substr($url, strlen('/uploads/')), '/');
                $candidates[] = public_path('uploads/'.$uploadsRelative);
                $candidates[] = storage_path('app/public/'.$uploadsRelative);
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
