<?php

namespace App\Http\Controllers;

use App\Http\Requests\TaxRateRequest;
use App\Http\Resources\TaxRateResource;
use App\Models\CompanySetting;
use App\Models\TaxRate;
use App\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TaxRateController extends Controller
{
    public function __construct(private readonly AuditService $audit) {}

    public function index(): JsonResponse
    {
        $this->authorize('viewAny', TaxRate::class);

        return response()->json(TaxRateResource::collection(TaxRate::query()->orderByDesc('rate')->get())->resolve());
    }

    public function store(TaxRateRequest $request): JsonResponse
    {
        $this->authorize('create', TaxRate::class);
        $rate = DB::transaction(function () use ($request): TaxRate {
            $data = $this->attributes($request->validated());
            if ($data['is_default'] ?? false) {
                TaxRate::query()->update(['is_default' => false]);
            }
            $rate = TaxRate::query()->create($data + ['status' => $data['status'] ?? 'active', 'is_default' => $data['is_default'] ?? false]);
            $this->syncDefaultVat($rate);
            $this->audit->record($request, 'Création taux TVA', 'TVA', (string) $rate->id, $rate->name);

            return $rate;
        });

        return response()->json((new TaxRateResource($rate))->resolve(), 201);
    }

    public function update(TaxRateRequest $request, TaxRate $taxRate): JsonResponse
    {
        $this->authorize('update', $taxRate);
        DB::transaction(function () use ($request, $taxRate): void {
            $data = $this->attributes($request->validated());
            if ($data['is_default'] ?? $taxRate->is_default) {
                TaxRate::query()->where('id', '!=', $taxRate->id)->update(['is_default' => false]);
                $data['is_default'] = true;
            }
            $taxRate->update($data);
            $this->syncDefaultVat($taxRate->refresh());
            $this->audit->record($request, 'Modification taux TVA', 'TVA', (string) $taxRate->id, $taxRate->name);
        });

        return response()->json((new TaxRateResource($taxRate->refresh()))->resolve());
    }

    public function destroy(Request $request, TaxRate $taxRate): JsonResponse
    {
        $this->authorize('delete', $taxRate);
        if ($taxRate->is_default) {
            return response()->json(['error' => 'Le taux de TVA par défaut ne peut pas être supprimé.'], 409);
        }
        $id = $taxRate->id;
        $label = $taxRate->name;
        $taxRate->delete();
        $this->audit->record($request, 'Suppression taux TVA', 'TVA', (string) $id, $label);

        return response()->json(['success' => true, 'deletedId' => $id]);
    }

    /**
     * @param  array<string, mixed>  $input
     * @return array<string, mixed>
     */
    private function attributes(array $input): array
    {
        $map = ['isDefault' => 'is_default'];
        $data = [];
        foreach ($input as $key => $value) {
            $data[$map[$key] ?? $key] = $value;
        }

        return $data;
    }

    private function syncDefaultVat(TaxRate $rate): void
    {
        if ($rate->is_default && $rate->status === 'active') {
            CompanySetting::query()->whereKey(1)->update(['default_vat' => $rate->rate]);
        }
    }
}
