<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RoleResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->whenNotNull($this->description),
            'isSystem' => $this->is_system,
            'status' => $this->status,
            'usersCount' => $this->whenCounted('users'),
            'permissions' => $this->when(
                $this->relationLoaded('permissions'),
                fn () => $this->permissions->pluck('slug')->values(),
            ),
            'createdAt' => $this->created_at?->toDateString(),
        ];
    }
}
