<?php

namespace App\Http\Requests;

use App\Support\QuotationStatus;
use Illuminate\Validation\Rule;

class QuotationRequest extends CrmFormRequest
{
    public function rules(): array
    {
        $creating = $this->isMethod('post');
        $quotation = $this->route('quotation');
        $id = is_object($quotation) ? $quotation->id : $quotation;

        return [
            'quotationNumber' => ['nullable', 'string', 'max:100', Rule::unique('quotations', 'quotation_number')->ignore($id)],
            'customerId' => [$creating ? 'required' : 'sometimes', Rule::exists('customers', 'id')],
            'commercialId' => ['nullable', Rule::exists('users', 'id')],
            'opportunityId' => ['nullable', Rule::exists('opportunities', 'id')],
            'projectTitle' => ['nullable', 'string', 'max:255'],
            'deliveryLocation' => ['nullable', 'string', 'max:255'],
            'date' => ['nullable', 'string', 'max:100'],
            'validityDays' => ['nullable', 'integer', 'between:1,365'],
            'status' => ['nullable', 'string', Rule::in(QuotationStatus::ALL)],
            'visualMode' => ['nullable', 'string', 'max:50'],
            'items' => [$creating ? 'required' : 'sometimes', 'array', 'min:1', 'max:200'],
            'items.*.id' => ['nullable', 'string', 'max:100'],
            'items.*.productId' => ['nullable', Rule::exists('products', 'id')],
            'items.*.reference' => ['required', 'string', 'max:100'],
            'items.*.title' => ['required', 'string', 'max:255'],
            'items.*.description' => ['nullable', 'string', 'max:10000'],
            'items.*.image' => ['nullable', 'string', 'max:10000'],
            'items.*.unit' => ['required', 'string', 'max:50'],
            'items.*.dimensions' => ['nullable', 'string', 'max:255'],
            'items.*.unitPriceHT' => ['required_without:items.*.unitPriceTTC', 'nullable', 'numeric', 'min:0'],
            'items.*.unitPriceTTC' => ['required_without:items.*.unitPriceHT', 'nullable', 'numeric', 'min:0'],
            'items.*.discountPercent' => ['nullable', 'numeric', 'between:0,100'],
            'items.*.finalPriceTTC' => ['nullable', 'numeric', 'min:0'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:100000'],
            'deliveryFee' => ['nullable', 'numeric', 'min:0'],
            'deliveryIncluded' => ['nullable', 'boolean'],
            'depositPercentage' => ['nullable', 'integer', 'between:0,100'],
            'discountPercent' => ['nullable', 'numeric', 'between:0,100'],
            'vatRate' => ['nullable', 'numeric', 'between:0,1'],
            'notes' => ['nullable', 'string', 'max:10000'],
            'deliveryDelay' => ['nullable', 'string', 'max:255'],
            'paymentTerms' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
