<?php

namespace App\Http\Requests;

use App\Models\Role;
use Illuminate\Validation\Rule;

class UserRequest extends CrmFormRequest
{
    public function rules(): array
    {
        $user = $this->route('user');
        $id = is_object($user) ? $user->id : $user;
        $required = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'name' => ['sometimes', 'string', 'max:255'],
            'firstName' => [$this->isMethod('post') ? 'required_without:name' : 'sometimes', 'nullable', 'string', 'max:100'],
            'lastName' => ['sometimes', 'nullable', 'string', 'max:100'],
            'email' => [$required, 'email', 'max:255', Rule::unique('users', 'email')->ignore($id)],
            'roleId' => [$required, 'integer', Rule::exists('roles', 'id')->where('status', 'active')],
            'phone' => ['sometimes', 'nullable', 'string', 'max:50'],
            'avatar' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'active' => ['sometimes', 'boolean'],
            'password' => [$this->isMethod('post') ? 'nullable' : 'sometimes', 'nullable', 'string', 'min:8', 'max:255'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            $roleId = $this->input('roleId');
            if (! $roleId || $this->user()?->isSuperAdmin()) {
                return;
            }

            $slug = Role::query()->whereKey($roleId)->value('slug');
            if ($slug === Role::SUPERADMIN) {
                $validator->errors()->add('roleId', 'Seul un Super Admin peut attribuer ce rôle.');
            }
        });
    }
}
