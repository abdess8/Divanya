<?php

namespace App\Http\Controllers;

use App\Http\Resources\AuditLogResource;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;

class AuditLogController extends Controller
{
    public function index(): JsonResponse
    {
        $this->authorize('viewAny', AuditLog::class);
        return response()->json(AuditLogResource::collection(
            AuditLog::query()->orderByDesc('timestamp')->limit(200)->get()
        )->resolve());
    }
}
