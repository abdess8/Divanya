<?php

namespace App\Http\Controllers;

use App\Http\Requests\PermissionRequest;
use App\Http\Resources\PermissionResource;
use App\Models\Permission;
use App\Services\AuditService;
use App\Support\PermissionCatalog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PermissionController extends Controller
{
    public function __construct(private readonly AuditService $audit) {}

    public function index(): JsonResponse
    {
        $this->authorize('viewAny', Permission::class);
        $permissions = Permission::query()->withCount('roles')->orderBy('module')->orderBy('action')->get();

        return response()->json([
            'permissions' => PermissionResource::collection($permissions)->resolve(),
            'grouped' => $permissions->groupBy('module')->map(fn ($group) => PermissionResource::collection($group)->resolve()),
            'modules' => PermissionCatalog::moduleLabels(),
        ]);
    }

    public function show(Permission $permission): JsonResponse
    {
        $this->authorize('view', $permission);

        return response()->json((new PermissionResource($permission->loadCount('roles')))->resolve());
    }

    public function store(PermissionRequest $request): JsonResponse
    {
        $this->authorize('create', Permission::class);
        $data = $request->validated();
        $permission = Permission::query()->create($data + [
            'is_system' => false,
            'status' => $data['status'] ?? 'active',
        ]);
        $this->audit->record($request, 'Création permission', 'Permission', (string) $permission->id, $permission->slug);

        return response()->json((new PermissionResource($permission))->resolve(), 201);
    }

    public function update(PermissionRequest $request, Permission $permission): JsonResponse
    {
        $this->authorize('update', $permission);
        $data = $request->validated();
        if ($permission->is_system) {
            unset($data['slug'], $data['module'], $data['action']);
        }
        $permission->update($data);
        $this->audit->record($request, 'Modification permission', 'Permission', (string) $permission->id, $permission->slug);

        return response()->json((new PermissionResource($permission->refresh()))->resolve());
    }

    public function destroy(Request $request, Permission $permission): JsonResponse
    {
        $this->authorize('delete', $permission);
        if ($permission->is_system) {
            return response()->json(['error' => 'Une permission système ne peut pas être supprimée.'], 409);
        }
        if ($permission->roles()->where('roles.status', 'active')->exists()) {
            return response()->json(['error' => 'Cette permission est encore utilisée par un rôle actif.'], 409);
        }

        $id = $permission->id;
        $slug = $permission->slug;
        $permission->delete();
        $this->audit->record($request, 'Suppression permission', 'Permission', (string) $id, $slug);

        return response()->json(['success' => true, 'deletedId' => $id]);
    }
}
