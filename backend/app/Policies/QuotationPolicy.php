<?php

namespace App\Policies;

use App\Models\Quotation;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;

class QuotationPolicy extends AssignedPolicy
{
    protected function module(): string
    {
        return 'quotations';
    }

    protected function assignedTo(Model $model): ?string
    {
        return $model instanceof Quotation ? $model->commercial_id : null;
    }

    public function duplicate(User $user, Quotation $quotation): bool
    {
        return $user->hasPermission('quotations.duplicate') && $this->view($user, $quotation);
    }

    public function publicLink(User $user, Quotation $quotation): bool
    {
        return $user->hasPermission('quotations.public_link') && $this->view($user, $quotation);
    }

    /** Aperçu PDF (inline) — requires read access. */
    public function preview(User $user, Quotation $quotation): bool
    {
        return $this->view($user, $quotation);
    }

    /** Téléchargement PDF — export or legacy print permission. */
    public function download(User $user, Quotation $quotation): bool
    {
        return (
            $user->hasPermission('quotations.export')
            || $user->hasPermission('quotations.print')
        ) && $this->view($user, $quotation);
    }

    /** WhatsApp / lien public. */
    public function share(User $user, Quotation $quotation): bool
    {
        return $user->hasPermission('quotations.public_link') && $this->view($user, $quotation);
    }

    public function print(User $user, Quotation $quotation): bool
    {
        return $user->hasPermission('quotations.print') && $this->view($user, $quotation);
    }
}
