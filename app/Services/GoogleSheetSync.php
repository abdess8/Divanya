<?php

namespace App\Services;

use App\Models\Quotation;
use App\Support\QuotationStatus;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Envoie chaque devis vers le Google Sheet « Demandes de devis » (Apps Script web app)
 * juste après la réponse HTTP, pour que le Sheet suive le tableau de bord sans attendre
 * la synchro WordPress (15 min). Les devis venant du site gardent leur réf. DV-… et ne
 * font que mettre à jour leur ligne ; les devis créés ici ont leur propre ligne (réf. = N° devis).
 */
class GoogleSheetSync
{
    /** @var array<string, true> */
    private static array $pending = [];

    private static ?object $app = null;

    public static function enabled(): bool
    {
        return (string) config('services.gsheet.url') !== '' && (string) config('services.gsheet.token') !== '';
    }

    /** Programme l'envoi d'un devis après la réponse (une seule fois par requête). */
    public static function schedule(string $quotationId): void
    {
        if (self::$app !== app()) {
            self::$app = app();
            self::$pending = [];
        }
        if (! self::enabled() || isset(self::$pending[$quotationId])) {
            return;
        }
        $first = self::$pending === [];
        self::$pending[$quotationId] = true;
        if ($first) {
            app()->terminating(function (): void {
                $ids = array_keys(self::$pending);
                self::$pending = [];
                foreach ($ids as $id) {
                    $q = Quotation::query()->with(['customer', 'commercial', 'items'])->find($id);
                    if ($q) {
                        app(self::class)->push($q);
                    }
                }
            });
        }
    }

    public function push(Quotation $quotation): bool
    {
        if (! self::enabled()) {
            return false;
        }
        try {
            $res = Http::timeout(10)->asJson()->post((string) config('services.gsheet.url'), [
                'token' => (string) config('services.gsheet.token'),
                'rows' => [$this->row($quotation)],
            ]);
            $ok = $res->successful() && $res->json('ok') === true;
            if (! $ok) {
                Log::warning('Google Sheet: envoi refusé', ['quotation' => $quotation->id, 'status' => $res->status()]);
            }

            return $ok;
        } catch (\Throwable $e) {
            Log::warning('Google Sheet: envoi impossible', ['quotation' => $quotation->id, 'error' => $e->getMessage()]);

            return false;
        }
    }

    /** Réf. DV-… de la demande du site, si le devis vient de divanya.ma. */
    public static function siteRef(Quotation $quotation): ?string
    {
        if (preg_match('/depuis divanya\.ma \(([^)\s]+)\)/u', (string) $quotation->notes, $m)) {
            return $m[1];
        }
        if (preg_match('/^Demande site web (\S+)/u', (string) $quotation->project_title, $m)) {
            return $m[1];
        }

        return null;
    }

    public static function statut(Quotation $quotation): string
    {
        $s = (string) $quotation->status;
        if ($s === QuotationStatus::ACCEPTE || $quotation->accepted_at) {
            return 'Confirmé';
        }
        if (in_array($s, [QuotationStatus::REFUSE, QuotationStatus::ANNULE], true) || $quotation->rejected_at) {
            return 'Annulé';
        }
        if ($s === QuotationStatus::NEGOCIATION) {
            return 'Négociation';
        }
        if ($quotation->isExpired()) {
            return 'Expiré';
        }
        if ($s === QuotationStatus::ENVOYE) {
            return 'Devis envoyé';
        }

        return 'À confirmer';
    }

    /** @return array<string, mixed> */
    public function row(Quotation $quotation): array
    {
        $base = [
            'num' => (string) $quotation->quotation_number,
            'link' => $quotation->public_token ? rtrim((string) config('app.url'), '/').'/quote/public/'.$quotation->public_token : '',
            'total' => (float) $quotation->total_ttc,
            'statut' => self::statut($quotation),
            'commercial' => (string) ($quotation->commercial?->name ?? ''),
        ];

        $ref = self::siteRef($quotation);
        if ($ref !== null) {
            // La ligne est créée par WordPress (avec les infos du formulaire) : on ne fait que la mettre à jour.
            return ['ref' => $ref, 'onlyUpdate' => true] + $base;
        }

        $c = $quotation->customer;
        $lines = [];
        $skus = [];
        $qty = 0;
        foreach ($quotation->items as $item) {
            $q = max(1, (int) $item->quantity);
            $qty += $q;
            $lines[] = trim((string) $item->title).' × '.$q;
            if ((string) $item->reference !== '') {
                $skus[] = (string) $item->reference;
            }
        }
        $name = $c ? trim((string) ($c->contact_name ?: $c->company_name)) : '';
        if ($c && $c->company_name && $c->contact_name && $c->company_name !== $c->contact_name) {
            $name = $c->company_name.' – '.$c->contact_name;
        }

        return [
            'ref' => (string) $quotation->quotation_number,
            'date' => $quotation->created_at?->getTimestamp() ?? time(),
            'name' => $name,
            'type' => (string) ($c?->type ?? ''),
            'phone' => (string) ($c?->phone ?? ''),
            'email' => (string) ($c?->email ?? ''),
            'city' => (string) ($c?->city ?? ''),
            'address' => (string) ($c?->address ?? ''),
            'products' => implode("\n", $lines),
            'skus' => implode(', ', $skus),
            'qty' => $qty ?: '',
            'message' => 'Devis créé dans le tableau de bord : '.$quotation->project_title,
        ] + $base;
    }
}
