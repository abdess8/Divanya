<?php

namespace App\Services;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Worksheet\Drawing;
use PhpOffice\PhpSpreadsheet\Worksheet\MemoryDrawing;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use ZipArchive;

/**
 * Extracts embedded worksheet images and associates them with Excel row/column
 * using drawing anchors (PhpSpreadsheet) and Open XML relationships as fallback.
 */
class EmbeddedExcelImageExtractor
{
    public const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

    public const MAX_DIMENSION = 8000;

    /** @var list<string> */
    public const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif'];

    /** @var array<string, string> */
    public const MIME_TO_EXT = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
        'image/gif' => 'gif',
    ];

    /**
     * @return array{
     *   imagesByRow: array<int, list<array{col: int, url: string, warnings: list<string>}>>,
     *   errorsByRow: array<int, list<string>>
     * }
     */
    public function extract(string $absoluteXlsxPath, Worksheet $sheet, ?string $importId): array
    {
        $imagesByRow = [];
        $errorsByRow = [];

        $this->extractFromDrawings($sheet, $importId, $imagesByRow, $errorsByRow);

        $extension = strtolower(pathinfo($absoluteXlsxPath, PATHINFO_EXTENSION));
        if ($extension === 'xlsx' && is_readable($absoluteXlsxPath)) {
            $this->extractFromOpenXml($absoluteXlsxPath, $importId, $imagesByRow, $errorsByRow);
            // Office 365 "Picture in Cell" — no drawings/, uses richData + cell vm= metadata.
            $this->extractFromRichDataCellImages($absoluteXlsxPath, $importId, $imagesByRow, $errorsByRow);
        }

        ksort($imagesByRow);

        return [
            'imagesByRow' => $imagesByRow,
            'errorsByRow' => $errorsByRow,
        ];
    }

    /**
     * @param  array<int, list<array{col: int, url: string, warnings: list<string>}>>  $imagesByRow
     * @param  array<int, list<string>>  $errorsByRow
     */
    private function extractFromDrawings(
        Worksheet $sheet,
        ?string $importId,
        array &$imagesByRow,
        array &$errorsByRow
    ): void {
        try {
            $drawings = $sheet->getDrawingCollection();
        } catch (\Throwable $e) {
            Log::warning('product_import.drawing_collection_failed', [
                'import_id' => $importId,
                'message' => $e->getMessage(),
            ]);

            return;
        }

        foreach ($drawings as $drawing) {
            $coordinates = method_exists($drawing, 'getCoordinates') ? (string) $drawing->getCoordinates() : '';
            if ($coordinates === '') {
                continue;
            }

            try {
                [$colLetter, $rowIndex] = Coordinate::coordinateFromString($coordinates);
                $colIndex = Coordinate::columnIndexFromString($colLetter);
                $rowIndex = (int) $rowIndex;
            } catch (\Throwable) {
                continue;
            }

            if ($rowIndex < 2) {
                continue;
            }

            if ($this->alreadyHasImageAt($imagesByRow, $rowIndex, $colIndex)) {
                continue;
            }

            try {
                [$binary, $ext] = $this->binaryFromDrawing($drawing);
            } catch (\Throwable $e) {
                Log::warning('product_import.embedded_image_read_failed', [
                    'import_id' => $importId,
                    'row' => $rowIndex,
                    'message' => $e->getMessage(),
                ]);
                $errorsByRow[$rowIndex][] = 'Invalid or unsupported embedded image';

                continue;
            }

            if ($binary === null) {
                $errorsByRow[$rowIndex][] = 'Invalid or unsupported embedded image';

                continue;
            }

            $stored = $this->storeValidatedBinary($binary, $ext, $importId, $rowIndex, $colIndex);
            if ($stored === null) {
                $errorsByRow[$rowIndex][] = 'Invalid or unsupported embedded image';

                continue;
            }

            $imagesByRow[$rowIndex][] = [
                'col' => $colIndex,
                'url' => $stored,
                'warnings' => [],
            ];
        }
    }

    /**
     * @return array{0: ?string, 1: string}
     */
    private function binaryFromDrawing(object $drawing): array
    {
        if ($drawing instanceof MemoryDrawing) {
            ob_start();
            call_user_func($drawing->getRenderingFunction(), $drawing->getImageResource());
            $binary = ob_get_clean();
            $ext = match ($drawing->getMimeType()) {
                MemoryDrawing::MIMETYPE_PNG => 'png',
                MemoryDrawing::MIMETYPE_GIF => 'gif',
                default => 'jpg',
            };

            return [is_string($binary) ? $binary : null, $ext];
        }

        if ($drawing instanceof Drawing) {
            $path = $drawing->getPath();
            if (! is_string($path) || $path === '' || ! is_readable($path)) {
                return [null, 'jpg'];
            }
            $binary = file_get_contents($path);
            $detected = strtolower(pathinfo($path, PATHINFO_EXTENSION) ?: '');
            $ext = in_array($detected, self::ALLOWED_EXTENSIONS, true)
                ? ($detected === 'jpeg' ? 'jpg' : $detected)
                : 'jpg';

            return [is_string($binary) ? $binary : null, $ext];
        }

        return [null, 'jpg'];
    }

    /**
     * Parse OOXML drawings: worksheet → drawing → anchor → relationship → media.
     *
     * @param  array<int, list<array{col: int, url: string, warnings: list<string>}>>  $imagesByRow
     * @param  array<int, list<string>>  $errorsByRow
     */
    private function extractFromOpenXml(
        string $absoluteXlsxPath,
        ?string $importId,
        array &$imagesByRow,
        array &$errorsByRow
    ): void {
        $zip = new ZipArchive;
        if ($zip->open($absoluteXlsxPath) !== true) {
            return;
        }

        try {
            $workbookXml = $zip->getFromName('xl/workbook.xml');
            if ($workbookXml === false) {
                return;
            }

            $workbookRels = $this->parseRelationships($zip->getFromName('xl/_rels/workbook.xml.rels') ?: '');
            $firstSheetTarget = $this->firstWorksheetTarget($workbookXml, $workbookRels);
            if ($firstSheetTarget === null) {
                return;
            }

            $sheetPath = $this->normalizeZipPath('xl/'.$firstSheetTarget);
            $sheetDir = dirname($sheetPath);
            $sheetRelsPath = $sheetDir.'/_rels/'.basename($sheetPath).'.rels';
            $sheetRels = $this->parseRelationships($zip->getFromName($sheetRelsPath) ?: '');

            $drawingTargets = [];
            foreach ($sheetRels as $rel) {
                if (str_contains($rel['type'], '/drawing')) {
                    $drawingTargets[] = $this->resolveRelativePath($sheetDir, $rel['target']);
                }
            }

            foreach ($drawingTargets as $drawingPath) {
                $drawingXml = $zip->getFromName($drawingPath);
                if ($drawingXml === false) {
                    continue;
                }

                $drawingRelsPath = dirname($drawingPath).'/_rels/'.basename($drawingPath).'.rels';
                $drawingRels = $this->parseRelationships($zip->getFromName($drawingRelsPath) ?: '');
                $relIdToMedia = [];
                foreach ($drawingRels as $id => $rel) {
                    if (str_contains($rel['type'], '/image')) {
                        $relIdToMedia[$id] = $this->resolveRelativePath(dirname($drawingPath), $rel['target']);
                    }
                }

                $anchors = $this->parseDrawingAnchors($drawingXml);
                foreach ($anchors as $anchor) {
                    $rowIndex = $anchor['row'];
                    $colIndex = $anchor['col'];
                    $embedId = $anchor['embed'];

                    if ($rowIndex < 2 || $embedId === '' || ! isset($relIdToMedia[$embedId])) {
                        continue;
                    }

                    if ($this->alreadyHasImageAt($imagesByRow, $rowIndex, $colIndex)) {
                        continue;
                    }

                    $mediaPath = $relIdToMedia[$embedId];
                    if (! str_starts_with($mediaPath, 'xl/media/')) {
                        Log::warning('product_import.unexpected_media_path', [
                            'import_id' => $importId,
                            'row' => $rowIndex,
                        ]);
                        $errorsByRow[$rowIndex][] = 'Invalid or unsupported embedded image';

                        continue;
                    }

                    $binary = $zip->getFromName($mediaPath);
                    if ($binary === false || $binary === '') {
                        $errorsByRow[$rowIndex][] = 'Invalid or unsupported embedded image';

                        continue;
                    }

                    $ext = strtolower(pathinfo($mediaPath, PATHINFO_EXTENSION) ?: 'jpg');
                    $stored = $this->storeValidatedBinary($binary, $ext, $importId, $rowIndex, $colIndex);
                    if ($stored === null) {
                        $errorsByRow[$rowIndex][] = 'Invalid or unsupported embedded image';

                        continue;
                    }

                    $imagesByRow[$rowIndex][] = [
                        'col' => $colIndex,
                        'url' => $stored,
                        'warnings' => [],
                    ];
                }
            }
        } catch (\Throwable $e) {
            Log::warning('product_import.openxml_extract_failed', [
                'import_id' => $importId,
                'message' => $e->getMessage(),
            ]);
        } finally {
            $zip->close();
        }
    }

    /**
     * Excel 365 "Picture in Cell" / rich data images.
     *
     * Chain:
     *   worksheet cell @vm (1-based)
     *   → metadata.xml valueMetadata
     *   → futureMetadata XLRICHVALUE xlrd:rvb/@i
     *   → richData/rdrichvalue.xml LocalImageIdentifier
     *   → richData/richValueRel.xml + .rels
     *   → xl/media/*
     *
     * @param  array<int, list<array{col: int, url: string, warnings: list<string>}>>  $imagesByRow
     * @param  array<int, list<string>>  $errorsByRow
     */
    private function extractFromRichDataCellImages(
        string $absoluteXlsxPath,
        ?string $importId,
        array &$imagesByRow,
        array &$errorsByRow
    ): void {
        $zip = new ZipArchive;
        if ($zip->open($absoluteXlsxPath) !== true) {
            return;
        }

        try {
            $workbookXml = $zip->getFromName('xl/workbook.xml');
            $workbookRelsXml = $zip->getFromName('xl/_rels/workbook.xml.rels');
            $metadataXml = $zip->getFromName('xl/metadata.xml');
            $rvDataXml = $zip->getFromName('xl/richData/rdrichvalue.xml');
            $richRelXml = $zip->getFromName('xl/richData/richValueRel.xml');
            $richRelRelsXml = $zip->getFromName('xl/richData/_rels/richValueRel.xml.rels');

            if ($workbookXml === false || $workbookRelsXml === false || $metadataXml === false
                || $rvDataXml === false || $richRelXml === false || $richRelRelsXml === false) {
                return;
            }

            $workbookRels = $this->parseRelationships($workbookRelsXml);
            $firstSheetTarget = $this->firstWorksheetTarget($workbookXml, $workbookRels);
            if ($firstSheetTarget === null) {
                return;
            }

            $sheetPath = $this->normalizeZipPath('xl/'.$firstSheetTarget);
            $sheetXml = $zip->getFromName($sheetPath);
            if ($sheetXml === false) {
                return;
            }

            $vmCells = $this->parseCellsWithValueMetadata($sheetXml);
            if ($vmCells === []) {
                return;
            }

            $vmToRichIndex = $this->parseValueMetadataToRichIndex($metadataXml);
            $richIndexToLocalImage = $this->parseRichValueLocalImageIds($rvDataXml);
            $localImageToRelId = $this->parseRichValueRelOrder($richRelXml);
            $relIdToMedia = [];
            foreach ($this->parseRelationships($richRelRelsXml) as $id => $rel) {
                if (str_contains($rel['type'], '/image')) {
                    $relIdToMedia[$id] = $this->resolveRelativePath('xl/richData', $rel['target']);
                }
            }

            /** @var array<string, string> $mediaUrlCache */
            $mediaUrlCache = [];

            foreach ($vmCells as $cell) {
                $rowIndex = $cell['row'];
                $colIndex = $cell['col'];
                $vm = $cell['vm'];

                if ($rowIndex < 2) {
                    continue;
                }
                if ($this->alreadyHasImageAt($imagesByRow, $rowIndex, $colIndex)) {
                    continue;
                }

                $richIndex = $vmToRichIndex[$vm] ?? null;
                if ($richIndex === null) {
                    continue;
                }

                $localImageId = $richIndexToLocalImage[$richIndex] ?? null;
                if ($localImageId === null) {
                    continue;
                }

                $relId = $localImageToRelId[$localImageId] ?? null;
                if ($relId === null || ! isset($relIdToMedia[$relId])) {
                    $errorsByRow[$rowIndex][] = 'Invalid or unsupported embedded image';

                    continue;
                }

                $mediaPath = $relIdToMedia[$relId];
                if (! str_starts_with($mediaPath, 'xl/media/')) {
                    $errorsByRow[$rowIndex][] = 'Invalid or unsupported embedded image';

                    continue;
                }

                if (isset($mediaUrlCache[$mediaPath])) {
                    $imagesByRow[$rowIndex][] = [
                        'col' => $colIndex,
                        'url' => $mediaUrlCache[$mediaPath],
                        'warnings' => [],
                    ];

                    continue;
                }

                $binary = $zip->getFromName($mediaPath);
                if ($binary === false || $binary === '') {
                    $errorsByRow[$rowIndex][] = 'Invalid or unsupported embedded image';

                    continue;
                }

                $ext = strtolower(pathinfo($mediaPath, PATHINFO_EXTENSION) ?: 'png');
                $stored = $this->storeValidatedBinary($binary, $ext, $importId, $rowIndex, $colIndex);
                if ($stored === null) {
                    $errorsByRow[$rowIndex][] = 'Invalid or unsupported embedded image';

                    continue;
                }

                $mediaUrlCache[$mediaPath] = $stored;
                $imagesByRow[$rowIndex][] = [
                    'col' => $colIndex,
                    'url' => $stored,
                    'warnings' => [],
                ];
            }
        } catch (\Throwable $e) {
            Log::warning('product_import.richdata_extract_failed', [
                'import_id' => $importId,
                'message' => $e->getMessage(),
            ]);
        } finally {
            $zip->close();
        }
    }

    /**
     * @return list<array{row: int, col: int, vm: int}>
     */
    private function parseCellsWithValueMetadata(string $sheetXml): array
    {
        $cells = [];
        if (! preg_match_all('/<c\b([^>]*)>/', $sheetXml, $matches, PREG_SET_ORDER)) {
            return [];
        }

        foreach ($matches as $match) {
            $attrs = $match[1];
            if (! preg_match('/\bvm="(\d+)"/', $attrs, $vmMatch)) {
                continue;
            }
            if (! preg_match('/\br="([A-Z]+)(\d+)"/', $attrs, $refMatch)) {
                continue;
            }

            try {
                $colIndex = Coordinate::columnIndexFromString($refMatch[1]);
            } catch (\Throwable) {
                continue;
            }

            $cells[] = [
                'col' => $colIndex,
                'row' => (int) $refMatch[2],
                'vm' => (int) $vmMatch[1],
            ];
        }

        return $cells;
    }

    /**
     * Map 1-based valueMetadata index (cell @vm) → rich value index (xlrd:rvb/@i).
     *
     * @return array<int, int>
     */
    private function parseValueMetadataToRichIndex(string $metadataXml): array
    {
        $map = [];
        $previous = libxml_use_internal_errors(true);
        try {
            $dom = new \DOMDocument;
            if (! $dom->loadXML($metadataXml, LIBXML_NONET | LIBXML_COMPACT)) {
                return [];
            }

            $xpath = new \DOMXPath($dom);
            $xpath->registerNamespace('m', 'http://schemas.openxmlformats.org/spreadsheetml/2006/main');
            $xpath->registerNamespace('xlrd', 'http://schemas.microsoft.com/office/spreadsheetml/2017/richdata');

            $futureBlocks = [];
            foreach ($xpath->query('//m:futureMetadata[@name="XLRICHVALUE"]/m:bk') ?: [] as $bk) {
                $rvb = $xpath->query('.//xlrd:rvb', $bk)?->item(0);
                if ($rvb instanceof \DOMElement && $rvb->hasAttribute('i')) {
                    $futureBlocks[] = (int) $rvb->getAttribute('i');
                } else {
                    $futureBlocks[] = null;
                }
            }

            $vmIndex = 1; // cell @vm is 1-based
            foreach ($xpath->query('//m:valueMetadata/m:bk') ?: [] as $bk) {
                $rc = $xpath->query('./m:rc', $bk)?->item(0);
                if (! $rc instanceof \DOMElement) {
                    $vmIndex++;

                    continue;
                }
                $futureIdx = (int) $rc->getAttribute('v');
                if (isset($futureBlocks[$futureIdx]) && $futureBlocks[$futureIdx] !== null) {
                    $map[$vmIndex] = $futureBlocks[$futureIdx];
                }
                $vmIndex++;
            }
        } finally {
            libxml_clear_errors();
            libxml_use_internal_errors($previous);
        }

        return $map;
    }

    /**
     * Map rich value index → LocalImageIdentifier (first <v> in each <rv>).
     *
     * @return array<int, int>
     */
    private function parseRichValueLocalImageIds(string $rvDataXml): array
    {
        $map = [];
        $previous = libxml_use_internal_errors(true);
        try {
            $dom = new \DOMDocument;
            if (! $dom->loadXML($rvDataXml, LIBXML_NONET | LIBXML_COMPACT)) {
                return [];
            }

            $xpath = new \DOMXPath($dom);
            $xpath->registerNamespace('r', 'http://schemas.microsoft.com/office/spreadsheetml/2017/richdata');

            $index = 0;
            foreach ($xpath->query('//r:rv') ?: [] as $rv) {
                $firstV = $xpath->query('./r:v', $rv)?->item(0);
                if ($firstV instanceof \DOMElement) {
                    $map[$index] = (int) trim($firstV->textContent);
                }
                $index++;
            }
        } finally {
            libxml_clear_errors();
            libxml_use_internal_errors($previous);
        }

        return $map;
    }

    /**
     * Map LocalImageIdentifier (0-based order in richValueRel) → relationship id.
     *
     * @return array<int, string>
     */
    private function parseRichValueRelOrder(string $richRelXml): array
    {
        $map = [];
        $previous = libxml_use_internal_errors(true);
        try {
            $dom = new \DOMDocument;
            if (! $dom->loadXML($richRelXml, LIBXML_NONET | LIBXML_COMPACT)) {
                return [];
            }

            $index = 0;
            foreach ($dom->getElementsByTagName('rel') as $rel) {
                if (! $rel instanceof \DOMElement) {
                    continue;
                }
                $rId = $rel->getAttributeNS(
                    'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
                    'id'
                );
                if ($rId === '') {
                    $rId = $rel->getAttribute('r:id');
                }
                if ($rId !== '') {
                    $map[$index] = $rId;
                }
                $index++;
            }
        } finally {
            libxml_clear_errors();
            libxml_use_internal_errors($previous);
        }

        return $map;
    }

    /**
     * @return list<array{row: int, col: int, embed: string}>
     */
    private function parseDrawingAnchors(string $drawingXml): array
    {
        $anchors = [];
        $previous = libxml_use_internal_errors(true);
        try {
            $dom = new \DOMDocument;
            if (! $dom->loadXML($drawingXml, LIBXML_NONET | LIBXML_COMPACT)) {
                return [];
            }

            $xpath = new \DOMXPath($dom);
            $xpath->registerNamespace('xdr', 'http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing');
            $xpath->registerNamespace('a', 'http://schemas.openxmlformats.org/drawingml/2006/main');
            $xpath->registerNamespace('r', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships');

            foreach (['xdr:twoCellAnchor', 'xdr:oneCellAnchor'] as $anchorTag) {
                foreach ($xpath->query('//'.$anchorTag) ?: [] as $node) {
                    if (! $node instanceof \DOMElement) {
                        continue;
                    }
                    $from = $xpath->query('./xdr:from', $node)?->item(0);
                    if (! $from instanceof \DOMElement) {
                        continue;
                    }
                    $colNode = $xpath->query('./xdr:col', $from)?->item(0);
                    $rowNode = $xpath->query('./xdr:row', $from)?->item(0);
                    $blip = $xpath->query('.//a:blip', $node)?->item(0);
                    if (! $colNode || ! $rowNode || ! $blip instanceof \DOMElement) {
                        continue;
                    }

                    // OOXML row/col are 0-based → Excel 1-based.
                    $col = ((int) trim($colNode->textContent)) + 1;
                    $row = ((int) trim($rowNode->textContent)) + 1;
                    $embed = $blip->getAttributeNS(
                        'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
                        'embed'
                    );
                    if ($embed === '') {
                        $embed = $blip->getAttribute('r:embed');
                    }

                    $anchors[] = ['row' => $row, 'col' => $col, 'embed' => $embed];
                }
            }
        } finally {
            libxml_clear_errors();
            libxml_use_internal_errors($previous);
        }

        return $anchors;
    }

    /**
     * @return array<string, array{type: string, target: string}>
     */
    private function parseRelationships(string $relsXml): array
    {
        if ($relsXml === '') {
            return [];
        }

        $out = [];
        $previous = libxml_use_internal_errors(true);
        try {
            $dom = new \DOMDocument;
            if (! $dom->loadXML($relsXml, LIBXML_NONET | LIBXML_COMPACT)) {
                return [];
            }
            foreach ($dom->getElementsByTagName('Relationship') as $rel) {
                if (! $rel instanceof \DOMElement) {
                    continue;
                }
                $id = $rel->getAttribute('Id');
                $target = str_replace('\\', '/', $rel->getAttribute('Target'));
                if ($id === '' || $target === '' || str_contains($target, '..')) {
                    // Allow ../media from drawings/_rels — resolve carefully later.
                    if ($id === '' || $target === '') {
                        continue;
                    }
                }
                $out[$id] = [
                    'type' => $rel->getAttribute('Type'),
                    'target' => $target,
                ];
            }
        } finally {
            libxml_clear_errors();
            libxml_use_internal_errors($previous);
        }

        return $out;
    }

    /**
     * @param  array<string, array{type: string, target: string}>  $workbookRels
     */
    private function firstWorksheetTarget(string $workbookXml, array $workbookRels): ?string
    {
        $previous = libxml_use_internal_errors(true);
        try {
            $dom = new \DOMDocument;
            if (! $dom->loadXML($workbookXml, LIBXML_NONET | LIBXML_COMPACT)) {
                return null;
            }
            $sheets = $dom->getElementsByTagName('sheet');
            $first = $sheets->item(0);
            if (! $first instanceof \DOMElement) {
                return null;
            }
            $rId = $first->getAttributeNS(
                'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
                'id'
            );
            if ($rId === '') {
                $rId = $first->getAttribute('r:id');
            }
            $target = $workbookRels[$rId]['target'] ?? null;

            return is_string($target) ? $target : null;
        } finally {
            libxml_clear_errors();
            libxml_use_internal_errors($previous);
        }
    }

    private function resolveRelativePath(string $baseDir, string $target): string
    {
        $target = str_replace('\\', '/', $target);
        if (str_starts_with($target, '/')) {
            $target = ltrim($target, '/');
        }
        if (str_starts_with($target, 'xl/')) {
            return $this->normalizeZipPath($target);
        }

        $parts = explode('/', trim($baseDir, '/'));
        foreach (explode('/', $target) as $segment) {
            if ($segment === '' || $segment === '.') {
                continue;
            }
            if ($segment === '..') {
                array_pop($parts);

                continue;
            }
            // Reject weird segments
            if (preg_match('/[^A-Za-z0-9._\-]/', $segment)) {
                continue;
            }
            $parts[] = $segment;
        }

        return $this->normalizeZipPath(implode('/', $parts));
    }

    private function normalizeZipPath(string $path): string
    {
        $path = str_replace('\\', '/', $path);
        $path = preg_replace('#/+#', '/', $path) ?? $path;

        return ltrim($path, '/');
    }

    /**
     * @param  array<int, list<array{col: int, url: string, warnings: list<string>}>>  $imagesByRow
     */
    private function alreadyHasImageAt(array $imagesByRow, int $row, int $col): bool
    {
        foreach ($imagesByRow[$row] ?? [] as $item) {
            if ((int) $item['col'] === $col && ($item['url'] ?? '') !== '') {
                return true;
            }
        }

        return false;
    }

    public function storeValidatedBinary(
        string $binary,
        string $ext,
        ?string $importId,
        int $rowIndex,
        int $colIndex
    ): ?string {
        if (strlen($binary) < 32 || strlen($binary) > self::MAX_IMAGE_BYTES) {
            return null;
        }

        $mime = (new \finfo(FILEINFO_MIME_TYPE))->buffer($binary) ?: '';
        if (! isset(self::MIME_TO_EXT[$mime])) {
            return null;
        }
        $ext = self::MIME_TO_EXT[$mime];

        if (@getimagesizefromstring($binary) === false) {
            return null;
        }

        $size = @getimagesizefromstring($binary);
        if (is_array($size)) {
            $width = (int) ($size[0] ?? 0);
            $height = (int) ($size[1] ?? 0);
            if ($width > self::MAX_DIMENSION || $height > self::MAX_DIMENSION) {
                return null;
            }
        }

        $folder = $importId
            ? 'products/import/'.preg_replace('/[^a-zA-Z0-9_\-]/', '', $importId)
            : 'products/import/adhoc';
        $filename = 'row-'.$rowIndex.'-col-'.$colIndex.'-'.Str::lower((string) Str::ulid()).'.'.$ext;
        $path = $folder.'/'.$filename;

        if (! Storage::disk('public')->exists($path)) {
            Storage::disk('public')->put($path, $binary);
        }

        // Mirror into a real public/uploads directory so images work on hosts
        // where `php artisan storage:link` / symlinks are unavailable (e.g. Hostinger).
        if (! app()->runningUnitTests()) {
            $mirrorPath = public_path('uploads/'.$path);
            $mirrorDir = dirname($mirrorPath);
            if (! is_dir($mirrorDir)) {
                mkdir($mirrorDir, 0755, true);
            }
            if (! is_file($mirrorPath)) {
                file_put_contents($mirrorPath, $binary);
            }
        }

        return '/uploads/'.$path;
    }
}
