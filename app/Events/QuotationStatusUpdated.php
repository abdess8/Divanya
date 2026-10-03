<?php

namespace App\Events;

use App\Models\Quotation;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Fired when a quotation status changes (share, client decision, CRM update).
 * Consumed today by audit / future broadcasting; CRM sync uses the quotations updates poll.
 */
class QuotationStatusUpdated
{
    use Dispatchable, SerializesModels;

    public function __construct(
        public Quotation $quotation,
        public string $previousStatus,
        public string $newStatus,
        public string $source,
    ) {}
}
