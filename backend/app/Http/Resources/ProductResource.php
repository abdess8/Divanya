<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'title' => $this->title,
            'category' => $this->category,
            'subcategory' => $this->whenNotNull($this->subcategory),
            'description' => $this->description,
            'shortDescription' => $this->whenNotNull($this->short_description),
            'image' => $this->image,
            'additionalImages' => $this->whenNotNull($this->additional_images),
            'unit' => $this->unit,
            'purchasePrice' => $this->whenNotNull($this->purchase_price),
            'sellingPriceHT' => $this->selling_price_ht,
            'vat' => $this->vat,
            'sellingPriceTTC' => $this->selling_price_ttc,
            'dimensions' => $this->whenNotNull($this->dimensions),
            'material' => $this->whenNotNull($this->material),
            'color' => $this->whenNotNull($this->color),
            'brand' => $this->whenNotNull($this->brand),
            'stockStatus' => $this->stock_status,
            'active' => $this->active,
            'createdAt' => $this->created_at->toDateString(),
            'updatedAt' => $this->updated_at->toDateString(),
        ];
    }
}
