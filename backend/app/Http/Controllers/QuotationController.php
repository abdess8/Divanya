<?php

namespace App\Http\Controllers;

use App\Http\Requests\PublicLinkRequest;
use App\Http\Requests\QuotationRequest;
use App\Http\Resources\CompanySettingResource;
use App\Http\Resources\QuotationResource;
use App\Models\CompanySetting;
use App\Models\Quotation;
use App\Services\AuditService;
use App\Services\QuotationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class QuotationController extends Controller
{
    public function __construct(
        private readonly QuotationService $quotations,
        private readonly AuditService $audit,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Quotation::class);

        return response()->json(
            QuotationResource::collection(
                Quotation::query()
                    ->visibleTo($request->user(), 'quotations')
                    ->with(['customer', 'commercial', 'items'])
                    ->latest()
                    ->get()
            )->resolve()
        );
    }

    public function show(Quotation $quotation): JsonResponse
    {
        $this->authorize('view', $quotation);
        return response()->json((new QuotationResource($quotation))->resolve());
    }

    public function publicShow(string $token): JsonResponse
    {
        $quotation = Quotation::query()->where('public_token', $token)->first();
        if (! $quotation || ! $quotation->public_link_enabled) {
            return response()->json(['error' => 'Ce lien de devis est invalide ou a été révoqué.'], 404);
        }

        return response()->json([
            'quotation' => (new QuotationResource($quotation))->resolve(),
            'companySettings' => (new CompanySettingResource(CompanySetting::singleton()))->resolve(),
        ]);
    }

    public function store(QuotationRequest $request): JsonResponse
    {
        $this->authorize('create', Quotation::class);
        $quotation = $this->quotations->create($request->validated(), $request->user());
        $this->audit->record($request, 'Création de devis', 'Devis', $quotation->id, "{$quotation->quotation_number} ({$quotation->customer->company_name})");

        return response()->json((new QuotationResource($quotation))->resolve(), 201);
    }

    public function update(QuotationRequest $request, Quotation $quotation): JsonResponse
    {
        $this->authorize('update', $quotation);
        $quotation = $this->quotations->update($quotation, $request->validated(), $request->user());
        $this->audit->record($request, 'Modification de devis', 'Devis', $quotation->id, $quotation->quotation_number);

        return response()->json((new QuotationResource($quotation))->resolve());
    }

    public function duplicate(Request $request, Quotation $quotation): JsonResponse
    {
        $this->authorize('duplicate', $quotation);
        $copy = $this->quotations->duplicate($quotation);
        $this->audit->record($request, 'Duplication de devis', 'Devis', $copy->id, "Copié de {$quotation->quotation_number} -> {$copy->quotation_number}");

        return response()->json((new QuotationResource($copy))->resolve(), 201);
    }

    public function publicLink(PublicLinkRequest $request, Quotation $quotation): JsonResponse
    {
        $this->authorize('publicLink', $quotation);
        $data = $request->validated();
        $quotation->update([
            'public_link_enabled' => array_key_exists('enabled', $data)
                ? (bool) $data['enabled']
                : ! $quotation->public_link_enabled,
        ]);
        $this->audit->record($request, $quotation->public_link_enabled ? 'Lien public activé' : 'Lien public révoqué', 'Devis', $quotation->id, $quotation->quotation_number);

        return response()->json([
            'publicLinkEnabled' => $quotation->public_link_enabled,
            'publicToken' => $quotation->public_token,
        ]);
    }

    public function destroy(Request $request, Quotation $quotation): JsonResponse
    {
        $this->authorize('delete', $quotation);
        $id = $quotation->id;
        $label = $quotation->quotation_number;
        $quotation->delete();
        $this->audit->record($request, 'Suppression devis', 'Devis', $id, $label);

        return response()->json(['success' => true, 'deletedId' => $id]);
    }
}
