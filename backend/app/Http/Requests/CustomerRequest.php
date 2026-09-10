<?php

namespace App\Http\Requests;

class CustomerRequest extends CrmFormRequest
{
    public function rules(): array
    {
        $required = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'companyName' => [$required, 'string', 'max:255'],
            'contactName' => [$required, 'string', 'max:255'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:50'],
            'email' => ['sometimes', 'nullable', 'email', 'max:255'],
            'address' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'city' => ['sometimes', 'nullable', 'string', 'max:100'],
            'ice' => ['nullable', 'string', 'max:100'],
            'if_num' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:10000'],
            'type' => ['nullable', 'string', 'max:100'],
            'clientType' => ['nullable', 'string', 'max:100'],
            'assignedTo' => ['nullable', 'string', 'exists:users,id'],
        ];
    }
}
