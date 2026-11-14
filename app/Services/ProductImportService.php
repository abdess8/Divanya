<?php

namespace App\Services;

use App\Models\CompanySetting;
use App\Models\Product;
use App\Models\ProductImport;
use App\Models\TaxRate;
use App\Models\User;
use App\Support\ProductImportSchema;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Csv as CsvWriter;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ProductImportService
{
    public const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80';

    public function __construct(
        private readonly EmbeddedExcelImageExtractor $imageExtractor,
    ) {}

    /**
     * @return array{fields: list<array<string, mixed>>, required: list<string>, maxRows: int, maxFileBytes: int, allowedExtensions: list<string>}
     */
    public function schema(): array
    {
        return [
            'fields' => ProductImportSchema::fields(),
            'required' => ProductImportSchema::requiredKeys(),
            'maxRows' => ProductImportSchema::MAX_ROWS,
            'maxFileBytes' => ProductImportSchema::MAX_FILE_BYTES,
            'allowedExtensions' => ProductImportSchema::ALLOWED_EXTENSIONS,
        ];
    }

    public function downloadTemplate(string $format = 'xlsx'): StreamedResponse
    {
        $spreadsheet = new Spreadsheet;
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Produits DIVANYA');

        $fields = ProductImportSchema::fields();
        foreach ($fields as $index => $field) {
            $sheet->setCellValue([$index + 1, 1], $field['key']);
        }

        foreach (ProductImportSchema::sampleRows() as $rowIndex => $row) {
            foreach ($fields as $colIndex => $field) {
                $value = $row[$field['key']] ?? '';
                if (is_bool($value)) {
                    $value = $value ? '1' : '0';
                }
                $sheet->setCellValue([$colIndex + 1, $rowIndex + 2], $value);
            }
        }

        $filename = 'modele_import_produits_divanya.'.$format;

        return response()->streamDownload(function () use ($spreadsheet, $format): void {
            if ($format === 'csv') {
                (new CsvWriter($spreadsheet))->save('php://output');
            } else {
                (new Xlsx($spreadsheet))->save('php://output');
            }
        }, $filename, [
            'Content-Type' => $format === 'csv'
                ? 'text/csv; charset=UTF-8'
                : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    /**
     * @return array{
     *   importId: string,
     *   filename: string,
     *   headers: list<string>,
     *   totalRows: int,
     *   sampleRows: list<array<string, mixed>>,
     *   suggestedMapping: array<string, string|null>,
     *   mappingConfidence: array<string, string>
     * }
     */
    public function parseUpload(UploadedFile $file, User $user): array
    {
        $this->assertValidUpload($file);

        $extension = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: '');
        $importId = 'imp-'.Str::lower((string) Str::ulid());
        $storedName = $importId.'.'.$extension;
        $path = $file->storeAs('product-imports', $storedName, 'local');

        try {
            $parsed = $this->readSpreadsheet(Storage::disk('local')->path($path), $importId);
        } catch (\Throwable $e) {
            Storage::disk('local')->delete($path);
            throw new RuntimeException('Le fichier est illisible ou corrompu.');
        }

        if ($parsed['headers'] === []) {
            Storage::disk('local')->delete($path);
            throw new RuntimeException('Le fichier ne contient pas d\'en-têtes de colonnes.');
        }

        if ($parsed['totalRows'] === 0) {
            Storage::disk('local')->delete($path);
            throw new RuntimeException('Le fichier ne contient aucune ligne de données.');
        }

        if ($parsed['totalRows'] > ProductImportSchema::MAX_ROWS) {
            Storage::disk('local')->delete($path);
            throw new RuntimeException('Le fichier dépasse la limite de '.ProductImportSchema::MAX_ROWS.' lignes.');
        }

        $auto = ProductImportSchema::autoMap($parsed['headers']);

        ProductImport::query()->create([
            'id' => $importId,
            'user_id' => $user->id,
            'filename' => $this->safeFilename($file->getClientOriginalName()),
            'stored_path' => $path,
            'status' => ProductImport::STATUS_PENDING,
            'total_rows' => $parsed['totalRows'],
            'headers' => $parsed['headers'],
            'mapping' => $auto['mapping'],
            'duplicate_strategy' => ProductImport::STRATEGY_IGNORE,
        ]);

        return [
            'importId' => $importId,
            'filename' => $this->safeFilename($file->getClientOriginalName()),
            'headers' => $parsed['headers'],
            'totalRows' => $parsed['totalRows'],
            'sampleRows' => array_slice($parsed['rows'], 0, 10),
            'suggestedMapping' => $auto['mapping'],
            'mappingConfidence' => $auto['confidence'],
        ];
    }

    /**
     * @param  array<string, string|null>  $mapping
     * @return array<string, mixed>
     */
    public function preview(ProductImport $import, array $mapping, string $strategy, User $user): array
    {
        $this->assertOwned($import, $user);
        $this->assertMapping($mapping, $import->headers ?? []);
        $this->assertStrategy($strategy, $user);

        $parsed = $this->readSpreadsheet(Storage::disk('local')->path($import->stored_path), $import->id);
        $result = $this->analyzeRows(
            $parsed['rows'],
            $mapping,
            $strategy,
            $parsed['headerColumns'] ?? [],
            $parsed['imagesByRow'] ?? [],
            $parsed['imageErrorsByRow'] ?? []
        );

        $import->update([
            'mapping' => $mapping,
            'duplicate_strategy' => $strategy,
            'warning_count' => $result['warningCount'],
            'error_count' => $result['errorCount'],
        ]);

        return [
            'importId' => $import->id,
            'filename' => $import->filename,
            'totalRows' => $result['totalRows'],
            'validCount' => $result['validCount'],
            'warningCount' => $result['warningCount'],
            'errorCount' => $result['errorCount'],
            'createCount' => $result['createCount'],
            'updateCount' => $result['updateCount'],
            'skipCount' => $result['skipCount'],
            'duplicateStrategy' => $strategy,
            'canImport' => $result['canImport'],
            'blockingErrors' => $result['blockingErrors'],
            'warnings' => $result['warnings'],
            'preview' => $result['preview'],
            'errors' => array_slice($result['errors'], 0, 100),
        ];
    }

    /**
     * @param  array<string, string|null>  $mapping
     * @return array<string, mixed>
     */
    public function confirm(ProductImport $import, array $mapping, string $strategy, User $user): array
    {
        $this->assertOwned($import, $user);
        $this->assertMapping($mapping, $import->headers ?? []);
        $this->assertStrategy($strategy, $user);

        if (in_array($import->status, [ProductImport::STATUS_COMPLETED, ProductImport::STATUS_COMPLETED_WITH_ERRORS], true)) {
            throw new RuntimeException('Cet import a déjà été confirmé.');
        }

        $parsed = $this->readSpreadsheet(Storage::disk('local')->path($import->stored_path), $import->id);
        $analysis = $this->analyzeRows(
            $parsed['rows'],
            $mapping,
            $strategy,
            $parsed['headerColumns'] ?? [],
            $parsed['imagesByRow'] ?? [],
            $parsed['imageErrorsByRow'] ?? []
        );

        if (! $analysis['canImport']) {
            throw new RuntimeException($analysis['blockingErrors'][0] ?? 'Import impossible : corrigez les erreurs avant de confirmer.');
        }

        $import->update([
            'status' => ProductImport::STATUS_PROCESSING,
            'mapping' => $mapping,
            'duplicate_strategy' => $strategy,
            'started_at' => now(),
        ]);

        $created = 0;
        $updated = 0;
        $skipped = 0;
        $errors = [];

        try {
            DB::transaction(function () use ($analysis, &$created, &$updated, &$skipped, &$errors): void {
                foreach ($analysis['actionable'] as $item) {
                    $action = $item['action'];
                    $values = $item['values'];
                    $rowNumber = $item['row'];

                    if ($action === 'skip') {
                        $skipped++;

                        continue;
                    }

                    if ($action === 'update') {
                        /** @var Product $product */
                        $product = $item['product'];
                        $product->update($values);
                        $updated++;

                        continue;
                    }

                    if ($action === 'create') {
                        Product::query()->create(['id' => 'prod-'.Str::lower((string) Str::ulid())] + $values);
                        $created++;

                        continue;
                    }

                    $errors[] = [
                        'row' => $rowNumber,
                        'reference' => $values['reference'] ?? 'N/A',
                        'field' => null,
                        'error' => 'Action non supportée',
                        'value' => null,
                    ];
                }

                $errors = array_merge($errors, $analysis['errors']);
            });

            $status = count($errors) > 0
                ? ProductImport::STATUS_COMPLETED_WITH_ERRORS
                : ProductImport::STATUS_COMPLETED;

            $import->update([
                'status' => $status,
                'created_count' => $created,
                'updated_count' => $updated,
                'skipped_count' => $skipped + $analysis['invalidSkipped'],
                'error_count' => count($errors),
                'warning_count' => $analysis['warningCount'],
                'error_report' => $errors,
                'completed_at' => now(),
            ]);
        } catch (\Throwable $e) {
            $import->update([
                'status' => ProductImport::STATUS_FAILED,
                'error_report' => [['row' => null, 'reference' => null, 'field' => null, 'error' => $e->getMessage(), 'value' => null]],
                'completed_at' => now(),
            ]);
            throw $e;
        }

        return [
            'importId' => $import->id,
            'status' => $import->fresh()->status,
            'filename' => $import->filename,
            'totalRows' => $import->total_rows,
            'createdCount' => $created,
            'updatedCount' => $updated,
            'skippedCount' => $skipped + $analysis['invalidSkipped'],
            'errorCount' => count($errors),
            'warningCount' => $analysis['warningCount'],
            'errors' => $errors,
            'hasErrorReport' => count($errors) > 0,
        ];
    }

    /**
     * Legacy JSON items import (keeps CrmApiTest / old clients working).
     *
     * @param  list<array<string, mixed>>  $items
     * @return array{totalRows: int, importedCount: int, updatedCount: int, skippedCount: int, errorsCount: int, errors: list<array<string, mixed>>}
     */
    public function importItems(array $items, string $strategy, User $user): array
    {
        $this->assertStrategy($strategy, $user);

        if (count($items) > ProductImportSchema::MAX_ROWS) {
            throw new RuntimeException('Trop de lignes (max '.ProductImportSchema::MAX_ROWS.').');
        }

        $mapping = [];
        foreach (ProductImportSchema::fields() as $field) {
            $mapping[$field['key']] = $field['key'];
        }
        // Legacy payload uses price_ht / image_url
        $mapping['selling_price_ht'] = 'price_ht';
        $mapping['selling_price_ttc'] = 'price_ttc';
        $mapping['image'] = 'image_url';

        $normalizedRows = [];
        foreach ($items as $item) {
            $row = [];
            foreach ($item as $key => $value) {
                $row[(string) $key] = $value;
            }
            // Also expose canonical keys so mapping works either way
            if (isset($item['price_ht']) && ! isset($item['selling_price_ht'])) {
                $row['selling_price_ht'] = $item['price_ht'];
            }
            if (isset($item['image_url']) && ! isset($item['image'])) {
                $row['image'] = $item['image_url'];
            }
            if (isset($item['price_ttc']) && ! isset($item['selling_price_ttc'])) {
                $row['selling_price_ttc'] = $item['price_ttc'];
            }
            $normalizedRows[] = $row;
        }

        // Prefer direct canonical keys when present
        foreach (ProductImportSchema::fields() as $field) {
            $mapping[$field['key']] = $field['key'];
        }

        $analysis = $this->analyzeRows($normalizedRows, $mapping, $strategy, [], []);

        if ($strategy === ProductImport::STRATEGY_ABORT && $analysis['updateCount'] > 0) {
            return [
                'totalRows' => count($items),
                'importedCount' => 0,
                'updatedCount' => 0,
                'skippedCount' => 0,
                'errorsCount' => 1,
                'errors' => [[
                    'row' => null,
                    'reference' => 'N/A',
                    'error' => 'Import arrêté : des références existantes ont été détectées.',
                ]],
            ];
        }

        $created = 0;
        $updated = 0;
        $skipped = 0;
        $errors = $analysis['errors'];

        DB::transaction(function () use ($analysis, &$created, &$updated, &$skipped): void {
            foreach ($analysis['actionable'] as $item) {
                if ($item['action'] === 'skip') {
                    $skipped++;

                    continue;
                }
                if ($item['action'] === 'update') {
                    $item['product']->update($item['values']);
                    $updated++;

                    continue;
                }
                if ($item['action'] === 'create') {
                    Product::query()->create(['id' => 'prod-'.Str::lower((string) Str::ulid())] + $item['values']);
                    $created++;
                }
            }
        });

        return [
            'totalRows' => count($items),
            'importedCount' => $created,
            'updatedCount' => $updated,
            'skippedCount' => $skipped + $analysis['invalidSkipped'],
            'errorsCount' => count($errors),
            'errors' => $errors,
        ];
    }

    public function errorReportCsv(ProductImport $import, User $user): StreamedResponse
    {
        $this->assertOwned($import, $user);
        $errors = $import->error_report ?? [];

        return response()->streamDownload(function () use ($errors): void {
            $out = fopen('php://output', 'w');
            if ($out === false) {
                return;
            }
            fputcsv($out, ['row', 'reference', 'field', 'error', 'value']);
            foreach ($errors as $error) {
                fputcsv($out, [
                    $error['row'] ?? '',
                    $error['reference'] ?? '',
                    $error['field'] ?? '',
                    $error['error'] ?? '',
                    $error['value'] ?? '',
                ]);
            }
            fclose($out);
        }, 'rapport_erreurs_import_'.$import->id.'.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * @param  list<array<string, mixed>>  $rows
     * @param  array<string, string|null>  $mapping
     * @param  array<string, int>  $headerColumns
     * @param  array<int, list<array{col: int, url: string, warnings?: list<string>}>>  $imagesByRow
     * @param  array<int, list<string>>  $imageErrorsByRow
     * @return array<string, mixed>
     */
    private function analyzeRows(
        array $rows,
        array $mapping,
        string $strategy,
        array $headerColumns = [],
        array $imagesByRow = [],
        array $imageErrorsByRow = []
    ): array {
        $defaultVat = (float) CompanySetting::singleton()->default_vat;
        $existing = Product::query()->get(['id', 'reference', 'category', 'subcategory', 'description', 'short_description', 'image', 'additional_images', 'unit', 'purchase_price', 'selling_price_ht', 'vat', 'selling_price_ttc', 'material', 'color', 'dimensions', 'brand', 'stock_status', 'active'])
            ->keyBy(fn (Product $product) => mb_strtolower($product->reference));

        $seenInFile = [];
        $errors = [];
        $warnings = [];
        $actionable = [];
        $preview = [];
        $createCount = 0;
        $updateCount = 0;
        $skipCount = 0;
        $invalidSkipped = 0;
        $warningCount = 0;
        $validCount = 0;

        $imageColumn = $mapping['image'] ?? null;
        $imageColIndex = ($imageColumn && isset($headerColumns[$imageColumn]))
            ? (int) $headerColumns[$imageColumn]
            : null;

        foreach ($rows as $index => $rawRow) {
            $rowNumber = isset($rawRow['__excel_row'])
                ? (int) $rawRow['__excel_row']
                : ($index + 2); // header is row 1 when row metadata is absent
            $mapped = $this->mapRow($rawRow, $mapping);

            $resolvedImages = $this->resolveRowImages(
                $mapped['image'] ?? null,
                $rowNumber,
                $imageColIndex,
                $imagesByRow
            );
            $mapped['image'] = $resolvedImages['primary'];
            $mapped['additional_images'] = $resolvedImages['additional'];
            $hadEmbedded = $resolvedImages['hadEmbedded'];
            $hadUrl = $resolvedImages['hadUrl'];

            $rowErrors = [];
            $rowWarnings = [];

            foreach ($imageErrorsByRow[$rowNumber] ?? [] as $imageError) {
                $rowWarnings[] = $imageError;
                $warningCount++;
            }

            if (! $hadEmbedded && ! $hadUrl && ($imageColumn !== null && $imageColumn !== '' && $imageColumn !== '__ignore__')) {
                $rowWarnings[] = 'Warning: No embedded image found';
                $warningCount++;
            } elseif (! $hadEmbedded && ! $hadUrl) {
                $rowWarnings[] = 'Warning: No embedded image found';
                $warningCount++;
            }

            $reference = trim((string) ($mapped['reference'] ?? ''));
            $title = trim((string) ($mapped['title'] ?? ''));
            // Client format: DESCRIPTION mapped only to description — promote to title.
            if ($title === '') {
                $title = trim((string) ($mapped['description'] ?? ''));
                if ($title !== '') {
                    $mapped['title'] = $title;
                }
            }
            $priceRaw = $mapped['selling_price_ht'] ?? null;
            $price = $this->toFloat($priceRaw);

            if ($reference === '') {
                $rowErrors[] = ['field' => 'reference', 'error' => 'REFERENCE is required', 'value' => $mapped['reference'] ?? null];
            } elseif (mb_strlen($reference) > 100) {
                $rowErrors[] = ['field' => 'reference', 'error' => 'La référence dépasse 100 caractères.', 'value' => $reference];
            }

            if ($title === '') {
                $rowErrors[] = ['field' => 'title', 'error' => 'Le nom du produit est obligatoire.', 'value' => $mapped['title'] ?? null];
            } elseif (mb_strlen($title) > 255) {
                $rowErrors[] = ['field' => 'title', 'error' => 'Le nom dépasse 255 caractères.', 'value' => $title];
            }

            // Prix HT is optional: only reject when a non-empty value is invalid
            if ($priceRaw !== null && $priceRaw !== '' && ($price === null || $price < 0)) {
                $rowErrors[] = ['field' => 'selling_price_ht', 'error' => 'PRIX must be numeric', 'value' => $priceRaw];
            }

            $vat = $this->normalizeVat($mapped['vat'] ?? null, $defaultVat, $rowErrors, $rowWarnings);
            $priceTtc = $this->toFloat($mapped['selling_price_ttc'] ?? null);
            $purchase = $this->toFloat($mapped['purchase_price'] ?? null);
            if (($mapped['purchase_price'] ?? null) !== null && $mapped['purchase_price'] !== '' && $purchase === null) {
                $rowErrors[] = ['field' => 'purchase_price', 'error' => 'Prix d\'achat invalide.', 'value' => $mapped['purchase_price']];
            }
            if (($mapped['selling_price_ttc'] ?? null) !== null && $mapped['selling_price_ttc'] !== '' && $priceTtc === null) {
                $rowErrors[] = ['field' => 'selling_price_ttc', 'error' => 'Prix TTC invalide.', 'value' => $mapped['selling_price_ttc']];
            }

            // Derive HT from TTC when HT is absent
            if ($price === null && $priceTtc !== null && $vat >= 0) {
                $price = round($priceTtc / (1 + $vat), 2);
            }

            $refKey = mb_strtolower($reference);
            if ($reference !== '' && isset($seenInFile[$refKey])) {
                $rowErrors[] = ['field' => 'reference', 'error' => 'Référence dupliquée dans le fichier (ligne '.$seenInFile[$refKey].').', 'value' => $reference];
            } elseif ($reference !== '') {
                $seenInFile[$refKey] = $rowNumber;
            }

            /** @var Product|null $existingProduct */
            $existingProduct = $reference !== '' ? ($existing[$refKey] ?? null) : null;
            $action = 'create';

            if ($existingProduct) {
                if ($strategy === ProductImport::STRATEGY_ABORT) {
                    $rowErrors[] = ['field' => 'reference', 'error' => 'La référence existe déjà. Stratégie « Arrêter » active.', 'value' => $reference];
                } elseif ($strategy === ProductImport::STRATEGY_IGNORE) {
                    $action = 'skip';
                    $rowWarnings[] = 'Référence déjà existante — produit ignoré.';
                    $warningCount++;
                } else {
                    $action = 'update';
                    $rowWarnings[] = 'Référence déjà existante — produit sera mis à jour.';
                    $warningCount++;
                }
            }

            if ($rowErrors !== []) {
                foreach ($rowErrors as $error) {
                    $errors[] = [
                        'row' => $rowNumber,
                        'reference' => $reference ?: 'N/A',
                        'field' => $error['field'],
                        'error' => $error['error'],
                        'value' => is_scalar($error['value'] ?? null) ? (string) $error['value'] : null,
                    ];
                }
                $invalidSkipped++;

                continue;
            }

            $values = $this->buildProductValues($mapped, $existingProduct, $price, $vat, $priceTtc, $purchase);
            $validCount++;

            if ($action === 'create') {
                $createCount++;
            } elseif ($action === 'update') {
                $updateCount++;
            } else {
                $skipCount++;
            }

            $actionable[] = [
                'row' => $rowNumber,
                'action' => $action,
                'product' => $existingProduct,
                'values' => $values,
            ];

            $status = $action === 'create' ? 'Ready' : ($action === 'update' ? 'Update' : 'Skip');
            if ($rowWarnings !== []) {
                $status = $action === 'skip' ? 'Skip' : 'Warning';
            }

            if (count($preview) < 10) {
                $preview[] = [
                    'row' => $rowNumber,
                    'action' => $action,
                    'status' => $status,
                    'reference' => $values['reference'],
                    'title' => $values['title'],
                    'description' => $values['description'],
                    'category' => $values['category'],
                    'sellingPriceHT' => $values['selling_price_ht'],
                    'vat' => $values['vat'],
                    'sellingPriceTTC' => $values['selling_price_ttc'],
                    'image' => $values['image'],
                    'hasImage' => is_string($values['image'] ?? null)
                        && $values['image'] !== ''
                        && $values['image'] !== self::DEFAULT_IMAGE,
                    'stockStatus' => $values['stock_status'],
                    'warnings' => $rowWarnings,
                    'errors' => [],
                ];
            }

            foreach ($rowWarnings as $warning) {
                if (count($warnings) < 50) {
                    $warnings[] = "Ligne {$rowNumber} ({$reference}) : {$warning}";
                }
            }
        }

        $blockingErrors = [];
        if ($strategy === ProductImport::STRATEGY_ABORT) {
            foreach ($errors as $error) {
                if (str_contains((string) $error['error'], 'Arrêter')) {
                    $blockingErrors[] = 'Import arrêté : des références existantes ont été détectées.';
                    break;
                }
            }
        }

        if ($createCount + $updateCount + $skipCount === 0) {
            $blockingErrors[] = 'Aucune ligne valide à importer.';
        }

        $canImport = $blockingErrors === [];

        return [
            'totalRows' => count($rows),
            'validCount' => $validCount,
            'warningCount' => $warningCount,
            'errorCount' => count($errors),
            'createCount' => $createCount,
            'updateCount' => $updateCount,
            'skipCount' => $skipCount,
            'invalidSkipped' => $invalidSkipped,
            'canImport' => $canImport,
            'blockingErrors' => array_values(array_unique($blockingErrors)),
            'warnings' => $warnings,
            'preview' => $preview,
            'errors' => $errors,
            'actionable' => $actionable,
        ];
    }

    /**
     * @param  array<string, mixed>  $rawRow
     * @param  array<string, string|null>  $mapping
     * @return array<string, mixed>
     */
    private function mapRow(array $rawRow, array $mapping): array
    {
        $mapped = [];
        foreach ($mapping as $fieldKey => $column) {
            if ($column === null || $column === '' || $column === '__ignore__') {
                continue;
            }
            $mapped[$fieldKey] = $rawRow[$column] ?? null;
        }

        return $mapped;
    }

    /**
     * @param  list<array{field: string, error: string, value: mixed}>  $rowErrors
     * @param  list<string>  $rowWarnings
     */
    private function normalizeVat(mixed $raw, float $defaultVat, array &$rowErrors, array &$rowWarnings): float
    {
        if ($raw === null || $raw === '') {
            return $defaultVat;
        }

        if (is_string($raw)) {
            $raw = str_replace(['%', ','], ['', '.'], trim($raw));
        }

        $value = $this->toFloat($raw);
        if ($value === null) {
            $rowErrors[] = ['field' => 'vat', 'error' => 'Taux de TVA invalide.', 'value' => $raw];

            return $defaultVat;
        }

        // Accept 20 as 0.20
        if ($value > 1) {
            if ($value > 100) {
                $rowErrors[] = ['field' => 'vat', 'error' => 'Le taux de TVA doit être entre 0 et 1 (ou 0–100%).', 'value' => $raw];

                return $defaultVat;
            }
            $value = $value / 100;
            $rowWarnings[] = 'TVA interprétée comme pourcentage (divisée par 100).';
        }

        if ($value < 0 || $value > 1) {
            $rowErrors[] = ['field' => 'vat', 'error' => 'Le taux de TVA doit être entre 0 et 1 (ou 0–100%).', 'value' => $raw];

            return $defaultVat;
        }

        $allowed = TaxRate::query()
            ->where('status', 'active')
            ->pluck('rate')
            ->map(fn ($rate) => round((float) $rate, 4))
            ->all();

        if ($allowed !== [] && ! in_array(round($value, 4), $allowed, true)) {
            $rowErrors[] = [
                'field' => 'vat',
                'error' => 'Taux de TVA non configuré dans Divanya.',
                'value' => $raw,
            ];

            return $defaultVat;
        }

        return $value;
    }

    /**
     * @param  array<string, mixed>  $mapped
     * @return array<string, mixed>
     */
    private function buildProductValues(array $mapped, ?Product $existing, ?float $price, float $vat, ?float $priceTtc, ?float $purchase): array
    {
        $image = $this->normalizeStoredImageValue($mapped['image'] ?? null)
            ?: ($existing?->image ?? self::DEFAULT_IMAGE);

        $additional = [];
        if (isset($mapped['additional_images']) && is_array($mapped['additional_images'])) {
            foreach ($mapped['additional_images'] as $extra) {
                $normalized = $this->normalizeStoredImageValue($extra);
                if ($normalized !== null && $normalized !== $image) {
                    $additional[] = $normalized;
                }
            }
        }
        if ($additional === [] && is_array($existing?->additional_images)) {
            $additional = $existing->additional_images;
        }

        $description = trim((string) ($mapped['description'] ?? ''));
        if ($description === '') {
            $description = trim((string) ($mapped['title'] ?? '')) ?: ($existing?->description ?? '');
        }

        $short = trim((string) ($mapped['short_description'] ?? ''));
        if ($short === '') {
            $short = $existing?->short_description ?? Str::limit($description, 80, '');
        }

        $activeRaw = $mapped['active'] ?? null;
        $active = $existing?->active ?? true;
        if ($activeRaw !== null && $activeRaw !== '') {
            $active = $this->toBool($activeRaw);
        }

        $resolvedHt = $price;
        if ($resolvedHt === null) {
            $resolvedHt = $existing?->selling_price_ht !== null ? (float) $existing->selling_price_ht : 0.0;
        }

        $resolvedTtc = $priceTtc;
        if ($resolvedTtc === null) {
            $resolvedTtc = round($resolvedHt * (1 + $vat), 2);
        }

        return [
            'reference' => trim((string) $mapped['reference']),
            'title' => trim((string) $mapped['title']),
            'category' => trim((string) ($mapped['category'] ?? '')) ?: ($existing?->category ?? 'Salon'),
            'subcategory' => ($mapped['subcategory'] ?? null) !== null && trim((string) $mapped['subcategory']) !== ''
                ? trim((string) $mapped['subcategory'])
                : $existing?->subcategory,
            'description' => $description,
            'short_description' => $short,
            'image' => $image,
            'additional_images' => $additional !== [] ? array_values(array_unique($additional)) : null,
            'unit' => trim((string) ($mapped['unit'] ?? '')) ?: ($existing?->unit ?? 'Pièce'),
            'purchase_price' => $purchase ?? $existing?->purchase_price,
            'selling_price_ht' => $resolvedHt,
            'vat' => $vat,
            'selling_price_ttc' => $resolvedTtc,
            'material' => ($mapped['material'] ?? null) !== null && trim((string) $mapped['material']) !== ''
                ? trim((string) $mapped['material'])
                : $existing?->material,
            'color' => ($mapped['color'] ?? null) !== null && trim((string) $mapped['color']) !== ''
                ? trim((string) $mapped['color'])
                : $existing?->color,
            'dimensions' => ($mapped['dimensions'] ?? null) !== null && trim((string) $mapped['dimensions']) !== ''
                ? trim((string) $mapped['dimensions'])
                : $existing?->dimensions,
            'brand' => trim((string) ($mapped['brand'] ?? '')) ?: ($existing?->brand ?? 'DIVANYA Luxury'),
            'stock_status' => trim((string) ($mapped['stock_status'] ?? '')) ?: ($existing?->stock_status ?? 'En stock'),
            'active' => $active,
        ];
    }

    private function toFloat(mixed $value): ?float
    {
        if ($value === null || $value === '') {
            return null;
        }
        if (is_int($value) || is_float($value)) {
            return (float) $value;
        }
        if (! is_string($value) && ! is_numeric($value)) {
            return null;
        }
        $normalized = str_replace([' ', 'MAD', 'Dh', 'DH'], '', (string) $value);
        $normalized = str_replace(',', '.', $normalized);
        if (! is_numeric($normalized)) {
            return null;
        }

        return (float) $normalized;
    }

    private function toBool(mixed $value): bool
    {
        if (is_bool($value)) {
            return $value;
        }
        $normalized = mb_strtolower(trim((string) $value));

        return in_array($normalized, ['1', 'true', 'oui', 'yes', 'y', 'actif', 'active'], true);
    }

    /**
     * @return array{
     *   headers: list<string>,
     *   rows: list<array<string, mixed>>,
     *   totalRows: int,
     *   headerColumns: array<string, int>,
     *   imagesByRow: array<int, list<array{col: int, url: string, warnings?: list<string>}>>,
     *   imageErrorsByRow: array<int, list<string>>
     * }
     */
    private function readSpreadsheet(string $absolutePath, ?string $importId = null): array
    {
        $reader = IOFactory::createReaderForFile($absolutePath);
        // Keep drawings so Images column embeds can be extracted.
        if (method_exists($reader, 'setReadDataOnly')) {
            $reader->setReadDataOnly(false);
        }
        $spreadsheet = $reader->load($absolutePath);
        $sheet = $spreadsheet->getActiveSheet();
        $highestRow = (int) $sheet->getHighestDataRow();
        $highestColumn = $sheet->getHighestDataColumn();
        $highestColumnIndex = Coordinate::columnIndexFromString($highestColumn);

        if ($highestRow < 1) {
            return ['headers' => [], 'rows' => [], 'totalRows' => 0, 'headerColumns' => [], 'imagesByRow' => [], 'imageErrorsByRow' => []];
        }

        $headers = [];
        for ($col = 1; $col <= $highestColumnIndex; $col++) {
            $value = $sheet->getCell([$col, 1])->getValue();
            $header = trim((string) ($value ?? ''));
            if ($header !== '') {
                $original = $header;
                $suffix = 2;
                while (in_array($header, $headers, true)) {
                    $header = $original.' ('.$suffix.')';
                    $suffix++;
                }
                $headers[$col] = $header;
            }
        }

        if ($headers === []) {
            return ['headers' => [], 'rows' => [], 'totalRows' => 0, 'headerColumns' => [], 'imagesByRow' => [], 'imageErrorsByRow' => []];
        }

        $extracted = $this->imageExtractor->extract($absolutePath, $sheet, $importId);
        $imagesByRow = $extracted['imagesByRow'];
        $imageErrorsByRow = $extracted['errorsByRow'];

        $rows = [];
        for ($row = 2; $row <= $highestRow; $row++) {
            $record = ['__excel_row' => $row];
            $empty = true;
            foreach ($headers as $col => $header) {
                $value = $sheet->getCell([$col, $row])->getValue();
                if (is_string($value)) {
                    $value = trim($value);
                    // Ignore Excel IMAGE()/DISPIMG formulas — binary comes from drawings/richData.
                    if (str_starts_with(ltrim($value), '=')) {
                        $value = '';
                    }
                    // Picture-in-cell placeholders often appear as #VALUE! errors.
                    if (preg_match('/^#(VALUE!|N\/A|REF!|NAME\?|DIV\/0!|NUM!|NULL!)$/i', $value)) {
                        $value = '';
                    }
                }
                if ($value !== null && $value !== '') {
                    $empty = false;
                }
                $record[$header] = $value;
            }

            // Also consider a row non-empty when it only has an embedded image.
            if ($empty && isset($imagesByRow[$row]) && $imagesByRow[$row] !== []) {
                $empty = false;
            }

            if (! $empty) {
                $rows[] = $record;
            }
        }

        return [
            'headers' => array_values($headers),
            'headerColumns' => $headers,
            'rows' => $rows,
            'totalRows' => count($rows),
            'imagesByRow' => $imagesByRow,
            'imageErrorsByRow' => $imageErrorsByRow,
        ];
    }

    /**
     * Priority: 1) embedded Excel image(s)  2) image_url / cell text  3) none
     *
     * @param  array<int, list<array{col: int, url: string, warnings?: list<string>}>>  $imagesByRow
     * @return array{primary: ?string, additional: list<string>, hadEmbedded: bool, hadUrl: bool}
     */
    private function resolveRowImages(mixed $cellValue, int $rowNumber, ?int $imageColIndex, array $imagesByRow): array
    {
        $urlFromCell = $this->normalizeStoredImageValue($cellValue);
        $candidates = $imagesByRow[$rowNumber] ?? [];

        $embeddedUrls = [];
        if ($candidates !== []) {
            $ordered = $candidates;
            if ($imageColIndex !== null) {
                usort($ordered, function (array $a, array $b) use ($imageColIndex): int {
                    $da = abs((int) $a['col'] - $imageColIndex);
                    $db = abs((int) $b['col'] - $imageColIndex);

                    return $da <=> $db;
                });
            }
            foreach ($ordered as $candidate) {
                if (($candidate['url'] ?? '') !== '') {
                    $embeddedUrls[] = $candidate['url'];
                }
            }
            $embeddedUrls = array_values(array_unique($embeddedUrls));
        }

        if ($embeddedUrls !== []) {
            return [
                'primary' => $embeddedUrls[0],
                'additional' => array_slice($embeddedUrls, 1),
                'hadEmbedded' => true,
                'hadUrl' => $urlFromCell !== null,
            ];
        }

        if ($urlFromCell !== null) {
            return [
                'primary' => $urlFromCell,
                'additional' => [],
                'hadEmbedded' => false,
                'hadUrl' => true,
            ];
        }

        return [
            'primary' => null,
            'additional' => [],
            'hadEmbedded' => false,
            'hadUrl' => false,
        ];
    }

    private function normalizeStoredImageValue(mixed $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }
        if (! is_string($value) && ! is_numeric($value)) {
            return null;
        }

        $raw = trim((string) $value);
        if ($raw === '' || str_starts_with($raw, '=')) {
            return null;
        }

        // Picture-in-cell cells often surface as Excel errors (#VALUE!) when read as text.
        if (preg_match('/^#(VALUE!|N\/A|REF!|NAME\?|DIV\/0!|NUM!|NULL!)$/i', $raw)) {
            return null;
        }

        if (str_starts_with($raw, 'data:image/')) {
            if (! preg_match('#^data:image/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=\r\n]+)$#i', $raw, $matches)) {
                return null;
            }
            $binary = base64_decode(preg_replace('/\s+/', '', $matches[2]), true);
            if ($binary === false) {
                return null;
            }
            $ext = strtolower($matches[1]) === 'jpeg' ? 'jpg' : strtolower($matches[1]);

            return $this->imageExtractor->storeValidatedBinary($binary, $ext, null, 0, 0);
        }

        if (preg_match('#^(https?://|/(storage|uploads)/)#i', $raw)) {
            return $raw;
        }

        // Relative public path
        if (str_starts_with($raw, '/')) {
            return $raw;
        }

        return $raw;
    }

    private function assertValidUpload(UploadedFile $file): void
    {
        if (! $file->isValid()) {
            throw new RuntimeException('Échec du téléversement du fichier.');
        }

        if ($file->getSize() > ProductImportSchema::MAX_FILE_BYTES) {
            throw new RuntimeException('Le fichier dépasse la taille maximale de 25 Mo.');
        }

        $extension = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: '');
        if (! in_array($extension, ProductImportSchema::ALLOWED_EXTENSIONS, true)) {
            throw new RuntimeException('Type de fichier non supporté. Formats acceptés : XLSX, XLS, CSV.');
        }

        $mime = (string) ($file->getMimeType() ?: '');
        if ($mime !== '' && ! in_array($mime, ProductImportSchema::ALLOWED_MIME_TYPES, true)) {
            // Some browsers send odd MIME for CSV; extension already validated.
            if (! in_array($extension, ['csv', 'xls', 'xlsx'], true)) {
                throw new RuntimeException('Type MIME non autorisé.');
            }
        }
    }

    /**
     * @param  array<string, string|null>  $mapping
     * @param  list<string>  $headers
     */
    private function assertMapping(array $mapping, array $headers): void
    {
        $required = ProductImportSchema::requiredKeys();
        foreach ($required as $key) {
            $column = $mapping[$key] ?? null;
            if ($column === null || $column === '' || $column === '__ignore__') {
                $label = ProductImportSchema::keyed()[$key]['label'] ?? $key;
                throw new RuntimeException("Le champ obligatoire « {$label} » n'est pas mappé.");
            }
        }

        $used = [];
        $knownLegacy = array_merge(
            array_keys(ProductImportSchema::keyed()),
            ['price_ht', 'price_ttc', 'image_url']
        );

        foreach ($mapping as $fieldKey => $column) {
            if ($column === null || $column === '' || $column === '__ignore__') {
                continue;
            }
            if ($headers !== [] && ! in_array($column, $headers, true) && ! in_array($column, $knownLegacy, true)) {
                throw new RuntimeException("Colonne inconnue dans le mapping : {$column}");
            }
            if (isset($used[$column])) {
                $other = $used[$column];
                if (! ProductImportSchema::columnsMayShare((string) $fieldKey, (string) $other)) {
                    throw new RuntimeException("La colonne « {$column} » est mappée à plusieurs champs Divanya.");
                }
            } else {
                $used[$column] = $fieldKey;
            }
        }
    }

    private function assertStrategy(string $strategy, User $user): void
    {
        if (! in_array($strategy, [
            ProductImport::STRATEGY_IGNORE,
            ProductImport::STRATEGY_UPDATE,
            ProductImport::STRATEGY_ABORT,
        ], true)) {
            throw new RuntimeException('Stratégie de doublons invalide.');
        }

        if ($strategy === ProductImport::STRATEGY_UPDATE && ! $user->hasPermission('products.update')) {
            throw new RuntimeException('Permission products.update requise pour mettre à jour des produits existants.');
        }
    }

    private function assertOwned(ProductImport $import, User $user): void
    {
        if ($import->user_id !== $user->id) {
            throw new RuntimeException('Import introuvable.');
        }
    }

    private function safeFilename(string $filename): string
    {
        $basename = basename(str_replace(['\\', "\0"], '/', $filename));
        $basename = preg_replace('/[^\w\.\-\s\(\)]+/u', '_', $basename) ?: 'import.xlsx';

        return Str::limit($basename, 180, '');
    }
}
