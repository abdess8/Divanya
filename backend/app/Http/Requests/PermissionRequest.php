<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class PermissionRequest extends CrmFormRequest
{
    public function rules(): array
    {
        $permission = $this->route('permission');
        $id = is_object($permission) ? $permission->id : $permission;
        $required = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'name' => [$required, 'string', 'max:255'],
            'slug' => [$required, 'string', 'max:150', 'regex:/^[a-z0-9_.]+$/', Rule::unique('permissions', 'slug')->ignore($id)],
            'module' => [$required, 'string', 'max:100'],
            'action' => [$required, 'string', 'max:100'],
            'description' => ['nullable', 'string', 'max:2000'],
            'status' => ['sometimes', Rule::in(['active', 'inactive'])],
        ];
    }
}
