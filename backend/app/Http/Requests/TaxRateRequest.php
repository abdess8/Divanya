<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class TaxRateRequest extends CrmFormRequest
{
    public function rules(): array
    {
        $required = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'name' => [$required, 'string', 'max:100'],
            'rate' => [$required, 'numeric', 'between:0,1'],
            'description' => ['nullable', 'string', 'max:500'],
            'isDefault' => ['sometimes', 'boolean'],
            'status' => ['sometimes', Rule::in(['active', 'inactive'])],
        ];
    }
}
