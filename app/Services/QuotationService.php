<?php

namespace App\Services;

use App\Models\CompanySetting;
use App\Models\Quotation;
use App\Models\User;
use App\Support\QuotationStatus;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class QuotationService
{
    public function create(array $input, User $actor): Quotation
    {
        return DB::transaction(function () use ($input, $actor): Quotation {
            $settings = CompanySetting::singleton();
            $totals = $this->computeTotals($input, $settings);
            $quotation = Quotation::query()->create(array_merge(
                $this->quotationValues(
                    $input,
                    $settings,
                    $actor,
                    $input['quotationNumber'] ?? $this->nextNumber($settings),
                    $totals,
                ),
                [
                    'id' => 'quot-'.Str::lower((string) Str::ulid()),
                    'public_token' => $this->token(),
                    'public_link_enabled' => true,
                    'status' => QuotationStatus::BROUILLON,
                    'created_by' => $actor->id,
                    'updated_by' => $actor->id,
                ],
            ));
            $this->replaceItems($quotation, $input['items'], $totals['items']);

            return $quotation->refresh();
        }, 3);
    }

    public function update(Quotation $quotation, array $input, User $actor): Quotation
    {
        return DB::transaction(function () use ($quotation, $input, $actor): Quotation {
            if (array_key_exists('status', $input) && $input['status'] !== null) {
                $to = (string) $input['status'];
                $from = (string) $quotation->status;
                if ($from !== $to && ! QuotationStatus::canTransition($from, $to)) {
                    throw ValidationException::withMessages([
                        'status' => "Transition de statut interdite : {$from} → {$to}.",
                    ]);
                }
            }

            $settings = CompanySetting::singleton();
            $items = $input['items'] ?? $quotation->items->map(fn ($item) => [
                'id' => $item->id, 'productId' => $item->product_id, 'reference' => $item->reference,
                'title' => $item->title, 'description' => $item->description, 'image' => $item->image,
                'unit' => $item->unit, 'dimensions' => $item->dimensions,
                'unitPriceHT' => $item->unit_price_ht,
                'unitPriceTTC' => $item->unit_price_ttc,
                'discountPercent' => $item->discount_percent,
                'finalPriceTTC' => $item->final_price_ttc,
                'quantity' => $item->quantity,
            ])->all();
            $merged = [
                'customerId' => $quotation->customer_id, 'commercialId' => $quotation->commercial_id,
                'opportunityId' => $quotation->opportunity_id, 'projectTitle' => $quotation->project_title,
                'deliveryLocation' => $quotation->delivery_location, 'date' => $quotation->date,
                'validityDays' => $quotation->validity_days, 'status' => $quotation->status,
                'visualMode' => $quotation->visual_mode, 'deliveryFee' => $quotation->delivery_fee,
                'deliveryIncluded' => $quotation->delivery_included, 'depositPercentage' => $quotation->deposit_percentage,
                'vatRate' => $quotation->vat_rate, 'notes' => $quotation->notes,
                'deliveryDelay' => $quotation->delivery_delay, 'paymentTerms' => $quotation->payment_terms,
                'items' => $items,
            ];
            $merged = array_replace($merged, $input);
            $totals = $this->computeTotals($merged, $settings);
            $quotation->update($this->quotationValues(
                $merged,
                $settings,
                $actor,
                $input['quotationNumber'] ?? $quotation->quotation_number,
                $totals,
            ) + ['updated_by' => $actor->id]);
            if (array_key_exists('items', $input)) {
                $this->replaceItems($quotation, $items, $totals['items']);
            }

            return $quotation->refresh();
        }, 3);
    }

    public function duplicate(Quotation $source): Quotation
    {
        return DB::transaction(function () use ($source): Quotation {
            $copy = $source->replicate([
                'id',
                'quotation_number',
                'public_token',
                'viewed_at',
                'accepted_at',
                'rejected_at',
                'rejection_reason',
                'client_action_ip',
                'client_action_user_agent',
            ]);
            $copy->id = 'quot-'.Str::lower((string) Str::ulid());
            $copy->quotation_number = $this->nextNumber();
            $copy->status = QuotationStatus::BROUILLON;
            $copy->public_token = $this->token();
            $copy->public_link_enabled = true;
            $copy->viewed_at = null;
            $copy->accepted_at = null;
            $copy->rejected_at = null;
            $copy->rejection_reason = null;
            $copy->client_action_ip = null;
            $copy->client_action_user_agent = null;
            $copy->save();

            foreach ($source->items as $item) {
                $newItem = $item->replicate(['id', 'quotation_id']);
                $newItem->id = 'qitem-'.Str::lower((string) Str::ulid());
                $copy->items()->save($newItem);
            }

            return $copy->refresh();
        }, 3);
    }

    /**
     * @return array{
     *     items: array<int, array<string, float|int>>,
     *     productsTotalTTC: float,
     *     deliveryTTC: float,
     *     vatAmount: float,
     *     totalHT: float,
     *     totalTTC: float
     * }
     */
    private function computeTotals(array $input, CompanySetting $settings): array
    {
        $vatRate = (float) ($input['vatRate'] ?? $settings->default_vat);
        $deliveryIncluded = (bool) ($input['deliveryIncluded'] ?? false);
        $deliveryFee = (float) ($input['deliveryFee'] ?? 0);

        return QuotationPricing::calculateTotals(
            $input['items'] ?? [],
            $vatRate,
            $deliveryFee,
            $deliveryIncluded,
        );
    }

    /**
     * @param  array{
     *     items: array<int, array<string, float|int>>,
     *     productsTotalTTC: float,
     *     deliveryTTC: float,
     *     vatAmount: float,
     *     totalHT: float,
     *     totalTTC: float
     * }  $totals
     */
    private function quotationValues(
        array $input,
        CompanySetting $settings,
        User $actor,
        string $number,
        array $totals,
    ): array {
        $vatRate = (float) ($input['vatRate'] ?? $settings->default_vat);
        $deliveryFee = QuotationPricing::roundMoney((float) ($input['deliveryFee'] ?? 0));

        return [
            'quotation_number' => $number,
            'customer_id' => $input['customerId'],
            'commercial_id' => Access::assignedUserId($actor, 'quotations', $input['commercialId'] ?? null),
            'opportunity_id' => $input['opportunityId'] ?? null,
            'project_title' => $input['projectTitle'] ?? "Projet d'Aménagement",
            'delivery_location' => $input['deliveryLocation'] ?? 'Casablanca, Maroc',
            'date' => $input['date'] ?? now()->locale('fr')->translatedFormat('j F Y'),
            'validity_days' => $input['validityDays'] ?? $settings->quotation_validity,
            'status' => $input['status'] ?? QuotationStatus::BROUILLON,
            'visual_mode' => $input['visualMode'] ?? $settings->default_quotation_mode ?? 'luxury',
            'delivery_fee' => $deliveryFee,
            'delivery_included' => (bool) ($input['deliveryIncluded'] ?? false),
            'deposit_percentage' => $input['depositPercentage'] ?? $settings->default_deposit_percentage ?? 50,
            // Global discount retired for new/edited quotes — kept as zeros for schema compatibility.
            'discount_percent' => 0,
            'discount_amount' => 0,
            'total_ht' => $totals['totalHT'],
            'vat_rate' => $vatRate,
            'vat_amount' => $totals['vatAmount'],
            'total_ttc' => $totals['totalTTC'],
            'notes' => $input['notes'] ?? $settings->delivery_conditions,
            'delivery_delay' => $input['deliveryDelay'] ?? $settings->default_delivery_terms ?? $settings->delivery_conditions,
            'payment_terms' => $input['paymentTerms'] ?? $settings->default_payment_terms ?? $settings->payment_conditions,
        ];
    }

    /**
     * @param  array<int, array<string, mixed>>  $items
     * @param  array<int, array<string, float|int>>  $calculatedItems
     */
    private function replaceItems(Quotation $quotation, array $items, array $calculatedItems): void
    {
        $quotation->items()->delete();
        foreach ($items as $index => $item) {
            $calc = $calculatedItems[$index];
            $quotation->items()->create([
                'id' => 'qitem-'.Str::lower((string) Str::ulid()),
                'product_id' => $item['productId'] ?? null,
                'reference' => $item['reference'],
                'title' => $item['title'],
                'description' => $item['description'] ?? '',
                'image' => $item['image'] ?? '',
                'unit' => $item['unit'],
                'dimensions' => $item['dimensions'] ?? null,
                'unit_price_ht' => $calc['unitPriceHT'],
                'unit_price_ttc' => $calc['unitPriceTTC'],
                'quantity' => $calc['quantity'],
                'discount_percent' => $calc['discountPercent'],
                'final_price_ttc' => $calc['finalPriceTTC'],
                'total_ht' => $calc['totalHT'],
            ]);
        }
    }

    private function nextNumber(?CompanySetting $settings = null): string
    {
        $settings ??= CompanySetting::singleton();
        $prefix = $settings->quotation_prefix ?: 'DEV';
        $year = now()->year;
        $numbers = Quotation::query()
            ->where('quotation_number', 'like', "{$prefix}-{$year}-%")
            ->lockForUpdate()
            ->pluck('quotation_number');
        $next = $numbers->map(fn (string $number): int => (int) Str::afterLast($number, '-'))->max() + 1;

        return sprintf('%s-%d-%04d', $prefix, $year, max(1, $next));
    }

    private function token(): string
    {
        do {
            $token = bin2hex(random_bytes(32));
        } while (Quotation::query()->where('public_token', $token)->exists());

        return $token;
    }
}
