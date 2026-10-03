<?php

namespace App\Http\Controllers;

use App\Http\Requests\CustomerRequest;
use App\Http\Resources\CustomerResource;
use App\Models\Customer;
use App\Services\Access;
use App\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class CustomerController extends Controller
{
    public function __construct(private readonly AuditService $audit) {}

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Customer::class);

        return response()->json(
            CustomerResource::collection(Customer::query()->visibleTo($request->user())->latest()->get())->resolve()
        );
    }

    public function show(Customer $customer): JsonResponse
    {
        $this->authorize('view', $customer);

        return response()->json((new CustomerResource($customer))->resolve());
    }

    public function store(CustomerRequest $request): JsonResponse
    {
        $this->authorize('create', Customer::class);
        $customer = Customer::query()->create(
            ['id' => 'cust-'.Str::lower((string) Str::ulid())]
            + $this->attributes($request->validated(), $request, true)
        );
        $this->audit->record($request, 'Création client', 'Client', $customer->id, $customer->company_name);

        return response()->json((new CustomerResource($customer))->resolve(), 201);
    }

    public function update(CustomerRequest $request, Customer $customer): JsonResponse
    {
        $this->authorize('update', $customer);
        $customer->update($this->attributes($request->validated(), $request, false, $customer));
        $this->audit->record($request, 'Modification client', 'Client', $customer->id, $customer->company_name);

        return response()->json((new CustomerResource($customer->refresh()))->resolve());
    }

    public function destroy(Request $request, Customer $customer): JsonResponse
    {
        $this->authorize('delete', $customer);
        if ($customer->opportunities()->exists() || $customer->quotations()->exists()) {
            return response()->json(['error' => 'Ce client est lié à des opportunités ou devis et ne peut pas être supprimé.'], 409);
        }

        $id = $customer->id;
        $label = $customer->company_name;
        $customer->delete();
        $this->audit->record($request, 'Suppression client', 'Client', $id, $label);

        return response()->json(['success' => true, 'deletedId' => $id]);
    }

    private function attributes(array $input, Request $request, bool $creating = false, ?Customer $customer = null): array
    {
        $map = ['companyName' => 'company_name', 'contactName' => 'contact_name', 'clientType' => 'type', 'assignedTo' => 'assigned_to'];
        $data = [];
        foreach ($input as $key => $value) {
            $data[$map[$key] ?? $key] = is_string($value) ? trim($value) : $value;
        }
        $actor = $request->user();
        $data['assigned_to'] = Access::assignedUserId($actor, 'customers', $data['assigned_to'] ?? $customer?->assigned_to);
        $data['updated_by'] = $actor->id;
        if ($creating) {
            $data['created_by'] = $actor->id;
        }

        // $data first so submitted phone/email/address/city win; defaults only fill missing keys
        return $data + ($creating ? ['phone' => '', 'email' => '', 'address' => '', 'city' => 'Casablanca'] : []);
    }
}
