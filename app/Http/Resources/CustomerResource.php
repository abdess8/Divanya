<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CustomerResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'companyName' => $this->company_name,
            'contactName' => $this->contact_name,
            'phone' => $this->phone,
            'email' => $this->email,
            'address' => $this->address,
            'city' => $this->city,
            'ice' => $this->whenNotNull($this->ice),
            'if_num' => $this->whenNotNull($this->if_num),
            'notes' => $this->whenNotNull($this->notes),
            'type' => $this->whenNotNull($this->type),
            'clientType' => $this->whenNotNull($this->type),
            'assignedTo' => $this->whenNotNull($this->assigned_to),
            'createdAt' => $this->created_at->toDateString(),
        ];
    }
}
