<?php

namespace App\Http\Controllers;

use App\Http\Resources\AuditLogResource;
use App\Http\Resources\CompanySettingResource;
use App\Http\Resources\CustomerResource;
use App\Http\Resources\OpportunityResource;
use App\Http\Resources\ProductResource;
use App\Http\Resources\QuotationResource;
use App\Http\Resources\RoleResource;
use App\Http\Resources\UserResource;
use App\Models\AuditLog;
use App\Models\CompanySetting;
use App\Models\Customer;
use App\Models\Opportunity;
use App\Models\Product;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BootstrapController extends Controller
{
    public function __construct(private readonly DashboardController $dashboard) {}

    public function show(Request $request): JsonResponse
    {
        $user = $request->user()->loadMissing(['role.permissions']);

        $opportunities = collect();
        $quotations = collect();

        $payload = [
            'user' => (new UserResource($user))->resolve(),
            'role' => $user->role ? (new RoleResource($user->role))->resolve() : null,
            'permissions' => $user->permissionSlugs()->values()->all(),
        ];

        if ($user->hasPermission('products.read')) {
            $payload['products'] = ProductResource::collection(
                Product::query()->latest()->get()
            )->resolve();
        } else {
            $payload['products'] = [];
        }

        if ($user->hasPermission('customers.read') || $user->hasPermission('customers.read_assigned')) {
            $payload['customers'] = CustomerResource::collection(
                Customer::query()->visibleTo($user)->latest()->get()
            )->resolve();
        } else {
            $payload['customers'] = [];
        }

        if ($user->hasPermission('opportunities.read') || $user->hasPermission('opportunities.read_assigned')) {
            $opportunities = Opportunity::query()
                ->visibleTo($user, 'opportunities')
                ->with([
                    'customer',
                    'commercial',
                    'activities',
                    'attachments',
                    'quotations:id,opportunity_id',
                ])
                ->latest()
                ->get();
            $payload['opportunities'] = OpportunityResource::collection($opportunities)->resolve();
        } else {
            $payload['opportunities'] = [];
        }

        if ($user->hasPermission('quotations.read') || $user->hasPermission('quotations.read_assigned')) {
            $quotations = Quotation::query()
                ->visibleTo($user, 'quotations')
                ->with(['customer', 'commercial', 'items'])
                ->latest()
                ->get();
            $payload['quotations'] = QuotationResource::collection($quotations)->resolve();
        } else {
            $payload['quotations'] = [];
        }

        $payload['settings'] = (new CompanySettingResource(CompanySetting::singleton()))->resolve();

        if ($user->hasPermission('dashboard.read')) {
            $payload['dashboard'] = $this->dashboard->payloadFromCollections($user, $opportunities, $quotations);
        } else {
            $payload['dashboard'] = null;
        }

        if ($user->hasPermission('users.read')) {
            $payload['users'] = UserResource::collection(
                User::query()->with('role')->oldest()->get()
            )->resolve();
        } else {
            $payload['users'] = [];
        }

        if ($user->hasPermission('audit.read')) {
            $payload['auditLogs'] = AuditLogResource::collection(
                AuditLog::query()->orderByDesc('timestamp')->limit(200)->get()
            )->resolve();
        } else {
            $payload['auditLogs'] = [];
        }

        return response()->json($payload);
    }
}
