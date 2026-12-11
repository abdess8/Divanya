<?php

namespace App\Http\Requests;

class SettingsRequest extends CrmFormRequest
{
    public function rules(): array
    {
        return [
            'companyName' => ['sometimes', 'string', 'max:255'],
            'legalName' => ['nullable', 'string', 'max:255'],
            'subtitle' => ['sometimes', 'string', 'max:255'],
            'logoUrl' => ['nullable', 'string', 'max:8000000'],
            'faviconUrl' => ['nullable', 'string', 'max:8000000'],
            'address' => ['sometimes', 'string', 'max:2000'],
            'showroom' => ['sometimes', 'string', 'max:255'],
            'city' => ['sometimes', 'string', 'max:100'],
            'country' => ['sometimes', 'string', 'max:100'],
            'phone' => ['sometimes', 'string', 'max:50'],
            'email' => ['sometimes', 'email', 'max:255'],
            'website' => ['sometimes', 'string', 'max:255'],
            'ice' => ['sometimes', 'string', 'max:100'],
            'if_num' => ['sometimes', 'string', 'max:100'],
            'rc' => ['sometimes', 'string', 'max:100'],
            'patente' => ['sometimes', 'string', 'max:100'],
            'bankName' => ['sometimes', 'nullable', 'string', 'max:100'],
            'bankRib' => ['sometimes', 'nullable', 'string', 'max:100'],
            'bankIban' => ['sometimes', 'nullable', 'string', 'max:100'],
            'bankSwift' => ['sometimes', 'nullable', 'string', 'max:50'],
            'currency' => ['sometimes', 'string', 'max:10'],
            'currencySymbol' => ['sometimes', 'string', 'max:10'],
            'timezone' => ['sometimes', 'string', 'max:100'],
            'locale' => ['sometimes', 'string', 'max:10'],
            'dateFormat' => ['sometimes', 'string', 'max:20'],
            'quotationPrefix' => ['sometimes', 'string', 'max:10'],
            'primaryColor' => ['sometimes', 'string', 'max:20'],
            'secondaryColor' => ['sometimes', 'string', 'max:20'],
            'accentColor' => ['sometimes', 'string', 'max:20'],
            'backgroundColor' => ['sometimes', 'string', 'max:20'],
            'defaultVat' => ['sometimes', 'numeric', 'between:0,1'],
            'quotationValidity' => ['sometimes', 'integer', 'between:1,365'],
            'defaultQuotationMode' => ['nullable', 'string', 'max:50'],
            'paymentConditions' => ['sometimes', 'string', 'max:10000'],
            'deliveryConditions' => ['sometimes', 'string', 'max:10000'],
            'presentationText' => ['sometimes', 'string', 'max:10000'],
            'defaultFooter' => ['sometimes', 'string', 'max:10000'],
            'showroomImage' => ['nullable', 'string', 'max:8000000'],
            'instagramUrl' => ['nullable', 'url:http,https', 'max:2000'],
            'facebookUrl' => ['nullable', 'url:http,https', 'max:2000'],
            'googleMapsUrl' => ['nullable', 'url:http,https', 'max:2000'],
            'whatsappNumber' => ['nullable', 'string', 'max:50'],
            'whatsappNumber2' => ['nullable', 'string', 'max:50'],
            'defaultDepositPercentage' => ['nullable', 'integer', 'between:0,100'],
            'defaultDeliveryTerms' => ['nullable', 'string', 'max:255'],
            'defaultPaymentTerms' => ['nullable', 'string', 'max:255'],
        ];
    }
}
