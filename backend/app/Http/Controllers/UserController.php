<?php

namespace App\Http\Controllers;

use App\Http\Requests\UserRequest;
use App\Http\Resources\UserResource;
use App\Models\Role;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class UserController extends Controller
{
    public function __construct(private readonly AuditService $audit) {}

    public function index(): JsonResponse
    {
        $this->authorize('viewAny', User::class);

        return response()->json(
            UserResource::collection(User::query()->with('role')->oldest()->get())->resolve()
        );
    }

    public function show(User $user): JsonResponse
    {
        $this->authorize('view', $user);
        $user->load('role.permissions');

        return response()->json((new UserResource($user))->resolve() + [
            'permissions' => $user->permissionSlugs()->values()->all(),
        ]);
    }

    public function store(UserRequest $request): JsonResponse
    {
        $this->authorize('create', User::class);
        $data = $this->attributes($request->validated());
        $user = User::query()->create([
            'id' => 'usr-'.Str::lower((string) Str::ulid()),
            'active' => $data['active'] ?? true,
            'password' => $data['password'] ?? Str::password(16),
        ] + $data);
        $this->audit->record($request, 'Ajout utilisateur', 'Utilisateur', $user->id, "{$user->name} ({$user->role?->slug})");

        return response()->json((new UserResource($user->load('role')))->resolve(), 201);
    }

    public function update(UserRequest $request, User $user): JsonResponse
    {
        $this->authorize('update', $user);
        $data = $this->attributes($request->validated(), $user);

        if (($data['active'] ?? $user->active) === false && $request->user()->is($user)) {
            return response()->json(['error' => 'Vous ne pouvez pas désactiver votre propre compte.'], 409);
        }
        if ($this->wouldRemoveLastSuperAdmin($user, $data)) {
            return response()->json(['error' => 'Le dernier Super Admin actif ne peut pas être rétrogradé ou désactivé.'], 409);
        }

        $user->update($data);
        $this->audit->record($request, 'Modification utilisateur', 'Utilisateur', $user->id, $user->name);

        return response()->json((new UserResource($user->refresh()->load('role')))->resolve());
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        $this->authorize('delete', $user);
        if ($request->user()->is($user)) {
            return response()->json(['error' => 'Vous ne pouvez pas supprimer votre propre compte.'], 409);
        }
        if ($user->hasRole(Role::SUPERADMIN) && $this->activeSuperAdminCount() === 1) {
            return response()->json(['error' => 'Le dernier Super Admin actif ne peut pas être supprimé.'], 409);
        }
        if ($user->opportunities()->exists() || $user->quotations()->exists()) {
            return response()->json(['error' => 'Cet utilisateur est lié à des opportunités ou devis et ne peut pas être supprimé.'], 409);
        }

        $id = $user->id;
        $label = $user->name;
        $user->delete();
        $this->audit->record($request, 'Suppression utilisateur', 'Utilisateur', $id, $label);

        return response()->json(['success' => true, 'deletedId' => $id]);
    }

    /**
     * @param  array<string, mixed>  $input
     * @return array<string, mixed>
     */
    private function attributes(array $input, ?User $user = null): array
    {
        $map = ['firstName' => 'first_name', 'lastName' => 'last_name', 'roleId' => 'role_id'];
        $data = [];
        foreach ($input as $key => $value) {
            $data[$map[$key] ?? $key] = is_string($value) ? trim($value) : $value;
        }
        if (isset($data['email'])) {
            $data['email'] = mb_strtolower($data['email']);
        }
        $first = $data['first_name'] ?? $user?->first_name;
        $last = $data['last_name'] ?? $user?->last_name;
        if (! isset($data['name']) && ($first || $last)) {
            $data['name'] = trim(($first ?? '').' '.($last ?? ''));
        }
        if (array_key_exists('password', $data) && ($data['password'] === null || $data['password'] === '')) {
            unset($data['password']);
        }

        return $data;
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function wouldRemoveLastSuperAdmin(User $user, array $data): bool
    {
        if (! $user->hasRole(Role::SUPERADMIN) || $this->activeSuperAdminCount() > 1) {
            return false;
        }

        $newRoleId = $data['role_id'] ?? $user->role_id;
        $staysSuperAdmin = Role::query()->whereKey($newRoleId)->where('slug', Role::SUPERADMIN)->exists();
        $staysActive = $data['active'] ?? $user->active;

        return ! $staysSuperAdmin || $staysActive === false;
    }

    private function activeSuperAdminCount(): int
    {
        return User::query()
            ->where('active', true)
            ->whereHas('role', fn ($query) => $query->where('slug', Role::SUPERADMIN))
            ->count();
    }
}
