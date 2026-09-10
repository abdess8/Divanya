<?php

namespace App\Http\Controllers;

use App\Http\Requests\RoleRequest;
use App\Http\Resources\RoleResource;
use App\Models\Role;
use App\Services\AuditService;
use App\Support\PermissionCatalog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class RoleController extends Controller
{
    public function __construct(private readonly AuditService $audit) {}

    public function index(): JsonResponse
    {
        $this->authorize('viewAny', Role::class);

        $roles = Role::query()->with('permissions')->withCount('users')->orderBy('name')->get();

        return response()->json([
            'roles' => RoleResource::collection($roles)->resolve(),
            'modules' => PermissionCatalog::moduleLabels(),
        ]);
    }

    public function show(Role $role): JsonResponse
    {
        $this->authorize('view', $role);

        return response()->json((new RoleResource($role->load('permissions')->loadCount('users')))->resolve());
    }

    public function store(RoleRequest $request): JsonResponse
    {
        $this->authorize('create', Role::class);
        $role = DB::transaction(function () use ($request): Role {
            $data = $request->validated();
            $role = Role::query()->create([
                'name' => $data['name'],
                'slug' => $data['slug'] ?? Str::slug($data['name']),
                'description' => $data['description'] ?? null,
                'is_system' => false,
                'status' => $data['status'] ?? 'active',
            ]);
            $role->permissions()->sync($data['permissions'] ?? []);
            $this->audit->record($request, 'Création rôle', 'Rôle', (string) $role->id, $role->name);

            return $role;
        });

        return response()->json((new RoleResource($role->load('permissions')->loadCount('users')))->resolve(), 201);
    }

    public function update(RoleRequest $request, Role $role): JsonResponse
    {
        $this->authorize('update', $role);
        DB::transaction(function () use ($request, $role): void {
            $data = $request->validated();
            if ($role->is_system) {
                unset($data['slug']);
            }
            $role->update(collect($data)->only(['name', 'slug', 'description', 'status'])->all());
            if (array_key_exists('permissions', $data)) {
                $role->permissions()->sync($data['permissions']);
            }
            $this->audit->record($request, 'Modification rôle', 'Rôle', (string) $role->id, $role->name);
        });

        return response()->json((new RoleResource($role->refresh()->load('permissions')->loadCount('users')))->resolve());
    }

    public function destroy(Request $request, Role $role): JsonResponse
    {
        $this->authorize('delete', $role);
        if ($role->is_system) {
            return response()->json(['error' => 'Un rôle système ne peut pas être supprimé.'], 409);
        }
        if ($role->users()->exists()) {
            return response()->json(['error' => 'Ce rôle est encore attribué à des utilisateurs.'], 409);
        }

        $id = $role->id;
        $label = $role->name;
        $role->delete();
        $this->audit->record($request, 'Suppression rôle', 'Rôle', (string) $id, $label);

        return response()->json(['success' => true, 'deletedId' => $id]);
    }
}
