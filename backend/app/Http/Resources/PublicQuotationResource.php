<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Client-facing quotation payload — no internal commercial IDs, notes, or margins.
 */
class PublicQuotationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $this->resource->loadMissing(['customer', 'items']);

        return [
            'id' => $this->id,
            'quotationNumber' => $this->quotation_number,
            'customerId' => $this->customer_id,
            'customer' => [
                'id' => $this->customer_id,
                'companyName' => $this->customer?->company_name,
                'contactName' => $this->customer?->contact_name,
                'phone' => $this->customer?->phone,
                'email' => $this->customer?->email,
                'address' => $this->customer?->address,
                'city' => $this->customer?->city,
                'createdAt' => $this->customer?->created_at?->toDateString(),
            ],
            'commercialId' => '',
            'commercialName' => '',
            'projectTitle' => $this->project_title,
            'deliveryLocation' => $this->delivery_location,
            'date' => $this->date,
            'validityDays' => $this->validity_days,
            'status' => $this->status,
            'items' => QuotationItemResource::collection($this->items),
            'deliveryFee' => $this->whenNotNull($this->delivery_fee),
            'deliveryIncluded' => $this->whenNotNull($this->delivery_included),
            'depositPercentage' => $this->whenNotNull($this->deposit_percentage),
            'discountPercent' => (float) ($this->discount_percent ?? 0),
            'discountAmount' => (float) ($this->discount_amount ?? 0),
            'productsTotalTTC' => (float) $this->items->sum(fn ($item) => (float) ($item->final_price_ttc ?? 0)),
            'totalHT' => $this->total_ht,
            'vatRate' => $this->vat_rate,
            'vatAmount' => $this->vat_amount,
            'totalTTC' => $this->total_ttc,
            'deliveryDelay' => $this->delivery_delay,
            'paymentTerms' => $this->payment_terms,
            'publicToken' => $this->public_token,
            'publicLinkEnabled' => $this->public_link_enabled,
            'viewedAt' => $this->viewed_at?->utc()->format('Y-m-d\TH:i:s\Z'),
            'acceptedAt' => $this->accepted_at?->utc()->format('Y-m-d\TH:i:s\Z'),
            'rejectedAt' => $this->rejected_at?->utc()->format('Y-m-d\TH:i:s\Z'),
            'rejectionReason' => $this->whenNotNull($this->rejection_reason),
            'clientStatus' => $this->publicStatusLabel(),
            'isExpired' => $this->isExpired(),
            'createdAt' => $this->created_at->utc()->format('Y-m-d\TH:i:s\Z'),
            'updatedAt' => $this->updated_at->utc()->format('Y-m-d\TH:i:s\Z'),
        ];
    }
}
