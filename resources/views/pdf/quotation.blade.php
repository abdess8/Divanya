<!DOCTYPE html>
<html lang="fr">
<head>
<meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
<title>{{ $quotation->quotation_number }} — DIVANYA</title>
<style>{!! $css !!}</style>
</head>
<body>
@php
    $fmt = static fn ($n) => number_format((float) $n, 2, ',', ' ').' MAD';
    $formatDate = static function ($value) {
        if (! $value) {
            return '';
        }
        try {
            return \Illuminate\Support\Carbon::parse($value)->locale('fr')->translatedFormat('j M Y');
        } catch (\Throwable) {
            return (string) $value;
        }
    };

    $displayUrl = static function (?string $url): string {
        $url = trim((string) $url);
        if ($url === '') {
            return '';
        }
        $url = preg_replace('#^https?://#i', '', $url) ?? $url;
        $url = rtrim($url, '/');

        return $url;
    };

    $instagramHandle = static function (?string $url): string {
        $url = trim((string) $url);
        if ($url === '') {
            return '';
        }
        if (preg_match('~instagram\.com/([^/?]+)~i', $url, $m)) {
            return '@'.$m[1];
        }
        if (str_starts_with($url, '@')) {
            return $url;
        }

        return $url;
    };

    $issueDate = $formatDate($quotation->date ?: $quotation->created_at);
    $validity = (int) ($quotation->validity_days ?: $settings->quotation_validity ?: 30);
    $vatPct = (int) round(((float) $quotation->vat_rate) * 100);
    $deposit = (int) ($quotation->deposit_percentage ?? $settings->default_deposit_percentage ?? 50);

    $companyName = trim((string) ($customer?->company_name ?? ''));
    $contactName = trim((string) ($customer?->contact_name ?? ''));
    if ($companyName !== '' && $contactName !== '' && strcasecmp($companyName, $contactName) !== 0) {
        $clientHeading = $companyName.' — '.$contactName;
    } else {
        $clientHeading = $companyName !== '' ? $companyName : ($contactName !== '' ? $contactName : 'Client');
    }

    $clientCity = trim(collect([$customer?->address, $customer?->city])->filter()->implode(', '));
    $clientPhone = trim((string) ($customer?->phone ?? ''));
    $clientEmail = trim((string) ($customer?->email ?? ''));

    $presentation = [
        "DIVANYA est une enseigne spécialisée dans la vente d’ameublement, de décoration et de solutions d’aménagement intérieur, proposant une sélection de mobilier pensée pour répondre aux exigences des particuliers comme des professionnels.",
        "À travers 4 magasins, DIVANYA accompagne ses clients dans leurs projets en leur proposant des collections alliant élégance, confort, qualité et fonctionnalité.",
        "Notre équipe met son savoir-faire et son sens du conseil au service de chaque projet, de la sélection des pièces jusqu’à leur intégration harmonieuse dans les espaces.",
        "Notre engagement : proposer un mobilier de qualité, un accompagnement personnalisé et une expérience client à la hauteur de vos projets.",
    ];

    $email = trim((string) ($settings->email ?: 'info@divanya.ma'));
    $phoneDisplay = trim((string) ($settings->phone ?: '05 22 98 67 97 / 05 22 99 42 47'));
    $whatsapp = trim((string) ($settings->whatsapp_number ?: $settings->whatsapp_number_2 ?: '0661153279'));
    $website = $displayUrl($settings->website ?: 'www.divanya.ma');
    $instagram = $instagramHandle($settings->instagram_url ?: 'https://instagram.com/divanyaluxury');
    $addressDisplay = trim((string) (
        $settings->address
            ?: ($settings->showroom ?: '19, Rue Mohamed Abdou (Palmiers), Casablanca')
    ));
    $ice = $settings->ice ?: '002847192000045';
    $companyLabel = $settings->company_name ?: 'GROUPE DIVANYA LUXURY';
    $deliveryDelayLabel = trim((string) ($quotation->delivery_delay ?: 'Selon disponibilité'));
@endphp

{{-- Fixed footer inside page margins (body padding-bottom reserves space) --}}
<div class="pdf-footer">
  <table cellspacing="0" cellpadding="0">
    <tr>
      <td class="align-middle" style="width:auto;padding-right:8px;">
        <p class="pdf-footer-brand">{{ $companyLabel }} · 4 ESPACES BOUTIQUES · ICE : {{ $ice }}</p>

        @if($addressDisplay !== '')
          <p class="pdf-footer-row">
            <span class="pdf-footer-icon">📍</span>{{ $addressDisplay }}
          </p>
        @endif

        <p class="pdf-footer-row">
          @if($phoneDisplay !== '')
            <span class="pdf-footer-icon">☎</span>{{ $phoneDisplay }}
          @endif
          @if($phoneDisplay !== '' && $whatsapp !== '')
            <span class="pdf-footer-sep">|</span>
          @endif
          @if($whatsapp !== '')
            <span class="pdf-footer-icon">◉</span>{{ $whatsapp }}
          @endif
        </p>

        <p class="pdf-footer-row">
          @if($email !== '')
            <span class="pdf-footer-icon">✉</span><a class="pdf-footer-link" href="mailto:{{ $email }}">{{ $email }}</a>
          @endif
          @if($email !== '' && $instagram !== '')
            <span class="pdf-footer-sep">|</span>
          @endif
          @if($instagram !== '')
            <span class="pdf-footer-icon">◎</span>{{ $instagram }}
          @endif
          @if(($email !== '' || $instagram !== '') && $website !== '')
            <span class="pdf-footer-sep">|</span>
          @endif
          @if($website !== '')
            <span class="pdf-footer-icon">⌂</span><a class="pdf-footer-link" href="https://{{ $website }}">{{ $website }}</a>
          @endif
        </p>
      </td>
      <td class="pdf-footer-page align-middle">
        {{-- Page number painted by DomPDF after render: PAGE 01 — 02 --}}
      </td>
    </tr>
  </table>
