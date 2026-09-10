<?php

namespace App\Http\Controllers;

use App\Models\CompanySetting;
use App\Models\DiscountRule;
use App\Models\PaymentMethod;
use App\Models\PaymentTerm;
use App\Models\TaxRate;
use App\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class FinanceController extends Controller
{
    public function __construct(private readonly AuditService $audit) {}

    public function overview(Request $request): JsonResponse
    {
        $this->authorizeFinanceRead($request);

        $settings = CompanySetting::singleton();
        $defaultTax = TaxRate::query()->where('is_default', true)->where('status', 'active')->first();
        $defaultTerm = PaymentTerm::query()->find($settings->default_payment_term_id)
            ?? PaymentTerm::query()->where('is_default', true)->where('status', 'active')->first();
        $salesMax = DiscountRule::maxPercentForRole('sales');

        return response()->json([
            'summary' => [
                'defaultVat' => $defaultTax?->rate ?? $settings->default_vat,
                'defaultVatLabel' => $defaultTax?->name ?? ('TVA '.round(($settings->default_vat ?? 0.2) * 100).'%'),
                'currency' => $settings->currency ?? 'MAD',
                'currencySymbol' => $settings->currency_symbol ?? 'MAD',
                'maxDiscountSales' => $salesMax,
                'quotationValidity' => $settings->quotation_validity,
                'defaultPaymentTerm' => $defaultTerm?->name,
                'quotationPrefix' => $settings->quotation_prefix ?? 'DEV',
            ],
            'settings' => $this->settingsPayload($settings),
            'taxRates' => TaxRate::query()->orderByDesc('rate')->get()->map(fn (TaxRate $r) => [
                'id' => $r->id,
                'name' => $r->name,
                'rate' => $r->rate,
                'description' => $r->description,
                'isDefault' => $r->is_default,
                'status' => $r->status,
            ]),
            'paymentMethods' => PaymentMethod::query()->orderBy('sort_order')->orderBy('name')->get()->map(fn (PaymentMethod $m) => $this->methodPayload($m)),
            'paymentTerms' => PaymentTerm::query()->orderBy('sort_order')->orderBy('name')->get()->map(fn (PaymentTerm $t) => $this->termPayload($t)),
            'discountRules' => DiscountRule::query()->orderBy('type')->orderBy('name')->get()->map(fn (DiscountRule $d) => $this->discountPayload($d)),
            'companyLegal' => [
                'ice' => $settings->ice,
                'rc' => $settings->rc,
                'if_num' => $settings->if_num,
                'patente' => $settings->patente,
            ],
        ]);
    }

    public function updateSettings(Request $request): JsonResponse
    {
        $this->authorizeFinanceUpdate($request);

        $data = $request->validate([
            'currency' => ['sometimes', 'string', 'max:10'],
            'currencySymbol' => ['sometimes', 'string', 'max:10'],
            'currencyPosition' => ['sometimes', Rule::in(['before', 'after'])],
            'decimalPlaces' => ['sometimes', 'integer', 'between:0,4'],
            'decimalSeparator' => ['sometimes', 'string', 'max:4'],
            'thousandsSeparator' => ['sometimes', 'string', 'max:4'],
            'priceMode' => ['sometimes', Rule::in(['ht', 'ttc'])],
            'displayHt' => ['sometimes', 'boolean'],
            'displayVat' => ['sometimes', 'boolean'],
            'displayTtc' => ['sometimes', 'boolean'],
            'defaultPaymentTermId' => ['nullable', 'integer', 'exists:payment_terms,id'],
            'defaultPaymentMethodId' => ['nullable', 'integer', 'exists:payment_methods,id'],
            'defaultDiscount' => ['sometimes', 'numeric', 'between:0,1'],
            'quotationValidity' => ['sometimes', 'integer', 'between:1,365'],
            'quotationPrefix' => ['sometimes', 'string', 'max:20'],
            'quotationNumberPadding' => ['sometimes', 'integer', 'between:1,8'],
            'quotationStartNumber' => ['sometimes', 'integer', 'min:1'],
            'defaultDeliveryTerms' => ['nullable', 'string', 'max:500'],
            'defaultPaymentTerms' => ['nullable', 'string', 'max:500'],
            'deliveryIncludedDefault' => ['sometimes', 'boolean'],
            'defaultDeliveryFee' => ['sometimes', 'numeric', 'min:0'],
            'deliveryTaxable' => ['sometimes', 'boolean'],
            'roundingMode' => ['sometimes', Rule::in(['round', 'floor', 'ceil'])],
            'discountBeforeVat' => ['sometimes', 'boolean'],
            'defaultDepositPercentage' => ['sometimes', 'integer', 'between:0,100'],
        ]);

        $map = [
            'currencySymbol' => 'currency_symbol',
            'currencyPosition' => 'currency_position',
            'decimalPlaces' => 'decimal_places',
            'decimalSeparator' => 'decimal_separator',
            'thousandsSeparator' => 'thousands_separator',
            'priceMode' => 'price_mode',
            'displayHt' => 'display_ht',
            'displayVat' => 'display_vat',
            'displayTtc' => 'display_ttc',
            'defaultPaymentTermId' => 'default_payment_term_id',
            'defaultPaymentMethodId' => 'default_payment_method_id',
            'defaultDiscount' => 'default_discount',
            'quotationValidity' => 'quotation_validity',
            'quotationPrefix' => 'quotation_prefix',
            'quotationNumberPadding' => 'quotation_number_padding',
            'quotationStartNumber' => 'quotation_start_number',
            'defaultDeliveryTerms' => 'default_delivery_terms',
            'defaultPaymentTerms' => 'default_payment_terms',
            'deliveryIncludedDefault' => 'delivery_included_default',
            'defaultDeliveryFee' => 'default_delivery_fee',
            'deliveryTaxable' => 'delivery_taxable',
            'roundingMode' => 'rounding_mode',
            'discountBeforeVat' => 'discount_before_vat',
            'defaultDepositPercentage' => 'default_deposit_percentage',
        ];

        $values = [];
        foreach ($data as $key => $value) {
            $values[$map[$key] ?? $key] = $value;
        }

        $settings = CompanySetting::singleton();
        $settings->update($values);
        $this->audit->record($request, 'Modification configuration Finance', 'Finance', '1', 'Paramètres financiers');

        return response()->json([
            'settings' => $this->settingsPayload($settings->refresh()),
        ]);
    }

    // ── Payment methods ──────────────────────────────────────────

    public function storePaymentMethod(Request $request): JsonResponse
    {
        $this->authorizeFinanceUpdate($request);
        $data = $this->validateMethod($request);
        $method = DB::transaction(function () use ($data, $request) {
            if ($data['is_default'] ?? false) {
                PaymentMethod::query()->update(['is_default' => false]);
            }
            $method = PaymentMethod::query()->create($data);
            $this->audit->record($request, 'Création mode de paiement', 'Finance', (string) $method->id, $method->name);

            return $method;
        });

        return response()->json($this->methodPayload($method), 201);
    }

    public function updatePaymentMethod(Request $request, PaymentMethod $paymentMethod): JsonResponse
    {
        $this->authorizeFinanceUpdate($request);
        $data = $this->validateMethod($request, false);
        DB::transaction(function () use ($data, $paymentMethod, $request): void {
            if ($data['is_default'] ?? false) {
                PaymentMethod::query()->where('id', '!=', $paymentMethod->id)->update(['is_default' => false]);
                $data['is_default'] = true;
            }
            $paymentMethod->update($data);
            $this->audit->record($request, 'Modification mode de paiement', 'Finance', (string) $paymentMethod->id, $paymentMethod->name);
        });

        return response()->json($this->methodPayload($paymentMethod->refresh()));
    }

    public function destroyPaymentMethod(Request $request, PaymentMethod $paymentMethod): JsonResponse
    {
        $this->authorizeFinanceUpdate($request);
        if ($paymentMethod->is_default) {
            return response()->json(['error' => 'Le mode de paiement par défaut ne peut pas être supprimé.'], 409);
        }
        $id = $paymentMethod->id;
        $label = $paymentMethod->name;
        $paymentMethod->delete();
        $this->audit->record($request, 'Suppression mode de paiement', 'Finance', (string) $id, $label);

        return response()->json(['success' => true, 'deletedId' => $id]);
    }

    // ── Payment terms ────────────────────────────────────────────

    public function storePaymentTerm(Request $request): JsonResponse
    {
        $this->authorizeFinanceUpdate($request);
        $data = $this->validateTerm($request);
        $term = DB::transaction(function () use ($data, $request) {
            if ($data['is_default'] ?? false) {
                PaymentTerm::query()->update(['is_default' => false]);
            }
            $term = PaymentTerm::query()->create($data);
            $this->syncDefaultTermLabel($term);
            $this->audit->record($request, 'Création conditions de paiement', 'Finance', (string) $term->id, $term->name);

            return $term;
        });

        return response()->json($this->termPayload($term), 201);
    }

    public function updatePaymentTerm(Request $request, PaymentTerm $paymentTerm): JsonResponse
    {
        $this->authorizeFinanceUpdate($request);
        $data = $this->validateTerm($request, false);
        DB::transaction(function () use ($data, $paymentTerm, $request): void {
            if ($data['is_default'] ?? false) {
                PaymentTerm::query()->where('id', '!=', $paymentTerm->id)->update(['is_default' => false]);
                $data['is_default'] = true;
            }
            $paymentTerm->update($data);
            if ($paymentTerm->fresh()->is_default) {
                $this->syncDefaultTermLabel($paymentTerm->fresh());
            }
            $this->audit->record($request, 'Modification conditions de paiement', 'Finance', (string) $paymentTerm->id, $paymentTerm->name);
        });

        return response()->json($this->termPayload($paymentTerm->refresh()));
    }

    public function destroyPaymentTerm(Request $request, PaymentTerm $paymentTerm): JsonResponse
    {
        $this->authorizeFinanceUpdate($request);
        if ($paymentTerm->is_default) {
            return response()->json(['error' => 'Les conditions par défaut ne peuvent pas être supprimées.'], 409);
        }
        $id = $paymentTerm->id;
        $label = $paymentTerm->name;
        $paymentTerm->delete();
        $this->audit->record($request, 'Suppression conditions de paiement', 'Finance', (string) $id, $label);

        return response()->json(['success' => true, 'deletedId' => $id]);
    }

    // ── Discount rules ───────────────────────────────────────────

    public function storeDiscountRule(Request $request): JsonResponse
    {
        $this->authorizeFinanceUpdate($request);
        $data = $this->validateDiscount($request);
        $rule = DB::transaction(function () use ($data, $request) {
            if (($data['type'] ?? '') === 'role_max' && ! empty($data['role_slug'])) {
                DiscountRule::query()
                    ->where('type', 'role_max')
                    ->where('role_slug', $data['role_slug'])
                    ->delete();
            }
            if ($data['is_default'] ?? false) {
                DiscountRule::query()->where('type', '!=', 'role_max')->update(['is_default' => false]);
            }
            $rule = DiscountRule::query()->create($data);
            $this->audit->record($request, 'Création règle de remise', 'Finance', (string) $rule->id, $rule->name);

            return $rule;
        });

        return response()->json($this->discountPayload($rule), 201);
    }

    public function updateDiscountRule(Request $request, DiscountRule $discountRule): JsonResponse
    {
        $this->authorizeFinanceUpdate($request);
        $data = $this->validateDiscount($request, false);
        DB::transaction(function () use ($data, $discountRule, $request): void {
            if ($data['is_default'] ?? false) {
                DiscountRule::query()
                    ->where('type', '!=', 'role_max')
                    ->where('id', '!=', $discountRule->id)
                    ->update(['is_default' => false]);
                $data['is_default'] = true;
            }
            $discountRule->update($data);
            $this->audit->record($request, 'Modification règle de remise', 'Finance', (string) $discountRule->id, $discountRule->name);
        });

        return response()->json($this->discountPayload($discountRule->refresh()));
    }

    public function destroyDiscountRule(Request $request, DiscountRule $discountRule): JsonResponse
    {
        $this->authorizeFinanceUpdate($request);
        $id = $discountRule->id;
        $label = $discountRule->name;
        $discountRule->delete();
        $this->audit->record($request, 'Suppression rule de remise', 'Finance', (string) $id, $label);

        return response()->json(['success' => true, 'deletedId' => $id]);
    }

    // ── Helpers ──────────────────────────────────────────────────

    private function authorizeFinanceRead(Request $request): void
    {
        $user = $request->user();
        abort_unless(
            $user->hasPermission('finance.read')
            || $user->hasPermission('tax_rates.read')
            || $user->hasPermission('settings.read'),
            403
        );
    }

    private function authorizeFinanceUpdate(Request $request): void
    {
        $user = $request->user();
        abort_unless(
            $user->hasPermission('finance.update')
            || $user->hasPermission('tax_rates.update')
            || $user->hasPermission('settings.update'),
            403
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function validateMethod(Request $request, bool $creating = true): array
    {
        $required = $creating ? 'required' : 'sometimes';
        $data = $request->validate([
            'name' => [$required, 'string', 'max:100'],
            'code' => [$required, 'string', 'max:50', Rule::unique('payment_methods', 'code')->ignore($request->route('payment_method'))],
            'description' => ['nullable', 'string', 'max:500'],
            'isDefault' => ['sometimes', 'boolean'],
            'status' => ['sometimes', Rule::in(['active', 'inactive'])],
            'sortOrder' => ['sometimes', 'integer', 'min:0'],
        ]);

        return $this->mapAttrs($data, ['isDefault' => 'is_default', 'sortOrder' => 'sort_order']);
    }

    /**
     * @return array<string, mixed>
     */
    private function validateTerm(Request $request, bool $creating = true): array
    {
        $required = $creating ? 'required' : 'sometimes';
        $data = $request->validate([
            'name' => [$required, 'string', 'max:100'],
            'code' => [$required, 'string', 'max:50', Rule::unique('payment_terms', 'code')->ignore($request->route('payment_term'))],
            'description' => ['nullable', 'string', 'max:500'],
            'installments' => [$required, 'array', 'min:1'],
            'installments.*.percent' => ['required', 'numeric', 'between:0,100'],
            'installments.*.label' => ['required', 'string', 'max:120'],
            'installments.*.timing' => ['nullable', 'string', 'max:50'],
            'isDefault' => ['sometimes', 'boolean'],
            'status' => ['sometimes', Rule::in(['active', 'inactive'])],
            'sortOrder' => ['sometimes', 'integer', 'min:0'],
        ]);

        return $this->mapAttrs($data, ['isDefault' => 'is_default', 'sortOrder' => 'sort_order']);
    }

    /**
     * @return array<string, mixed>
     */
    private function validateDiscount(Request $request, bool $creating = true): array
    {
        $required = $creating ? 'required' : 'sometimes';
        $data = $request->validate([
            'name' => [$required, 'string', 'max:100'],
            'type' => [$required, Rule::in(['percent', 'fixed', 'role_max'])],
            'value' => [$required, 'numeric', 'min:0'],
            'roleSlug' => ['nullable', 'string', 'max:50'],
            'description' => ['nullable', 'string', 'max:500'],
            'isDefault' => ['sometimes', 'boolean'],
            'status' => ['sometimes', Rule::in(['active', 'inactive'])],
        ]);

        $mapped = $this->mapAttrs($data, ['roleSlug' => 'role_slug', 'isDefault' => 'is_default']);
        if (($mapped['type'] ?? '') === 'percent' || ($mapped['type'] ?? '') === 'role_max') {
            // Accept either 0.05 or 5 — normalize percentages > 1 as percent points
            if (isset($mapped['value']) && (float) $mapped['value'] > 1) {
                $mapped['value'] = round(((float) $mapped['value']) / 100, 4);
            }
        }

        return $mapped;
    }

    /**
     * @param  array<string, mixed>  $input
     * @param  array<string, string>  $map
     * @return array<string, mixed>
     */
    private function mapAttrs(array $input, array $map): array
    {
        $data = [];
        foreach ($input as $key => $value) {
            $data[$map[$key] ?? $key] = $value;
        }

        return $data;
    }

    private function syncDefaultTermLabel(PaymentTerm $term): void
    {
        if (! $term->is_default) {
            return;
        }
        CompanySetting::query()->whereKey(1)->update([
            'default_payment_term_id' => $term->id,
            'default_payment_terms' => $term->description ?: $term->name,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function settingsPayload(CompanySetting $s): array
    {
        return [
            'currency' => $s->currency ?? 'MAD',
            'currencySymbol' => $s->currency_symbol ?? 'MAD',
            'currencyPosition' => $s->currency_position ?? 'after',
            'decimalPlaces' => (int) ($s->decimal_places ?? 2),
            'decimalSeparator' => $s->decimal_separator ?? ',',
            'thousandsSeparator' => $s->thousands_separator ?? ' ',
            'priceMode' => $s->price_mode ?? 'ht',
            'displayHt' => (bool) ($s->display_ht ?? true),
            'displayVat' => (bool) ($s->display_vat ?? true),
            'displayTtc' => (bool) ($s->display_ttc ?? true),
            'defaultPaymentTermId' => $s->default_payment_term_id,
            'defaultPaymentMethodId' => $s->default_payment_method_id,
            'defaultDiscount' => (float) ($s->default_discount ?? 0),
            'quotationValidity' => (int) $s->quotation_validity,
            'quotationPrefix' => $s->quotation_prefix ?? 'DEV',
            'quotationNumberPadding' => (int) ($s->quotation_number_padding ?? 4),
            'quotationStartNumber' => (int) ($s->quotation_start_number ?? 1),
            'defaultDeliveryTerms' => $s->default_delivery_terms,
            'defaultPaymentTerms' => $s->default_payment_terms,
            'deliveryIncludedDefault' => (bool) ($s->delivery_included_default ?? false),
            'defaultDeliveryFee' => (float) ($s->default_delivery_fee ?? 0),
            'deliveryTaxable' => (bool) ($s->delivery_taxable ?? true),
            'roundingMode' => $s->rounding_mode ?? 'round',
            'discountBeforeVat' => (bool) ($s->discount_before_vat ?? true),
            'defaultDepositPercentage' => (int) ($s->default_deposit_percentage ?? 50),
            'defaultVat' => (float) $s->default_vat,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function methodPayload(PaymentMethod $m): array
    {
        return [
            'id' => $m->id,
            'name' => $m->name,
            'code' => $m->code,
            'description' => $m->description,
            'isDefault' => $m->is_default,
            'status' => $m->status,
            'sortOrder' => $m->sort_order,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function termPayload(PaymentTerm $t): array
    {
        return [
            'id' => $t->id,
            'name' => $t->name,
            'code' => $t->code,
            'description' => $t->description,
            'installments' => $t->installments ?? [],
            'isDefault' => $t->is_default,
            'status' => $t->status,
            'sortOrder' => $t->sort_order,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function discountPayload(DiscountRule $d): array
    {
        return [
            'id' => $d->id,
            'name' => $d->name,
            'type' => $d->type,
            'value' => $d->value,
            'roleSlug' => $d->role_slug,
            'description' => $d->description,
            'isDefault' => $d->is_default,
            'status' => $d->status,
        ];
    }
}
