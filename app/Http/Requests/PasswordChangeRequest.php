<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rules\Password;

class PasswordChangeRequest extends CrmFormRequest
{
    public function rules(): array
    {
        return [
            'current_password' => ['required', 'current_password:web'],
            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
        ];
    }
}