</div>

{{-- ===================== PAGE 1 — COVER ===================== --}}
<div class="cover">
  <div class="gold-rule"></div>

  <table class="w-100" cellspacing="0" cellpadding="0" style="margin-bottom:4px;">
    <tr>
      <td class="align-top" style="width:48%;">
        @if($logoSrc)
          <img src="{{ $logoSrc }}" alt="DIVANYA" style="height:46px;width:auto;max-width:200px;">
        @else
          <p class="brand-name">DIVANYA</p>
        @endif
        <p class="brand-edition">Édition luxe &amp; aménagement</p>
      </td>
      <td class="align-top text-right" style="width:52%;">
        <div class="meta-title">Proposition de prix</div>
        <table class="meta-table" cellspacing="0" cellpadding="0" align="right">
          <tr>
            <td class="meta-label">Date d'émission</td>
            <td class="meta-value">{{ $issueDate }}</td>
          </tr>
          <tr>
            <td class="meta-label">Durée de validité</td>
            <td class="meta-value">{{ $validity }} jours</td>
          </tr>
          <tr>
            <td class="meta-label">Numéro de devis</td>
            <td class="meta-value">{{ $quotation->quotation_number }}</td>
          </tr>
        </table>
      </td>
    </tr>
  </table>

  <hr class="sep">

  <p class="kicker">Présentation</p>
  <h1 class="hero">L'art d'aménager vos espaces</h1>
  <div class="hero-line"></div>

  <table class="w-100" cellspacing="0" cellpadding="0">
    <tr>
      <td class="align-top" style="width:55%;padding-right:16px;">
        @foreach($presentation as $paragraph)
          <p class="body-copy">{{ $paragraph }}</p>
        @endforeach
        <p class="body-sign">DIVANYA — L’art d’aménager vos espaces avec élégance.</p>
      </td>
      <td class="align-top" style="width:45%;">
        @if($showroomSrc)
          <div class="showroom-frame">
            <img class="showroom-img" src="{{ $showroomSrc }}" alt="Collection prestige">
            <div class="collection-label">✦ Collection prestige ✦</div>
          </div>
        @endif
      </td>
    </tr>
  </table>
</div>

