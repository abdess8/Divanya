<?php

namespace App\Http\Requests;

class PublicLinkRequest extends CrmFormRequest
{
    public function rules(): array
    {
        return ['enabled' => ['nullable', 'boolean']];
    }
}
