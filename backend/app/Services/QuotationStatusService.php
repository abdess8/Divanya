<?php

namespace App\Services;

use App\Models\Quotation;
use App\Support\QuotationStatus;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\HttpKernel\Exception\HttpException;

class QuotationStatusService
{
    /**
     * Apply an internal CRM status change with transition validation.
     */
    public function transition(Quotation $quotation, string $to, bool $forceSame = true): Quotation
    {
        $from = (string) $quotation->status;

        if ($forceSame && $from === $to) {
            return $quotation;
        }

        if (! QuotationStatus::canTransition($from, $to)) {
            throw ValidationException::withMessages([
                'status' => "Transition de statut interdite : {$from} → {$to}.",
            ]);
        }

        $quotation->update(['status' => $to]);

        return $quotation->refresh();
    }

    /**
     * Mark a draft as sent after a successful share initiation (WhatsApp / public link prep).
     */
    public function markSent(Quotation $quotation): Quotation
    {
        if ($quotation->status === QuotationStatus::BROUILLON) {
            $quotation->update(['status' => QuotationStatus::ENVOYE]);
        }

        return $quotation->refresh();
    }

    /**
     * Client accept via public token — race-safe.
     *
     * @return array{quotation: Quotation, clientStatus: string}
     */
    public function acceptPublic(Quotation $quotation, Request $request): array
    {
        return DB::transaction(function () use ($quotation, $request): array {
            /** @var Quotation $locked */
            $locked = Quotation::query()->whereKey($quotation->id)->lockForUpdate()->firstOrFail();

            $this->assertClientActionable($locked);

            $locked->update([
                'status' => QuotationStatus::ACCEPTE,
                'accepted_at' => now(),
                'rejected_at' => null,
                'rejection_reason' => null,
                'client_action_ip' => $request->ip(),
                'client_action_user_agent' => substr((string) $request->userAgent(), 0, 500),
            ]);

            return [
                'quotation' => $locked->fresh(['customer', 'items']),
                'clientStatus' => 'accepted',
            ];
        }, 3);
    }

    /**
     * Client reject via public token — race-safe.
     *
     * @return array{quotation: Quotation, clientStatus: string}
     */
    public function rejectPublic(Quotation $quotation, Request $request, ?string $reason = null): array
    {
        return DB::transaction(function () use ($quotation, $request, $reason): array {
            /** @var Quotation $locked */
            $locked = Quotation::query()->whereKey($quotation->id)->lockForUpdate()->firstOrFail();

            $this->assertClientActionable($locked);

            $locked->update([
                'status' => QuotationStatus::REFUSE,
                'rejected_at' => now(),
                'rejection_reason' => $reason,
                'accepted_at' => null,
                'client_action_ip' => $request->ip(),
                'client_action_user_agent' => substr((string) $request->userAgent(), 0, 500),
            ]);

            return [
                'quotation' => $locked->fresh(['customer', 'items']),
                'clientStatus' => 'rejected',
            ];
        }, 3);
    }

    /**
     * @throws ConflictHttpException|HttpException|ValidationException
     */
    private function assertClientActionable(Quotation $quotation): void
    {
        if ($quotation->status === QuotationStatus::ACCEPTE || $quotation->accepted_at) {
            throw new ConflictHttpException('Devis accepté');
        }

        if ($quotation->status === QuotationStatus::REFUSE || $quotation->rejected_at) {
            throw new ConflictHttpException('Devis refusé');
        }

        if ($quotation->isExpired()) {
            if ($quotation->status !== QuotationStatus::EXPIRE) {
                $quotation->update(['status' => QuotationStatus::EXPIRE]);
            }

            throw new HttpException(422, 'Devis expiré');
        }

        // Client may only decide while the quote is still in a send/negotiation path.
        if (! in_array($quotation->status, [QuotationStatus::ENVOYE, QuotationStatus::NEGOCIATION], true)) {
            throw ValidationException::withMessages([
                'status' => 'Ce devis ne peut plus être accepté ou refusé.',
            ]);
        }
    }
}
