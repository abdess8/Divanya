<?php

namespace App\Http\Controllers;

use App\Http\Requests\SettingsRequest;
use App\Http\Resources\CompanySettingResource;
use App\Models\CompanySetting;
use App\Services\AuditService;
use App\Services\SettingsImageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Schema;

class SettingsController extends Controller
{
    public function __construct(
        private readonly AuditService $audit,
        private readonly SettingsImageService $images,
    ) {}

    public function show(): JsonResponse
    {
        return response()->json((new CompanySettingResource(CompanySetting::singleton()))->resolve());
    }

    public function update(SettingsRequest $request): JsonResponse
    {
        $input = $request->validated();
        foreach (['logoUrl' => 'logo', 'showroomImage' => 'showroom', 'faviconUrl' => 'favicon'] as $field => $kind) {
            if (isset($input[$field])) {
                $input[$field] = $this->images->store($input[$field], $kind);
            }
        }
        $map = [
            'legalName' => 'legal_name', 'country' => 'country', 'currency' => 'currency',
            'currencySymbol' => 'currency_symbol', 'timezone' => 'timezone', 'locale' => 'locale',
            'dateFormat' => 'date_format', 'quotationPrefix' => 'quotation_prefix',
            'primaryColor' => 'primary_color', 'secondaryColor' => 'secondary_color',
            'accentColor' => 'accent_color', 'backgroundColor' => 'background_color',
            'faviconUrl' => 'favicon_url',
            'companyName' => 'company_name', 'logoUrl' => 'logo_url', 'if_num' => 'if_num',
            'defaultVat' => 'default_vat', 'quotationValidity' => 'quotation_validity',
            'defaultQuotationMode' => 'default_quotation_mode', 'paymentConditions' => 'payment_conditions',
            'deliveryConditions' => 'delivery_conditions', 'presentationText' => 'presentation_text',
            'defaultFooter' => 'default_footer', 'showroomImage' => 'showroom_image',
            'instagramUrl' => 'instagram_url', 'facebookUrl' => 'facebook_url',
            'googleMapsUrl' => 'google_maps_url', 'whatsappNumber' => 'whatsapp_number',
            'whatsappNumber2' => 'whatsapp_number_2', 'defaultDepositPercentage' => 'default_deposit_percentage',
            'defaultDeliveryTerms' => 'default_delivery_terms', 'defaultPaymentTerms' => 'default_payment_terms',
            'bankName' => 'bank_name', 'bankRib' => 'bank_rib', 'bankIban' => 'bank_iban', 'bankSwift' => 'bank_swift',
        ];
        $values = [];
        foreach ($input as $key => $value) {
            $values[$map[$key] ?? $key] = $value;
        }
        // Tant que la migration RIB n'a pas tourné sur le serveur, on ignore ces champs (pas d'erreur SQL).
        if (! Schema::hasColumn('company_settings', 'bank_rib')) {
            unset($values['bank_name'], $values['bank_rib'], $values['bank_iban'], $values['bank_swift']);
        }
        $settings = CompanySetting::singleton();
        $settings->update($values);
        $this->audit->record($request, 'Mise à jour paramètres société', 'Paramètres', 'Config', $settings->company_name);

        return response()->json((new CompanySettingResource($settings->refresh()))->resolve());
    }
}
