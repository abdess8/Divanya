<?php

namespace App\Http\Controllers;

use App\Events\QuotationStatusUpdated;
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
use App\Services\QuotationStatusService;
use App\Support\QuotationStatus;
use App\Support\WhatsAppPhone;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\HttpKernel\Exception\HttpException;

class QuotationController extends Controller
{
    public function __construct(
        private readonly QuotationService $quotations,
        private readonly QuotationStatusService $statuses,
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

    /**
     * Lightweight sync for CRM real-time status (poll). RBAC via visibleTo.
     */
    public function updates(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Quotation::class);

        $since = $request->query('since');
        $query = Quotation::query()
            ->visibleTo($request->user(), 'quotations')
            ->with(['customer', 'commercial', 'items']);

        if (is_string($since) && $since !== '') {
            try {
                $query->where('updated_at', '>', Carbon::parse($since));
            } catch (\Throwable) {
                // ignore invalid since — return recent set
            }
        }

        $rows = $query->orderByDesc('updated_at')->limit(100)->get();

        return response()->json([
            'quotations' => QuotationResource::collection($rows)->resolve(),
            'serverTime' => now()->utc()->format('Y-m-d\TH:i:s\Z'),
        ]);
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
        } catch (\Throwable $e) {
            report($e);
            abort(500, 'Impossible de générer le devis. Veuillez réessayer.');
        }
    }

    public function download(Request $request): SymfonyResponse
    {
        $quotation = $this->quotationFromRoute($request);
        $this->authorize('download', $quotation);

        try {
            return $this->pdf->download($quotation);
        } catch (\Throwable $e) {
            report($e);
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
        } catch (\Throwable $e) {
            report($e);
            abort(500, 'Impossible de générer le devis. Veuillez réessayer.');
        }
    }

    public function publicAccept(Request $request, string $token): JsonResponse
    {
        $quotation = $this->findPublicQuotation($token);
        if (! $quotation) {
            return response()->json(['error' => 'Ce lien de devis est invalide ou a été révoqué.'], 404);
        }

        try {
            $previous = (string) $quotation->status;
            $result = $this->statuses->acceptPublic($quotation, $request);
            $fresh = $result['quotation'];

            $this->audit->recordClient(
                $request,
                'Devis accepté',
                'Devis',
                $fresh->id,
                "Client accepted quotation {$fresh->quotation_number}",
            );

            QuotationStatusUpdated::dispatch($fresh, $previous, QuotationStatus::ACCEPTE, 'public_accept');

            return response()->json([
                'success' => true,
                'clientStatus' => $result['clientStatus'],
                'quotation' => (new PublicQuotationResource($fresh))->resolve(),
            ]);
        } catch (ConflictHttpException $e) {
            $status = str_contains($e->getMessage(), 'refusé') ? 'rejected' : 'accepted';

            return response()->json(['error' => $e->getMessage(), 'clientStatus' => $status], 409);
        } catch (HttpException $e) {
            return response()->json(['error' => $e->getMessage(), 'clientStatus' => 'expired'], $e->getStatusCode());
        } catch (ValidationException $e) {
            return response()->json([
                'error' => collect($e->errors())->flatten()->first() ?: 'Action impossible.',
                'clientStatus' => $quotation->publicStatusLabel(),
            ], 422);
        }
    }

    public function publicReject(Request $request, string $token): JsonResponse
    {
        $quotation = $this->findPublicQuotation($token);
        if (! $quotation) {
            return response()->json(['error' => 'Ce lien de devis est invalide ou a été révoqué.'], 404);
        }

        $data = $request->validate([
            'reason' => ['nullable', 'string', 'max:1000'],
        ]);

        try {
            $previous = (string) $quotation->status;
            $result = $this->statuses->rejectPublic($quotation, $request, $data['reason'] ?? null);
            $fresh = $result['quotation'];

            $this->audit->recordClient(
                $request,
                'Devis refusé',
                'Devis',
                $fresh->id,
                "Client rejected quotation {$fresh->quotation_number}",
                ['reason' => $data['reason'] ?? null],
            );

            QuotationStatusUpdated::dispatch($fresh, $previous, QuotationStatus::REFUSE, 'public_reject');

            return response()->json([
                'success' => true,
                'clientStatus' => $result['clientStatus'],
                'quotation' => (new PublicQuotationResource($fresh))->resolve(),
            ]);
        } catch (ConflictHttpException $e) {
            $status = str_contains($e->getMessage(), 'refusé') ? 'rejected' : 'accepted';

            return response()->json(['error' => $e->getMessage(), 'clientStatus' => $status], 409);
        } catch (HttpException $e) {
            return response()->json(['error' => $e->getMessage(), 'clientStatus' => 'expired'], $e->getStatusCode());
        } catch (ValidationException $e) {
            return response()->json([
                'error' => collect($e->errors())->flatten()->first() ?: 'Action impossible.',
                'clientStatus' => $quotation->publicStatusLabel(),
            ], 422);
        }
    }

    public function sharePayload(Request $request, Quotation $quotation): JsonResponse
    {
        $this->authorize('share', $quotation);
        $quotation->loadMissing('customer');

        if (! $quotation->public_link_enabled) {
            $quotation->update(['public_link_enabled' => true]);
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

        // Status flips only after share payload is successfully prepared (URL ready to launch).
        $previous = (string) $quotation->status;
        $quotation = $this->statuses->markSent($quotation);

        if ($previous !== $quotation->status) {
            $this->audit->record(
                $request,
                'Devis envoyé',
                'Devis',
                $quotation->id,
                "{$quotation->quotation_number} partagé (WhatsApp / lien public)",
            );
            QuotationStatusUpdated::dispatch($quotation, $previous, QuotationStatus::ENVOYE, 'share');
        }

        return response()->json([
            'publicUrl' => $publicUrl,
            'whatsappUrl' => $whatsappUrl,
            'message' => $message,
            'phoneNormalized' => $phone,
            'phoneValid' => $phone !== null,
            'publicToken' => $quotation->public_token,
            'publicLinkEnabled' => true,
            'status' => $quotation->status,
            'statusChanged' => $previous !== $quotation->status,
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
        $previous = (string) $quotation->status;
        $quotation = $this->quotations->update($quotation, $request->validated(), $request->user());
        $this->audit->record($request, 'Modification de devis', 'Devis', $quotation->id, $quotation->quotation_number);

        if ($previous !== $quotation->status) {
            QuotationStatusUpdated::dispatch($quotation, $previous, (string) $quotation->status, 'crm_update');
        }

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

        if ($updates !== []) {
            $quotation->update($updates);
            $this->audit->recordClient(
                $request,
                'Devis consulté',
                'Devis',
                $quotation->id,
                $quotation->quotation_number,
            );
        }
    }
}
