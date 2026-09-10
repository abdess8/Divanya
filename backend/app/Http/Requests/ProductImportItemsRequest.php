<?php

namespace App\Http\Requests;

class ProductImportItemsRequest extends CrmFormRequest
{
    public function rules(): array
    {
        return [
            'items' => ['required', 'array', 'max:5000'],
            'items.*' => ['array'],
            'items.*.reference' => ['nullable', 'string', 'max:100'],
            'items.*.title' => ['nullable', 'string', 'max:255'],
            'items.*.price_ht' => ['nullable'],
            'items.*.selling_price_ht' => ['nullable'],
            'items.*.price_ttc' => ['nullable', 'numeric', 'min:0'],
            'items.*.vat' => ['nullable', 'numeric', 'between:0,1'],
            'items.*.category' => ['nullable', 'string', 'max:100'],
            'items.*.subcategory' => ['nullable', 'string', 'max:100'],
            'items.*.description' => ['nullable', 'string', 'max:10000'],
            'items.*.unit' => ['nullable', 'string', 'max:50'],
            'items.*.material' => ['nullable', 'string', 'max:255'],
            'items.*.color' => ['nullable', 'string', 'max:255'],
            'items.*.dimensions' => ['nullable', 'string', 'max:255'],
            'items.*.image_url' => ['nullable', 'string', 'max:10000'],
            'items.*.image' => ['nullable', 'string', 'max:10000'],
            'items.*.stock_status' => ['nullable', 'string', 'max:100'],
            'duplicateStrategy' => ['nullable', 'string', 'in:ignore,update,abort'],
        ];
    }
}
