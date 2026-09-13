<?php

namespace App\Http\Controllers;

use App\Http\Requests\PublicLinkRequest;
use App\Http\Requests\QuotationRequest;
use App\Http\Resources\CompanySettingResource;
use App\Http\Resources\PublicQuotationResource;
use App\Http\Resources\QuotationResource;
use App\Models\CompanySetting;
use App\Models\Quotation;
use App\Services\AuditService;
use App\Services\QuotationPdfService;
use App\Services\QuotationService;
use App\Support\WhatsAppPhone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class QuotationController extends Controller
{
    public function __construct(
        private readonly QuotationService $quotations,
        private readonly AuditService $audit,
        private readonly QuotationPdfService $pdf,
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

    public function publicShow(Request $request, string $token): JsonResponse
    {
        $quotation = $this->findPublicQuotation($token);
        if (! $quotation) {
            return response()->json(['error' => 'Ce lien de devis est invalide ou a été révoqué.'], 404);
        }

        $this->markViewed($quotation, $request);

        return response()->json([
            'quotation' => (new PublicQuotationResource($quotation->fresh(['customer', 'items'])))->resolve(),
            'companySettings' => (new CompanySettingResource(CompanySetting::singleton()))->resolve(),
        ]);
    }

    public function preview(Request $request): SymfonyResponse
    {
        $quotation = $this->quotationFromRoute($request);
        $this->authorize('preview', $quotation);

        try {
            return $this->pdf->streamInline($quotation);
        } catch (\Throwable) {
            abort(500, 'Impossible de générer le devis. Veuillez réessayer.');
        }
    }

    public function download(Request $request): SymfonyResponse
    {
        $quotation = $this->quotationFromRoute($request);
        $this->authorize('download', $quotation);

        try {
            return $this->pdf->download($quotation);
        } catch (\Throwable) {
            abort(500, 'Impossible de générer le devis. Veuillez réessayer.');
        }
    }

    public function publicPdf(Request $request, string $token): SymfonyResponse
    {
        $quotation = $this->findPublicQuotation($token);
        if (! $quotation) {
            abort(404, 'Ce lien de devis est invalide ou a été révoqué.');
        }

        $this->markViewed($quotation, $request);

        try {
            $disposition = $request->query('disposition', 'inline') === 'attachment'
                ? 'attachment'
                : 'inline';

            return $disposition === 'attachment'
                ? $this->pdf->download($quotation)
                : $this->pdf->streamInline($quotation);
        } catch (\Throwable) {
            abort(500, 'Impossible de générer le devis. Veuillez réessayer.');
        }
    }

    public function publicAccept(Request $request, string $token): JsonResponse
    {
        $quotation = $this->findPublicQuotation($token);
        if (! $quotation) {
            return response()->json(['error' => 'Ce lien de devis est invalide ou a été révoqué.'], 404);
        }

        if ($quotation->status === 'Accepté' || $quotation->accepted_at) {
            return response()->json(['error' => 'Devis accepté', 'clientStatus' => 'accepted'], 409);
        }

        if ($quotation->status === 'Refusé' || $quotation->rejected_at) {
            return response()->json(['error' => 'Devis refusé', 'clientStatus' => 'rejected'], 409);
        }

        if ($quotation->isExpired()) {
            if ($quotation->status !== 'Expiré') {
                $quotation->update(['status' => 'Expiré']);
            }

            return response()->json(['error' => 'Devis expiré', 'clientStatus' => 'expired'], 422);
        }

        $quotation->update([
            'status' => 'Accepté',
            'accepted_at' => now(),
            'rejected_at' => null,
            'rejection_reason' => null,
            'client_action_ip' => $request->ip(),
            'client_action_user_agent' => substr((string) $request->userAgent(), 0, 500),
        ]);

        return response()->json([
            'success' => true,
            'clientStatus' => 'accepted',
            'quotation' => (new PublicQuotationResource($quotation->fresh(['customer', 'items'])))->resolve(),
        ]);
    }

    public function publicReject(Request $request, string $token): JsonResponse
    {
        $quotation = $this->findPublicQuotation($token);
        if (! $quotation) {
            return response()->json(['error' => 'Ce lien de devis est invalide ou a été révoqué.'], 404);
        }

        if ($quotation->status === 'Accepté' || $quotation->accepted_at) {
            return response()->json(['error' => 'Devis accepté', 'clientStatus' => 'accepted'], 409);
        }

        if ($quotation->status === 'Refusé' || $quotation->rejected_at) {
            return response()->json(['error' => 'Devis refusé', 'clientStatus' => 'rejected'], 409);
        }

        if ($quotation->isExpired()) {
            if ($quotation->status !== 'Expiré') {
                $quotation->update(['status' => 'Expiré']);
            }

            return response()->json(['error' => 'Devis expiré', 'clientStatus' => 'expired'], 422);
        }

        $data = $request->validate([
            'reason' => ['nullable', 'string', 'max:1000'],
        ]);

        $quotation->update([
            'status' => 'Refusé',
            'rejected_at' => now(),
            'rejection_reason' => $data['reason'] ?? null,
            'accepted_at' => null,
            'client_action_ip' => $request->ip(),
            'client_action_user_agent' => substr((string) $request->userAgent(), 0, 500),
        ]);

        return response()->json([
            'success' => true,
            'clientStatus' => 'rejected',
            'quotation' => (new PublicQuotationResource($quotation->fresh(['customer', 'items'])))->resolve(),
        ]);
    }

    public function sharePayload(Request $request, Quotation $quotation): JsonResponse
    {
        $this->authorize('share', $quotation);
        $quotation->loadMissing('customer');

        if (! $quotation->public_link_enabled) {
            $quotation->update(['public_link_enabled' => true]);
        }

        if ($quotation->status === 'Brouillon') {
            $quotation->update(['status' => 'Envoyé']);
        }

        $publicUrl = url('/quote/public/'.$quotation->public_token);
        $phone = WhatsAppPhone::normalize($quotation->customer?->phone);
        $clientName = $quotation->customer?->contact_name
            ?: $quotation->customer?->company_name
            ?: 'Client';
        $total = number_format((float) $quotation->total_ttc, 2, ',', ' ').' MAD';
        $validity = (int) $quotation->validity_days;

        $message = "Bonjour {$clientName},\n\n"
            ."Veuillez trouver votre proposition commerciale DIVANYA.\n\n"
            ."Devis : {$quotation->quotation_number}\n"
            ."Montant TTC : {$total}\n"
            ."Validité : {$validity} jours\n\n"
            ."Consulter et répondre au devis :\n{$publicUrl}\n\n"
            ."Vous pourrez accepter ou refuser la proposition directement depuis cette page.\n\n"
            ."Cordialement,\nDIVANYA\nShowroom Casablanca";

        $whatsappUrl = $phone
            ? 'https://wa.me/'.$phone.'?text='.rawurlencode($message)
            : 'https://wa.me/?text='.rawurlencode($message);

        return response()->json([
            'publicUrl' => $publicUrl,
            'whatsappUrl' => $whatsappUrl,
            'message' => $message,
            'phoneNormalized' => $phone,
            'phoneValid' => $phone !== null,
            'publicToken' => $quotation->public_token,
            'publicLinkEnabled' => true,
            'status' => $quotation->fresh()->status,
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

    private function quotationFromRoute(Request $request): Quotation
    {
        $key = $request->route('reference') ?? $request->route('quotation');

        if ($key instanceof Quotation) {
            return $key->loadMissing(['customer', 'items', 'commercial']);
        }

        return $this->resolveByReference((string) $key);
    }

    private function resolveByReference(string $reference): Quotation
    {
        $quotation = Quotation::query()
            ->with(['customer', 'items', 'commercial'])
            ->where(function ($query) use ($reference): void {
                $query->where('quotation_number', $reference)
                    ->orWhere('id', $reference);
            })
            ->first();

        if (! $quotation) {
            abort(404);
        }

        return $quotation;
    }

    private function findPublicQuotation(string $token): ?Quotation
    {
        return Quotation::query()
            ->with(['customer', 'items'])
            ->where('public_token', $token)
            ->where('public_link_enabled', true)
            ->first();
    }

    private function markViewed(Quotation $quotation, Request $request): void
    {
        $updates = [];

        if (! $quotation->viewed_at) {
            $updates['viewed_at'] = now();
        }

        if ($quotation->status === 'Envoyé') {
            // Keep Envoyé; viewed_at is enough for "Vu le …"
        }

        if ($updates !== []) {
            $quotation->update($updates);
        }
    }
}