{{-- ===================== PAGE 2 — QUOTATION ===================== --}}
<div class="content-page">
  <div class="gold-rule"></div>

  <table class="w-100 page-header" cellspacing="0" cellpadding="0">
    <tr>
      <td class="align-top" style="width:40%;">
        @if($logoSrc)
          <img src="{{ $logoSrc }}" alt="DIVANYA" style="height:28px;width:auto;max-width:150px;">
        @else
          <strong style="letter-spacing:2px;color:#C9A44A;font-size:11px;">DIVANYA</strong>
        @endif
      </td>
      <td class="align-top text-right" style="width:60%;">
        <table class="meta-table" cellspacing="0" cellpadding="0" align="right">
          <tr>
            <td class="meta-label">Date</td>
            <td class="meta-value">{{ $issueDate }}</td>
          </tr>
          <tr>
            <td class="meta-label">Validité</td>
            <td class="meta-value">{{ $validity }} jours</td>
          </tr>
          <tr>
            <td class="meta-label">Devis</td>
            <td class="meta-value">{{ $quotation->quotation_number }}</td>
          </tr>
        </table>
      </td>
    </tr>
  </table>

  {{-- CLIENT --}}
  <div class="section-block">
    <div class="client-card">
      <p class="client-kicker">Client</p>
      <p class="client-name">{{ $clientHeading }}</p>
      @if($clientCity !== '')
        <div class="client-meta client-meta-loose">{{ $clientCity }}</div>
      @endif
      @if($clientPhone !== '' || $clientEmail !== '')
        <div class="client-meta">
          @if($clientPhone !== '')
            <span><span class="client-meta-label">Tél.</span>{{ $clientPhone }}</span>
          @endif
          @if($clientEmail !== '')
            <span>{{ $clientEmail }}</span>
          @endif
        </div>
      @endif
    </div>
  </div>

  {{-- PRODUITS --}}
  <div class="section-block">
    <p class="section-title">Produits</p>
    <table class="items" cellspacing="0" cellpadding="0">
      <thead>
        <tr>
          <th class="th-c col-thumb">Aperçu</th>
          <th class="col-designation">Désignation</th>
          <th class="col-ref">Réf.</th>
          <th class="th-c col-qty">Qté</th>
          <th class="th-r col-unit">Prix unit. TTC</th>
          <th class="th-c col-discount">Remise</th>
          <th class="th-r col-final">Prix final TTC</th>
        </tr>
      </thead>
      <tbody>
        @forelse($items as $item)
          @php
            $unitTtc = (float) ($item->unit_price_ttc ?? 0);
            $finalTtc = (float) ($item->final_price_ttc ?? 0);
            $discount = (float) ($item->discount_percent ?? 0);
            $ref = trim((string) ($item->reference ?? ''));
            $dims = trim((string) ($item->dimensions ?? ''));
          @endphp
          <tr>
            <td class="td-c">
              @if(!empty($item->pdf_image_src))
                <div class="thumb"><img src="{{ $item->pdf_image_src }}" alt=""></div>
              @else
                <div class="thumb-empty">DIV</div>
              @endif
            </td>
            <td>
              <p class="item-title">{{ $item->title }}</p>
              @if($dims !== '')
                <p class="item-dim">Dimensions : {{ $dims }}</p>
              @endif
            </td>
            <td class="item-ref">{{ $ref !== '' ? $ref : '—' }}</td>
            <td class="td-c item-qty">{{ (int) $item->quantity }}</td>
            <td class="td-r price-cell">{{ $fmt($unitTtc) }}</td>
            <td class="td-c {{ $discount > 0 ? 'discount-on' : 'discount-off' }}">
              {{ $discount > 0 ? number_format($discount, 0).' %' : '—' }}
            </td>
            <td class="td-r price-cell price-final">{{ $fmt($finalTtc) }}</td>
          </tr>
        @empty
          <tr>
            <td colspan="7" class="td-c" style="color:#8C7A5D;padding:14px;">Aucun article</td>
          </tr>
        @endforelse
      </tbody>
    </table>
  </div>

  {{-- CONDITIONS + TOTALS --}}
  <table class="w-100 lower-grid" cellspacing="0" cellpadding="0">
    <tr>
      <td class="align-top" style="width:52%;padding-right:12px;">
        <div class="panel">
          <p class="panel-title">Conditions générales d'achat</p>
          <p class="panel-text">
            Validité de l'offre : {{ $validity }} jours à compter de la date d'émission.
            Délais de livraison convenus selon disponibilité.
            Les commandes ne peuvent faire l'objet d'annulation après validation du devis.
          </p>
        </div>

        <div class="panel">
          <p class="panel-title">Nos engagements</p>
          <div class="bullet"><span class="bullet-mark">•</span>Sélection mobilier &amp; déco</div>
          <div class="bullet"><span class="bullet-mark">•</span>Projets résidentiels &amp; professionnels</div>
          <div class="bullet"><span class="bullet-mark">•</span>Conseil personnalisé</div>
          <div class="bullet"><span class="bullet-mark">•</span>Suivi jusqu'à la livraison</div>
        </div>

        <div class="panel">
          <p class="panel-title">Conditions de règlement</p>
          <div class="bullet"><span class="bullet-mark">•</span><span class="bullet-label">Acompte à la commande :</span> {{ $deposit }}%</div>
          <div class="bullet"><span class="bullet-mark">•</span><span class="bullet-label">Solde</span> avant la livraison.</div>
          <div class="bullet"><span class="bullet-mark">•</span><span class="bullet-label">Délais de livraison :</span> {{ $deliveryDelayLabel }}</div>
        </div>

        <div class="merci">Merci de votre confiance.</div>
      </td>

      <td class="align-top" style="width:48%;">
        <div class="totals">
          <p class="section-title">Récapitulatif de l'offre</p>
          <p class="totals-hint">Prix nets en dirhams marocains (MAD)</p>

          <table class="w-100" cellspacing="0" cellpadding="0">
            <tr class="t-row">
              <td class="t-label">Total produits TTC</td>
              <td class="t-value">{{ $fmt($productsTotalTtc) }}</td>
            </tr>
            <tr class="t-row">
              <td class="t-label">Dont TVA Incluse ({{ $vatPct }}%)</td>
              <td class="t-value">{{ $fmt($quotation->vat_amount) }}</td>
            </tr>
            <tr class="t-row">
              <td class="t-label">Frais de livraison</td>
              <td class="t-value {{ $deliveryIncluded ? 't-value-green' : '' }}">
                {{ $deliveryIncluded ? 'Inclus' : $fmt($deliveryDisplay) }}
              </td>
            </tr>
            <tr class="t-divider">
              <td colspan="2"></td>
            </tr>
            <tr>
              <td class="t-total-label">Total TTC</td>
              <td class="t-total-value">{{ $fmt($quotation->total_ttc) }}</td>
            </tr>
            <tr>
              <td class="t-net-label">Net à régler</td>
              <td class="t-net-value">{{ $fmt($quotation->total_ttc) }}</td>
            </tr>
          </table>
        </div>
      </td>
    </tr>
  </table>
</div>

</body>
</html>
