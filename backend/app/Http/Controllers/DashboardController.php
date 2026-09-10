<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\Opportunity;
use App\Models\Product;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

class DashboardController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();
        if (! $user->hasPermission('dashboard.read')) {
            abort(403, 'Vous n’avez pas accès au tableau de bord.');
        }

        return response()->json($this->payloadFor($user));
    }

    /**
     * @return array{scope: string, kpis: array<string, mixed>}
     */
    public function payloadFor(User $user): array
    {
        $opportunities = Opportunity::query()
            ->visibleTo($user, 'opportunities')
            ->get(['id', 'status', 'archived', 'estimated_amount_ttc', 'probability']);
        $quotations = Quotation::query()
            ->visibleTo($user, 'quotations')
            ->get(['id', 'status', 'total_ttc']);

        return $this->payloadFromCollections($user, $opportunities, $quotations);
    }

    /**
     * @param  Collection<int, Opportunity>  $opportunities
     * @param  Collection<int, Quotation>  $quotations
     * @return array{scope: string, kpis: array<string, mixed>}
     */
    public function payloadFromCollections(User $user, Collection $opportunities, Collection $quotations): array
    {
        $payload = [
            'scope' => $user->canReadAll('opportunities') ? 'team' : 'assigned',
            'kpis' => [],
        ];

        if ($user->hasPermission('dashboard.sales')) {
            $active = $opportunities->where('archived', false)->reject(fn ($o) => in_array($o->status, ['Gagné', 'Perdu'], true));
            $accepted = $quotations->where('status', 'Accepté');
            $payload['kpis']['sales'] = [
                'opportunities' => $opportunities->count(),
                'activeOpportunities' => $active->count(),
                'pipelineTtc' => round($active->sum('estimated_amount_ttc'), 2),
                'weightedPipeline' => round($active->sum(fn ($o) => $o->estimated_amount_ttc * $o->probability / 100), 2),
                'quotations' => $quotations->count(),
                'acceptedQuotes' => $accepted->count(),
                'acceptedValueTtc' => round($accepted->sum('total_ttc'), 2),
                'conversionRate' => $quotations->count() > 0
                    ? (int) round($accepted->count() / $quotations->count() * 100)
                    : 0,
            ];
        }

        if ($user->hasPermission('dashboard.manager')) {
            $payload['kpis']['manager'] = [
                'teamOpportunities' => $opportunities->count(),
                'teamQuotations' => $quotations->count(),
                'teamConversion' => $quotations->count() > 0
                    ? (int) round($quotations->where('status', 'Accepté')->count() / $quotations->count() * 100)
                    : 0,
                'pipeline' => $opportunities->where('archived', false)->groupBy('status')->map->count(),
            ];
        }

        if ($user->hasPermission('dashboard.admin')) {
            $payload['kpis']['admin'] = [
                'users' => User::query()->count(),
                'activeUsers' => User::query()->where('active', true)->count(),
                'products' => Product::query()->count(),
                'customers' => Customer::query()->count(),
            ];
        }

        return $payload;
    }
}
