<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CompanySettingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'companyName' => $this->company_name,
            'legalName' => $this->whenNotNull($this->legal_name),
            'subtitle' => $this->subtitle,
            'logoUrl' => $this->whenNotNull($this->logo_url),
            'address' => $this->address,
            'showroom' => $this->showroom,
            'city' => $this->city,
            'country' => $this->country,
            'phone' => $this->phone,
            'email' => $this->email,
            'website' => $this->website,
            'ice' => $this->ice,
            'if_num' => $this->if_num,
            'rc' => $this->rc,
            'patente' => $this->patente,
            'bankName' => $this->bank_name,
            'bankRib' => $this->bank_rib,
            'bankIban' => $this->bank_iban,
            'bankSwift' => $this->bank_swift,
            'currency' => $this->currency,
            'currencySymbol' => $this->currency_symbol,
            'timezone' => $this->timezone,
            'locale' => $this->locale,
            'dateFormat' => $this->date_format,
            'quotationPrefix' => $this->quotation_prefix,
            'primaryColor' => $this->primary_color,
            'secondaryColor' => $this->secondary_color,
            'accentColor' => $this->accent_color,
            'backgroundColor' => $this->background_color,
            'faviconUrl' => $this->whenNotNull($this->favicon_url),
            'defaultVat' => $this->default_vat,
            'quotationValidity' => $this->quotation_validity,
            'defaultQuotationMode' => $this->whenNotNull($this->default_quotation_mode),
            'paymentConditions' => $this->payment_conditions,
            'deliveryConditions' => $this->delivery_conditions,
            'presentationText' => $this->presentation_text,
            'defaultFooter' => $this->default_footer,
            'showroomImage' => $this->whenNotNull($this->showroom_image),
            'instagramUrl' => $this->whenNotNull($this->instagram_url),
            'facebookUrl' => $this->whenNotNull($this->facebook_url),
            'googleMapsUrl' => $this->whenNotNull($this->google_maps_url),
            'whatsappNumber' => $this->whenNotNull($this->whatsapp_number),
            'whatsappNumber2' => $this->whenNotNull($this->whatsapp_number_2),
            'defaultDepositPercentage' => $this->whenNotNull($this->default_deposit_percentage),
            'defaultDeliveryTerms' => $this->whenNotNull($this->default_delivery_terms),
            'defaultPaymentTerms' => $this->whenNotNull($this->default_payment_terms),
        ];
    }
}
