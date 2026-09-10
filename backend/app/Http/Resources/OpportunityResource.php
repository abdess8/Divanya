<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OpportunityResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $this->resource->loadMissing(['customer', 'commercial', 'activities', 'attachments', 'quotations:id,opportunity_id']);

        return [
            'id' => $this->id,
            'projectName' => $this->project_name,
            'title' => $this->project_name,
            'clientId' => $this->customer_id,
            'customerId' => $this->customer_id,
            'clientName' => $this->customer->company_name,
            'customerName' => $this->customer->company_name,
            'clientType' => $this->whenNotNull($this->client_type),
            'clientPhone' => $this->customer->phone,
            'clientEmail' => $this->customer->email,
            'commercialId' => $this->commercial_id,
            'commercialName' => $this->commercial->name,
            'estimatedAmountHT' => $this->estimated_amount_ht,
            'estimatedAmountTTC' => $this->estimated_amount_ttc,
            'estimatedValue' => $this->estimated_amount_ttc,
            'probability' => $this->probability,
            'weightedValue' => round($this->estimated_amount_ttc * $this->probability / 100, 2),
            'expectedClosingDate' => $this->expected_closing_date->toDateString(),
            'status' => $this->status,
            'priority' => $this->priority,
            'source' => $this->source,
            'description' => $this->description,
            'projectLocation' => $this->project_location,
            'notes' => $this->whenNotNull($this->notes),
            'lossReason' => $this->whenNotNull($this->loss_reason),
            'attachments' => OpportunityAttachmentResource::collection($this->attachments),
            'activities' => OpportunityActivityResource::collection($this->activities),
            'quotationIds' => $this->quotations->pluck('id')->values(),
            'createdDate' => $this->created_at->toDateString(),
            'createdAt' => $this->created_at->toDateString(),
            'updatedDate' => $this->updated_at->toDateString(),
            'updatedAt' => $this->updated_at->toDateString(),
            'lastActivity' => $this->last_activity,
            'archived' => $this->archived,
        ];
    }
}
