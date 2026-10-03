<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePermission
{
    public function handle(Request $request, Closure $next, string ...$permissions): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json(['error' => 'Authentification requise.'], Response::HTTP_UNAUTHORIZED);
        }

        if ($permissions === [] || $user->hasAnyPermission($permissions)) {
            return $next($request);
        }

        return response()->json([
            'error' => 'Accès refusé',
            'message' => 'Vous n’avez pas la permission d’effectuer cette action.',
        ], Response::HTTP_FORBIDDEN);
    }
}
