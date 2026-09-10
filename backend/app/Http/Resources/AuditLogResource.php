<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AuditLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'userId' => $this->user_id,
            'userName' => $this->user_name,
            'userRole' => $this->user_role,
            'action' => $this->action,
            'entity' => $this->entity,
            'entityId' => $this->entity_id,
            'entityLabel' => $this->whenNotNull($this->entity_label),
            'timestamp' => $this->timestamp,
            'ip' => $this->ip,
        ];
    }
}
