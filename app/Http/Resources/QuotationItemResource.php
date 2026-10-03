<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class QuotationItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'productId' => $this->whenNotNull($this->product_id),
            'reference' => $this->reference,
            'title' => $this->title,
            'description' => $this->description,
            'image' => $this->image,
            'unit' => $this->unit,
            'dimensions' => $this->whenNotNull($this->dimensions),
            'unitPriceHT' => $this->unit_price_ht,
            'unitPriceTTC' => (float) ($this->unit_price_ttc ?? 0),
            'quantity' => $this->quantity,
            'discountPercent' => (float) ($this->discount_percent ?? 0),
            'finalPriceTTC' => (float) ($this->final_price_ttc ?? 0),
            'totalHT' => $this->total_ht,
        ];
    }
}
