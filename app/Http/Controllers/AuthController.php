<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\PasswordChangeRequest;
use App\Http\Resources\RoleResource;
use App\Http\Resources\UserResource;
use App\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class AuthController extends Controller
{
    public function __construct(private readonly AuditService $audit) {}

    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->validated();
        $remember = (bool) ($credentials['remember'] ?? false);

        if (! Auth::guard('web')->attempt([
            'email' => $credentials['email'],
            'password' => $credentials['password'],
        ], $remember)) {
            throw ValidationException::withMessages([
                'email' => ['Les identifiants fournis sont incorrects.'],
            ]);
        }

        $user = $request->user()?->load(['role.permissions']);

        if (! $user?->active) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
            Auth::forgetGuards();

            return response()->json([
                'message' => 'Ce compte est désactivé.',
            ], Response::HTTP_FORBIDDEN);
        }

        $user->forceFill(['last_login_at' => now()])->save();
        $request->session()->regenerate();
        $this->audit->record($request, 'Connexion', 'Session', $user->id, $user->email);

        return $this->sessionPayload($user);
    }

    public function logout(Request $request): Response
    {
        if ($request->user()) {
            $this->audit->record($request, 'Déconnexion', 'Session', $request->user()->id, $request->user()->email);
        }

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
        Auth::forgetGuards();

        return response()->noContent();
    }

    public function me(Request $request): JsonResponse
    {
        return $this->sessionPayload($request->user()->load(['role.permissions']));
    }

    public function password(PasswordChangeRequest $request): JsonResponse
    {
        $user = $request->user();
        $user->update(['password' => $request->validated('password')]);
        $this->audit->record($request, 'Changement de mot de passe', 'Utilisateur', $user->id, $user->email);

        return response()->json(['success' => true]);
    }

    private function sessionPayload($user): JsonResponse
    {
        return response()->json([
            'user' => new UserResource($user),
            'role' => $user->role ? new RoleResource($user->role) : null,
            'permissions' => $user->permissionSlugs()->values()->all(),
        ]);
    }
}
