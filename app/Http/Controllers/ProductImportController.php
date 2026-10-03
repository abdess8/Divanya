<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProductImportConfirmRequest;
use App\Http\Requests\ProductImportItemsRequest;
use App\Http\Requests\ProductImportParseRequest;
use App\Http\Requests\ProductImportPreviewRequest;
use App\Models\Product;
use App\Models\ProductImport;
use App\Services\AuditService;
use App\Services\ProductImportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ProductImportController extends Controller
{
    public function __construct(
        private readonly ProductImportService $imports,
        private readonly AuditService $audit,
    ) {}

    public function schema(): JsonResponse
    {
        $this->authorize('import', Product::class);

        return response()->json($this->imports->schema());
    }

    public function template(Request $request): StreamedResponse
    {
        $this->authorize('import', Product::class);
        $format = $request->string('format')->toString() === 'csv' ? 'csv' : 'xlsx';

        return $this->imports->downloadTemplate($format);
    }

    public function parse(ProductImportParseRequest $request): JsonResponse
    {
        $this->authorize('import', Product::class);

        try {
            $result = $this->imports->parseUpload($request->file('file'), $request->user());
        } catch (RuntimeException $e) {
            return response()->json(['error' => $e->getMessage()], 422);
        }

        return response()->json($result);
    }

    public function preview(ProductImportPreviewRequest $request, ProductImport $productImport): JsonResponse
    {
        $this->authorize('import', Product::class);

        try {
            $result = $this->imports->preview(
                $productImport,
                $request->input('mapping', []),
                $request->string('duplicateStrategy')->toString() ?: ProductImport::STRATEGY_IGNORE,
                $request->user(),
            );
        } catch (RuntimeException $e) {
            return response()->json(['error' => $e->getMessage()], 422);
        }

        return response()->json($result);
    }

    public function confirm(ProductImportConfirmRequest $request, ProductImport $productImport): JsonResponse
    {
        $this->authorize('import', Product::class);

        try {
            $result = $this->imports->confirm(
                $productImport,
                $request->input('mapping', []),
                $request->string('duplicateStrategy')->toString() ?: ProductImport::STRATEGY_IGNORE,
                $request->user(),
            );
        } catch (RuntimeException $e) {
            return response()->json(['error' => $e->getMessage()], 422);
        }

        $this->audit->record(
            $request,
            'Import en masse de produits',
            'Produits',
            $productImport->id,
            "{$result['createdCount']} ajoutés, {$result['updatedCount']} modifiés, {$result['skippedCount']} ignorés, {$result['errorCount']} erreurs"
        );

        return response()->json($result);
    }

    public function errors(ProductImport $productImport, Request $request): StreamedResponse|JsonResponse
    {
        $this->authorize('import', Product::class);

        try {
            return $this->imports->errorReportCsv($productImport, $request->user());
        } catch (RuntimeException $e) {
            return response()->json(['error' => $e->getMessage()], 404);
        }
    }

    /**
     * Legacy JSON import endpoint used by older clients / tests.
     */
    public function importItems(ProductImportItemsRequest $request): JsonResponse
    {
        $this->authorize('import', Product::class);

        $strategy = $request->string('duplicateStrategy')->toString() ?: ProductImport::STRATEGY_UPDATE;

        try {
            $result = $this->imports->importItems(
                $request->input('items', []),
                $strategy,
                $request->user(),
            );
        } catch (RuntimeException $e) {
            return response()->json(['error' => $e->getMessage()], 422);
        }

        $this->audit->record(
            $request,
            'Import en masse de produits',
            'Produits',
            'Bulk',
            "{$result['importedCount']} ajoutés, {$result['updatedCount']} modifiés, {$result['errorsCount']} erreurs"
        );

        return response()->json($result);
    }
}
