<?php

namespace App\Support;

/**
 * Canonical quotation statuses and allowed transitions (database is source of truth).
 */
final class QuotationStatus
{
    public const BROUILLON = 'Brouillon';

    public const ENVOYE = 'Envoyé';

    public const NEGOCIATION = 'Négociation';

    public const ACCEPTE = 'Accepté';

    public const REFUSE = 'Refusé';

    public const EXPIRE = 'Expiré';

    public const ANNULE = 'Annulé';

    /** @var list<string> */
    public const ALL = [
        self::BROUILLON,
        self::ENVOYE,
        self::NEGOCIATION,
        self::ACCEPTE,
        self::REFUSE,
        self::EXPIRE,
        self::ANNULE,
    ];

    /**
     * Internal CRM transitions (staff can move quotes operationally).
     * Client public actions use a stricter subset via QuotationStatusService.
     *
     * @var array<string, list<string>>
     */
    public const TRANSITIONS = [
        self::BROUILLON => [self::ENVOYE, self::NEGOCIATION, self::EXPIRE, self::ANNULE],
        self::ENVOYE => [self::NEGOCIATION, self::ACCEPTE, self::REFUSE, self::EXPIRE, self::BROUILLON, self::ANNULE],
        self::NEGOCIATION => [self::ENVOYE, self::ACCEPTE, self::REFUSE, self::EXPIRE, self::BROUILLON, self::ANNULE],
        self::ACCEPTE => [self::NEGOCIATION, self::ANNULE],
        self::REFUSE => [self::BROUILLON, self::NEGOCIATION, self::ANNULE],
        self::EXPIRE => [self::BROUILLON, self::ANNULE],
        self::ANNULE => [self::BROUILLON],
    ];

    public static function isValid(string $status): bool
    {
        return in_array($status, self::ALL, true);
    }

    public static function canTransition(string $from, string $to): bool
    {
        if ($from === $to) {
            return true;
        }

        if (! self::isValid($from) || ! self::isValid($to)) {
            return false;
        }

        return in_array($to, self::TRANSITIONS[$from] ?? [], true);
    }

    public static function isTerminalForClient(string $status): bool
    {
        return in_array($status, [self::ACCEPTE, self::REFUSE, self::EXPIRE, self::ANNULE], true);
    }
}
