<?php

namespace App\Http\Requests;

class ProductImportParseRequest extends CrmFormRequest
{
    public function rules(): array
    {
        return [
            'file' => ['required', 'file', 'max:25600'],
        ];
    }

    public function messages(): array
    {
        return [
            'file.required' => 'Veuillez sélectionner un fichier.',
            'file.file' => 'Le téléversement est invalide.',
            'file.max' => 'Le fichier dépasse la taille maximale de 25 Mo.',
        ];
    }
}
