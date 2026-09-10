<?php

namespace App\Http\Requests;

class ProductRequest extends CrmFormRequest
{
    public function rules(): array
    {
        $required = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'reference' => [$required, 'string', 'max:100'],
            'title' => [$required, 'string', 'max:255'],
            'category' => ['sometimes', 'string', 'max:100'],
            'subcategory' => ['nullable', 'string', 'max:100'],
            'description' => ['sometimes', 'string', 'max:10000'],
            'shortDescription' => ['nullable', 'string', 'max:1000'],
            'image' => ['sometimes', 'string', 'max:10000'],
            'additionalImages' => ['nullable', 'array', 'max:20'],
            'additionalImages.*' => ['string', 'max:10000'],
            'unit' => ['sometimes', 'string', 'max:50'],
            'purchasePrice' => ['nullable', 'numeric', 'min:0'],
            'sellingPriceHT' => [$required, 'numeric', 'min:0'],
            'sellingPriceTTC' => ['nullable', 'numeric', 'min:0'],
            'vat' => ['nullable', 'numeric', 'min:0', 'max:1'],
            'dimensions' => ['nullable', 'string', 'max:255'],
            'material' => ['nullable', 'string', 'max:255'],
            'color' => ['nullable', 'string', 'max:255'],
            'brand' => ['nullable', 'string', 'max:255'],
            'stockStatus' => ['sometimes', 'string', 'max:100'],
            'active' => ['sometimes', 'boolean'],
        ];
    }
}
