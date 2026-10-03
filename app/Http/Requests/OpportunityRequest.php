<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class OpportunityRequest extends CrmFormRequest
{
    public function rules(): array
    {
        $creating = $this->isMethod('post');

        return [
            'projectName' => [$creating ? 'required_without:title' : 'sometimes', 'string', 'max:255'],
            'title' => [$creating ? 'required_without:projectName' : 'sometimes', 'string', 'max:255'],
            'clientId' => [$creating ? 'required_without:customerId' : 'sometimes', Rule::exists('customers', 'id')],
            'customerId' => [$creating ? 'required_without:clientId' : 'sometimes', Rule::exists('customers', 'id')],
            'clientType' => ['nullable', 'string', 'max:100'],
            'commercialId' => ['nullable', Rule::exists('users', 'id')],
            'estimatedAmountHT' => ['nullable', 'numeric', 'min:0'],
            'estimatedAmountTTC' => ['nullable', 'numeric', 'min:0'],
            'estimatedValue' => ['nullable', 'numeric', 'min:0'],
            'probability' => ['nullable', 'integer', 'between:0,100'],
            'expectedClosingDate' => ['nullable', 'date_format:Y-m-d'],
            'status' => ['nullable', 'string', 'max:100'],
            'priority' => ['nullable', 'string', 'max:100'],
            'source' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:10000'],
            'projectLocation' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:10000'],
            'lossReason' => ['nullable', 'string', 'max:255'],
            'attachments' => ['sometimes', 'array', 'max:50'],
            'attachments.*.id' => ['nullable', 'string', 'max:100'],
            'attachments.*.name' => ['required', 'string', 'max:255'],
            'attachments.*.size' => ['required', 'string', 'max:50'],
            'attachments.*.type' => ['required', 'string', 'max:100'],
            'attachments.*.url' => ['required', 'string', 'max:10000'],
            'attachments.*.date' => ['nullable', 'date_format:Y-m-d'],
            'quotationIds' => ['sometimes', 'array', 'max:100'],
            'quotationIds.*' => [Rule::exists('quotations', 'id')],
        ];
    }
}
