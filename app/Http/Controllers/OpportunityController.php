<?php

namespace App\Http\Controllers;

use App\Http\Requests\OpportunityActivityRequest;
use App\Http\Requests\OpportunityRequest;
use App\Http\Resources\OpportunityResource;
use App\Models\CompanySetting;
use App\Models\Customer;
use App\Models\Opportunity;
use App\Models\Quotation;
use App\Services\Access;
use App\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class OpportunityController extends Controller
{
    public function __construct(private readonly AuditService $audit) {}

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Opportunity::class);

        return response()->json(
            OpportunityResource::collection(
                Opportunity::query()
                    ->visibleTo($request->user(), 'opportunities')
                    ->with([
                        'customer',
                        'commercial',
                        'activities',
                        'attachments',
                        'quotations:id,opportunity_id',
                    ])
                    ->latest()
                    ->get()
            )->resolve()
        );
    }

    public function show(Opportunity $opportunity): JsonResponse
    {
        $this->authorize('view', $opportunity);
        return response()->json((new OpportunityResource($opportunity))->resolve());
    }

    public function store(OpportunityRequest $request): JsonResponse
    {
        $this->authorize('create', Opportunity::class);
        $opportunity = DB::transaction(function () use ($request): Opportunity {
            $input = $request->validated();
            $customerId = $input['clientId'] ?? $input['customerId'];
            $title = trim($input['projectName'] ?? $input['title']);
            $vat = 1 + (float) CompanySetting::singleton()->default_vat;
            $amountTtc = (float) ($input['estimatedAmountTTC'] ?? $input['estimatedValue'] ?? 0);
            $amountHt = (float) ($input['estimatedAmountHT'] ?? ($amountTtc / $vat));
            $actor = $request->user();
            $opportunity = Opportunity::query()->create([
                'id' => 'opp-'.Str::lower((string) Str::ulid()),
                'project_name' => $title,
                'customer_id' => $customerId,
                'client_type' => $input['clientType'] ?? Customer::query()->find($customerId)?->type ?? 'Architecte',
                'commercial_id' => Access::assignedUserId($actor, 'opportunities', $input['commercialId'] ?? null),
                'estimated_amount_ht' => round($amountHt, 2),
                'estimated_amount_ttc' => round($amountTtc ?: $amountHt * $vat, 2),
                'probability' => $input['probability'] ?? 50,
                'expected_closing_date' => $input['expectedClosingDate'] ?? now()->toDateString(),
                'status' => $input['status'] ?? 'Nouveau contact',
                'priority' => $input['priority'] ?? 'Normale',
                'source' => $input['source'] ?? 'Showroom Casablanca',
                'description' => $input['description'] ?? '',
                'project_location' => $input['projectLocation'] ?? 'Casablanca, Maroc',
                'notes' => $input['notes'] ?? null,
                'loss_reason' => $input['lossReason'] ?? null,
                'last_activity' => "Aujourd'hui",
                'archived' => false,
                'created_by' => $actor->id,
                'updated_by' => $actor->id,
            ]);
            $opportunity->activities()->create([
                'id' => 'act-'.Str::lower((string) Str::ulid()),
                'type' => 'statut',
                'title' => 'Opportunité créée',
                'description' => "Projet \"{$title}\" enregistré par {$request->user()->name}.",
                'user' => $request->user()->name,
                'date' => "Aujourd'hui",
            ]);
            $this->syncRelations($opportunity, $input);
            $this->audit->record($request, 'Création opportunité', 'Opportunité', $opportunity->id, $title);

            return $opportunity;
        });

        return response()->json((new OpportunityResource($opportunity->refresh()))->resolve(), 201);
    }

    public function update(OpportunityRequest $request, Opportunity $opportunity): JsonResponse
    {
        $this->authorize('update', $opportunity);
        DB::transaction(function () use ($request, $opportunity): void {
            $input = $request->validated();
            $oldStatus = $opportunity->status;
            $map = [
                'projectName' => 'project_name', 'title' => 'project_name', 'clientId' => 'customer_id',
                'customerId' => 'customer_id', 'clientType' => 'client_type', 'commercialId' => 'commercial_id',
                'estimatedAmountHT' => 'estimated_amount_ht', 'estimatedAmountTTC' => 'estimated_amount_ttc',
                'estimatedValue' => 'estimated_amount_ttc', 'expectedClosingDate' => 'expected_closing_date',
                'projectLocation' => 'project_location', 'lossReason' => 'loss_reason',
            ];
            $values = [];
            foreach ($input as $key => $value) {
                if (in_array($key, ['attachments', 'quotationIds'], true)) {
                    continue;
                }
                $values[$map[$key] ?? $key] = $value;
            }
            if (array_key_exists('commercial_id', $values)) {
                $values['commercial_id'] = Access::assignedUserId($request->user(), 'opportunities', $values['commercial_id']);
            }
            $values['last_activity'] = "Aujourd'hui";
            $values['updated_by'] = $request->user()->id;
            $opportunity->update($values);

            if (isset($input['status']) && $input['status'] !== $oldStatus) {
                $description = isset($input['lossReason'])
                    ? 'Motif de perte : '.$input['lossReason']
                    : "Statut passé de \"{$oldStatus}\" à \"{$input['status']}\"";
                $opportunity->activities()->create([
                    'id' => 'act-'.Str::lower((string) Str::ulid()),
                    'type' => 'statut',
                    'title' => 'Étape changée : '.$input['status'],
                    'description' => $description,
                    'user' => $request->user()->name,
                    'date' => "Aujourd'hui",
                ]);
            }
            $this->syncRelations($opportunity, $input);
            $this->audit->record($request, 'Modification opportunité', 'Opportunité', $opportunity->id, $opportunity->project_name);
        });

        return response()->json((new OpportunityResource($opportunity->refresh()))->resolve());
    }

    public function activity(OpportunityActivityRequest $request, Opportunity $opportunity): JsonResponse
    {
        $this->authorize('activity', $opportunity);
        $data = $request->validated();
        $opportunity->activities()->create([
            'id' => 'act-'.Str::lower((string) Str::ulid()),
            'type' => $data['type'] ?? 'note',
            'title' => $data['title'],
            'description' => $data['description'] ?? '',
            'user' => $request->user()->name,
            'date' => "Aujourd'hui",
        ]);
        $opportunity->update(['last_activity' => "Aujourd'hui"]);
        $this->audit->record($request, 'Ajout activité opportunité', 'Opportunité', $opportunity->id, $data['title']);

        return response()->json((new OpportunityResource($opportunity->refresh()))->resolve());
    }

    public function duplicate(Request $request, Opportunity $opportunity): JsonResponse
    {
        $this->authorize('duplicate', $opportunity);
        $duplicate = DB::transaction(function () use ($request, $opportunity): Opportunity {
            $copy = $opportunity->replicate(['id']);
            $copy->id = 'opp-'.Str::lower((string) Str::ulid());
            $copy->project_name = $opportunity->project_name.' (Copie)';
            $copy->status = 'Nouveau contact';
            $copy->last_activity = "Aujourd'hui";
            $copy->archived = false;
            $copy->save();
            $copy->activities()->create([
                'id' => 'act-'.Str::lower((string) Str::ulid()), 'type' => 'statut',
                'title' => 'Opportunité dupliquée',
                'description' => "Dupliquée depuis \"{$opportunity->project_name}\" par {$request->user()->name}.",
                'user' => $request->user()->name, 'date' => "Aujourd'hui",
            ]);
            foreach ($opportunity->attachments as $attachment) {
                $newAttachment = $attachment->replicate(['id', 'opportunity_id']);
                $newAttachment->id = 'att-'.Str::lower((string) Str::ulid());
                $copy->attachments()->save($newAttachment);
            }
            $this->audit->record($request, 'Duplication opportunité', 'Opportunité', $copy->id, $copy->project_name);

            return $copy;
        });

        return response()->json((new OpportunityResource($duplicate))->resolve(), 201);
    }

    public function archive(Request $request, Opportunity $opportunity): JsonResponse
    {
        $this->authorize('archive', $opportunity);
        $opportunity->update(['archived' => ! $opportunity->archived, 'last_activity' => "Aujourd'hui"]);
        $this->audit->record($request, $opportunity->archived ? 'Archivage opportunité' : 'Désarchivage opportunité', 'Opportunité', $opportunity->id, $opportunity->project_name);

        return response()->json((new OpportunityResource($opportunity->refresh()))->resolve());
    }

    public function destroy(Request $request, Opportunity $opportunity): JsonResponse
    {
        $this->authorize('delete', $opportunity);
        $id = $opportunity->id;
        $label = $opportunity->project_name;
        $opportunity->delete();
        $this->audit->record($request, 'Suppression opportunité', 'Opportunité', $id, $label);

        return response()->json(['success' => true, 'deletedId' => $id]);
    }

    private function syncRelations(Opportunity $opportunity, array $input): void
    {
        if (array_key_exists('attachments', $input)) {
            $opportunity->attachments()->delete();
            foreach ($input['attachments'] as $attachment) {
                $opportunity->attachments()->create([
                    'id' => $attachment['id'] ?? 'att-'.Str::lower((string) Str::ulid()),
                    'name' => $attachment['name'],
                    'size' => $attachment['size'],
                    'type' => $attachment['type'],
                    'url' => $attachment['url'],
                    'date' => $attachment['date'] ?? now()->toDateString(),
                ]);
            }
        }

        if (array_key_exists('quotationIds', $input)) {
            Quotation::query()->where('opportunity_id', $opportunity->id)->update(['opportunity_id' => null]);
            Quotation::query()->whereIn('id', $input['quotationIds'])->update(['opportunity_id' => $opportunity->id]);
        }
    }
}
