<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AuditService
{
    public function record(Request $request, string $action, string $entity, string $entityId, ?string $label = null, array $metadata = []): AuditLog
    {
        /** @var User $user */
        $user = $request->user();
        $user->loadMissing('role');

        return $this->write(
            userId: $user->id,
            userName: $user->name,
            userRole: $user->role?->slug ?? 'unknown',
            action: $action,
            entity: $entity,
            entityId: $entityId,
            label: $label,
            ip: $request->ip() ?: '127.0.0.1',
            metadata: $metadata,
        );
    }

    /**
     * Public client actions (accept / reject / view) without an authenticated CRM user.
     */
    public function recordClient(Request $request, string $action, string $entity, string $entityId, ?string $label = null, array $metadata = []): AuditLog
    {
        return $this->write(
            userId: 'client-public',
            userName: 'Client (lien public)',
            userRole: 'client',
            action: $action,
            entity: $entity,
            entityId: $entityId,
            label: $label,
            ip: $request->ip() ?: '127.0.0.1',
            metadata: $metadata,
        );
    }

    private function write(
        string $userId,
        string $userName,
        string $userRole,
        string $action,
        string $entity,
        string $entityId,
        ?string $label,
        string $ip,
        array $metadata,
    ): AuditLog {
        $log = AuditLog::query()->create([
            'id' => 'log-'.Str::lower((string) Str::ulid()),
            'user_id' => $userId,
            'user_name' => $userName,
            'user_role' => $userRole,
            'action' => $action,
            'entity' => $entity,
            'entity_id' => $entityId,
            'entity_label' => $label,
            'timestamp' => now()->format('Y-m-d H:i:s'),
            'ip' => $ip,
            'metadata' => $metadata,
        ]);

        $staleIds = AuditLog::query()->latest('created_at')->pluck('id')->slice(200);
        if ($staleIds->isNotEmpty()) {
            AuditLog::query()->whereIn('id', $staleIds)->delete();
        }

        return $log;
    }
}
