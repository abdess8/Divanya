<?php

namespace App\Http\Requests;

class OpportunityActivityRequest extends CrmFormRequest
{
    public function rules(): array
    {
        return [
            'type' => ['nullable', 'string', 'max:50'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:10000'],
        ];
    }
}
