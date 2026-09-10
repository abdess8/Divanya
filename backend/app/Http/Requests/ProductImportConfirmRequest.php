<?php

namespace App\Http\Requests;

class ProductImportConfirmRequest extends CrmFormRequest
{
    public function rules(): array
    {
        return [
            'mapping' => ['required', 'array'],
            'mapping.*' => ['nullable', 'string', 'max:255'],
            'duplicateStrategy' => ['nullable', 'string', 'in:ignore,update,abort'],
        ];
    }
}
