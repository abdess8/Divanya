<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>{{ $quotation->quotation_number }} — DIVANYA Luxury</title>
<style>
{!! $fontFaceCss !!}

:root {
  --cream: #FAF6EE;
  --paper: #FAF8F2;
  --gold: #C9A44A;
  --dark: #221E1B;
  --body: #4A453E;
  --muted: #8C7A5D;
  --line: #E8DFC8;
  --soft: #F0EAE0;
}

* { box-sizing: border-box; }
html, body {
  margin: 0;
  padding: 0;
  background: #FAF6EE;
  color: var(--dark);
  font-family: 'Lato', DejaVu Sans, sans-serif;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

@page { size: A4 portrait; margin: 0; }

.page {
  width: 210mm;
  height: 297mm;
  margin: 0 auto;
  page-break-after: always;
  overflow: hidden;
  position: relative;
  display: flex;
  flex-direction: column;
}
.page:last-child { page-break-after: auto; }
.page-1 { background: #FAF6EE; }
.page-2 { background: #FAF8F2; }

.gold-top {
  height: 4px;
  width: 100%;
  background: linear-gradient(90deg, #FAF6EE, #C9A44A, #FAF6EE);
  flex-shrink: 0;
}
.page-2 .gold-top {
  background: linear-gradient(90deg, #FAF8F2, #C9A44A, #FAF8F2);
}

.p1-header {
  padding: 28px 48px 22px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  border-bottom: 1px solid rgba(232,223,200,.7);
}
.logo {
  height: 58px;
  width: auto;
  max-width: 260px;
  object-fit: contain;
  object-position: left center;
  display: block;
  image-rendering: auto;
}
.logo-sm {
  height: 34px;
  width: auto;
  max-width: 180px;
  object-fit: contain;
  object-position: left center;
  display: block;
  image-rendering: auto;
}

.prop-title {
  font-size: 22px;
  font-weight: 700;
  letter-spacing: .24em;
  text-transform: uppercase;
  color: #221E1B;
  margin: 0 0 12px;
  text-align: right;
  line-height: 1;
}
.meta { text-align: right; }
.meta-row {
  display: flex;
  justify-content: flex-end;
  align-items: baseline;
  gap: 12px;
  margin: 4px 0;
}
.meta-label {
  font-size: 9px;
  font-weight: 600;
  letter-spacing: .08em;
  text-transform: uppercase;
  color: #8C7A5D;
}
.meta-value {
  font-size: 11px;
  font-weight: 600;
  color: #221E1B;
  min-width: 95px;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.p1-body {
  flex: 1;
  padding: 28px 48px 20px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.edition {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 22px;
  opacity: .85;
}
.edition-label {
  font-size: 9px;
  letter-spacing: .24em;
  text-transform: uppercase;
  font-weight: 600;
  color: #8C7A5D;
  white-space: nowrap;
}
.edition-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, #E8DFC8, rgba(201,164,74,.5), #E8DFC8);
}
.edition-diamond { color: #C9A44A; font-size: 12px; }

.kicker {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.kicker-line { width: 22px; height: 1px; background: #C9A44A; }
.kicker-text {
  font-size: 9px;
  letter-spacing: .22em;
  text-transform: uppercase;
  font-weight: 600;
  color: #8C7A5D;
}
.hero {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: .22em;
  text-transform: uppercase;
  color: #221E1B;
  margin: 0 0 10px;
  line-height: 1.2;
}
.hero-underline {
  width: 64px;
  height: 2px;
  background: linear-gradient(90deg, #C9A44A, transparent);
  margin-bottom: 18px;
}

.split {
  display: grid;
  grid-template-columns: 1.15fr .85fr;
  gap: 28px;
  align-items: stretch;
}
.copy p {
  margin: 0 0 10px;
  font-size: 11.5px;
  line-height: 1.7;
  color: #4A453E;
  text-align: justify;
  font-weight: 400;
}
.copy .sign {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid rgba(232,223,200,.7);
  font-style: italic;
  color: #8C7A5D;
  font-size: 12px;
  letter-spacing: .02em;
}

.frame {
  padding: 10px;
  background: linear-gradient(180deg, #FBF9F4, #F5EFE4);
  border: 1px solid #E2D4B6;
  border-radius: 4px;
  height: 100%;
  display: flex;
  flex-direction: column;
}
.frame-img {
  flex: 1;
  min-height: 240px;
  border: 1px solid rgba(232,223,200,.8);
  border-radius: 2px;
  overflow: hidden;
  background: #FAF8F3;
}
.frame-img img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.collection {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding-top: 12px;
}
.collection span {
  font-size: 9px;
  font-weight: 600;
  letter-spacing: .55em;
  text-transform: uppercase;
  color: #8C7A5D;
}
.collection i {
  display: block;
  width: 24px;
  height: 1px;
  background: rgba(201,164,74,.5);
}

.p1-footer {
  padding: 18px 48px 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.p1-footer .rule {
  width: 96px;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(201,164,74,.7), transparent);
}
.page-num {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: .3em;
  color: #8C7A5D;
}

/* ===== PAGE 2 ===== */
.p2-header {
  padding: 14px 28px 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(232,223,200,.75);
  background: linear-gradient(180deg, #FDFCFA, #FAF8F2);
  flex-shrink: 0;
}
.p2-meta {
  display: flex;
  align-items: center;
  gap: 18px;
  text-align: right;
  font-size: 10.5px;
}
.p2-meta .sep { width: 1px; height: 20px; background: #E8DFC8; }
.p2-meta .lbl {
  display: block;
  font-size: 8.5px;
  letter-spacing: .08em;
  text-transform: uppercase;
  font-weight: 600;
  color: #8C7A5D;
}
.p2-meta .val {
  font-weight: 600;
  color: #2A2521;
  font-variant-numeric: tabular-nums;
}

.p2-main {
  flex: 1;
  padding: 8px 28px 6px;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.client {
  background: linear-gradient(90deg, #FDFCFA, #FAF7F1, #FDFCFA);
  border: 1px solid #E8DFC8;
  border-radius: 8px;
  padding: 10px 18px;
  margin-bottom: 6px;
  font-size: 10px;
  color: #4A453E;
}
.client-top {
  display: flex;
  align-items: baseline;
  gap: 10px;
  min-width: 0;
}
.client-kicker {
  font-size: 9px;
  letter-spacing: .16em;
  text-transform: uppercase;
  font-weight: 700;
  color: #8C7A5D;
  white-space: nowrap;
}
.client-name {
  font-size: 12.5px;
  font-weight: 700;
  color: #2A2521;
  letter-spacing: .02em;
}
.client-contact { color: #7C7267; font-size: 10.5px; }
.client-grid {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid rgba(232,223,200,.85);
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 12px;
  font-size: 10px;
}
.client-grid strong { color: #2A2521; font-weight: 600; }
.gold-ico { color: #C9A44A; margin-right: 4px; }

.table-wrap {
  border: 1px solid #E8DFC8;
  border-radius: 10px;
  overflow: hidden;
  background: #fff;
  margin-bottom: 8px;
}
table.items {
  width: 100%;
  border-collapse: collapse;
}
table.items thead th {
  background: linear-gradient(90deg, #F5EFEB, #EFE7D8, #F5EFEB);
  color: #8C7A5D;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: .14em;
  text-transform: uppercase;
  padding: 8px 8px;
  border-bottom: 1px solid #E8DFC8;
  text-align: left;
}
table.items tbody td {
  padding: 10px 8px;
  border-bottom: 1px solid #F0EAE0;
  vertical-align: middle;
  font-size: 11px;
  color: #4A453E;
}
table.items tbody tr:last-child td { border-bottom: none; }
.th-c, .td-c { text-align: center; }
.th-r, .td-r { text-align: right; }
.item-title {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: .04em;
  color: #2A2521;
  line-height: 1.3;
  margin: 0;
}
.item-sub {
  font-size: 9.5px;
  color: #8C7A5D;
  margin-top: 2px;
}
.thumb {
  width: 52px;
  height: 44px;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid #E8DFC8;
  background: #FAF8F3;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
}
.thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.thumb span { color: #C9A44A; font-size: 8.5px; font-weight: 700; }

.bottom {
  display: grid;
  grid-template-columns: 1.15fr .85fr;
  gap: 12px;
  margin-top: auto;
  align-items: start;
}
.panel {
  background: linear-gradient(160deg, #FAF8F2, #F4EEE2);
  border: 1px solid #E8DFC8;
  border-radius: 10px;
  padding: 10px 12px;
}
.panel-white {
  background: rgba(255,255,255,.92);
  border: 1px solid #E8DFC8;
  border-radius: 10px;
  padding: 8px 12px;
  margin-top: 8px;
}
.panel-title {
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: .16em;
  text-transform: uppercase;
  color: #2A2521;
  padding-bottom: 5px;
  border-bottom: 1px solid rgba(232,223,200,.75);
  margin-bottom: 6px;
}
.panel-title.muted { color: #8C7A5D; font-size: 10px; letter-spacing: .14em; }
.panel p {
  margin: 0 0 6px;
  font-size: 9.5px;
  line-height: 1.5;
  color: #4A453E;
}
.eng-title {
  font-size: 8.5px;
  font-weight: 700;
  letter-spacing: .1em;
  text-transform: uppercase;
  color: #8C7A5D;
  margin: 6px 0 4px;
  padding-top: 6px;
  border-top: 1px solid rgba(232,223,200,.65);
}
.eng-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2px 8px;
  font-size: 9px;
  color: #2A2521;
}
.eng-grid div::before {
  content: "✓ ";
  color: #8C7A5D;
  font-weight: 700;
}
.pay li {
  list-style: none;
  margin: 2px 0;
  font-size: 9.5px;
  color: #4A453E;
}
.pay li::before {
  content: "✦ ";
  color: #C9A44A;
}
.pay { margin: 0; padding: 0; }

.merci {
  margin-top: 8px;
}
.merci-script {
  font-family: 'Alex Brush', cursive;
  font-size: 32px;
  color: #1F1C18;
  line-height: 1;
  display: block;
}
.merci-sub {
  font-size: 10px;
  color: #4A453E;
  letter-spacing: .08em;
  margin-top: -2px;
  display: block;
  padding-left: 4px;
}

.totals .hint {
  font-size: 8.5px;
  color: #7C7267;
  margin: -2px 0 8px;
}
.t-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 6px;
  font-size: 11px;
}
.t-label {
  font-size: 9px;
  font-weight: 700;
  letter-spacing: .08em;
  text-transform: uppercase;
  color: #5C554C;
}
.t-val { font-weight: 700; color: #2A2521; font-variant-numeric: tabular-nums; }
.t-val.green { color: #2F6B4F; }
.delivery-box {
  background: rgba(255,255,255,.7);
  border: 1px solid rgba(232,223,200,.7);
  border-radius: 8px;
  padding: 8px;
  margin: 4px 0 8px;
}
.delivery-note {
  font-size: 8px;
  color: #8C7A5D;
  font-style: italic;
  margin-top: 3px;
}
.total-box {
  background: linear-gradient(90deg, #F8F3E9, #F4EBD7, #EFE4D0);
  border: 1px solid #D5C29A;
  border-radius: 10px;
  padding: 10px 12px;
}
.total-top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}
.total-label {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: .2em;
  text-transform: uppercase;
  color: #221E1B;
}
.total-hint {
  font-size: 8px;
  color: #7C7267;
  text-transform: uppercase;
  font-weight: 600;
}
.total-amount {
  text-align: right;
  font-size: 24px;
  font-weight: 700;
  color: #8C7A5D;
  margin-top: 4px;
  font-variant-numeric: tabular-nums;
  letter-spacing: .01em;
}

.p2-footer {
  flex-shrink: 0;
  background: #F6F2EA;
  border-top: 1px solid #E8DFC8;
  padding: 8px 28px 10px;
  font-size: 9px;
  color: #6B645A;
}
.p2-footer-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}
.p2-footer-top strong { color: #2A2521; }
.p2-footer-page {
  font-weight: 600;
  letter-spacing: .2em;
  color: #8C7A5D;
  font-size: 10px;
}
.p2-footer-bottom {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding-top: 5px;
  border-top: 1px solid rgba(232,223,200,.65);
  font-size: 8.5px;
  flex-wrap: wrap;
}
.p2-footer-bottom .links {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.p2-footer-bottom a {
  color: #4A453E;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}
.p2-footer-bottom a:hover { color: #8C7A5D; }
.footer-ico {
  width: 11px;
  height: 11px;
  display: inline-block;
  flex-shrink: 0;
  vertical-align: middle;
}
.dot { color: #C9A44A; }
</style>
</head>
<body>
@php
    $fmt = static fn ($n) => number_format((float) $n, 2, ',', ' ').' MAD';
    $formatDate = static function ($value) {
        if (! $value) return '';
        try {
            return \Illuminate\Support\Carbon::parse($value)->locale('fr')->translatedFormat('j M Y');
        } catch (\Throwable) {
            return (string) $value;
        }
    };
    $issueDate = $formatDate($quotation->date ?: $quotation->created_at);
    $validity = (int) ($quotation->validity_days ?: $settings->quotation_validity ?: 30);
    $vatPct = (int) round(((float) $quotation->vat_rate) * 100);
    $deposit = (int) ($quotation->deposit_percentage ?? 50);
    $clientLabel = $customer?->company_name ?: ($customer?->contact_name ?: 'Client Particulier');
    $clientContact = ($customer?->company_name && $customer?->contact_name) ? $customer->contact_name : null;
    $deliveryIncluded = (bool) $quotation->delivery_included || (float) $deliveryDisplay <= 0;
    $itemCount = $items->count();
    $rowPad = $itemCount <= 2 ? '12px' : ($itemCount <= 4 ? '8px' : '6px');
    $thumbH = $itemCount <= 2 ? '48px' : ($itemCount <= 4 ? '40px' : '34px');
    $thumbW = $itemCount <= 2 ? '56px' : ($itemCount <= 4 ? '48px' : '40px');
    $presentation = [
        "DIVANYA est une enseigne spécialisée dans la vente d’ameublement, de décoration et de solutions d’aménagement intérieur, proposant une sélection de mobilier pensée pour répondre aux exigences des particuliers comme des professionnels.",
        "À travers 4 magasins, DIVANYA accompagne ses clients dans leurs projets en leur proposant des collections alliant élégance, confort, qualité et fonctionnalité.",
        "Notre équipe met son savoir-faire et son sens du conseil au service de chaque projet, de la sélection des pièces jusqu’à leur intégration harmonieuse dans les espaces.",
        "Notre engagement : proposer un mobilier de qualité, un accompagnement personnalisé et une expérience client à la hauteur de vos projets.",
    ];

    $waDigits = static function (?string $phone): ?string {
        if (! $phone) {
            return null;
        }
        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        if ($digits === '') {
            return null;
        }
        if (str_starts_with($digits, '00')) {
            $digits = substr($digits, 2);
        }
        if (str_starts_with($digits, '0') && strlen($digits) === 10) {
            $digits = '212'.substr($digits, 1);
        }

        return $digits !== '' ? $digits : null;
    };

    $mapsUrl = $settings->google_maps_url
        ?: 'https://maps.google.com/?q='.rawurlencode((string) ($settings->address ?: '17-19-21-23, Rue Mohamed Abdou Palmiers Casablanca'));
    $email = $settings->email ?: 'info@divanya.ma';
    $phoneDisplay = $settings->phone ?: '05 22 98 67 97';
    // Split "05 22 98 67 97 / 05 22 99 42 47" into separate tel: links
    $phones = array_values(array_filter(array_map(
        static fn (string $p): string => trim($p),
        preg_split('/\s*\/\s*/', (string) $phoneDisplay) ?: []
    )));
    if ($phones === []) {
        $phones = ['05 22 98 67 97'];
    }
    $wa1 = $waDigits($settings->whatsapp_number ?: '0661153279');
    $wa2 = $waDigits($settings->whatsapp_number_2);
    $instagramUrl = $settings->instagram_url ?: 'https://instagram.com/divanyaluxury';
    $addressDisplay = $settings->address
        ?: ($settings->showroom ?: '17-19-21-23, Rue Mohamed Abdou (Palmiers), Casablanca');
@endphp

{{-- PAGE 1 --}}
<section class="page page-1">
  <div class="gold-top"></div>
  <header class="p1-header">
    <div>
      @if($logoSrc)
        <img class="logo" src="{{ $logoSrc }}" alt="GROUPE DIVANYA LUXURY">
      @else
        <div style="font-size:22px;font-weight:700;letter-spacing:.2em;color:#C9A44A;">DIVANYA</div>
        <div style="font-size:10px;letter-spacing:.35em;">LUXURY</div>
      @endif
    </div>
    <div class="meta">
      <h1 class="prop-title">PROPOSITION DE PRIX</h1>
      <div class="meta-row"><span class="meta-label">DATE D'ÉMISSION</span><span class="meta-value">{{ $issueDate }}</span></div>
      <div class="meta-row"><span class="meta-label">DURÉE DE VALIDITÉ DE L'OFFRE</span><span class="meta-value">{{ $validity }} jours</span></div>
      <div class="meta-row"><span class="meta-label">NUMÉRO DE DEVIS</span><span class="meta-value">{{ $quotation->quotation_number }}</span></div>
    </div>
  </header>

  <div class="p1-body">
    <div class="edition">
      <span class="edition-label">ÉDITION LUXE &amp; AMÉNAGEMENT</span>
      <span class="edition-line"></span>
      <span class="edition-diamond">✦</span>
    </div>

    <div class="kicker"><span class="kicker-line"></span><span class="kicker-text">Présentation</span></div>
    <h2 class="hero">L'ART D'AMÉNAGER VOS ESPACES</h2>
    <div class="hero-underline"></div>

    <div class="split">
      <div class="copy">
        @foreach($presentation as $p)
          <p>{{ $p }}</p>
        @endforeach
        <p class="sign">DIVANYA — L’art d’aménager vos espaces avec élégance.</p>
      </div>
      <div>
        <div class="frame">
          <div class="frame-img">
            @if($showroomSrc)
              <img src="{{ $showroomSrc }}" alt="COLLECTION PRESTIGE">
            @endif
          </div>
          <div class="collection"><i></i><span>COLLECTION PRESTIGE</span><i></i></div>
        </div>
      </div>
    </div>
  </div>

  <footer class="p1-footer">
    <div class="rule"></div>
    <div class="page-num">PAGE 01 — 02</div>
  </footer>
</section>

{{-- PAGE 2 --}}
<section class="page page-2">
  <div class="gold-top"></div>
  <header class="p2-header">
    <div>
      @if($logoSrc)
        <img class="logo-sm" src="{{ $logoSrc }}" alt="DIVANYA">
      @else
        <strong style="letter-spacing:.2em;color:#C9A44A;">DIVANYA</strong>
      @endif
    </div>
    <div class="p2-meta">
      <div>
        <span class="lbl">Date d’émission</span>
        <span class="val">{{ $issueDate }}</span>
      </div>
      <div class="sep"></div>
      <div>
        <span class="lbl">Durée de validité de l’offre</span>
        <span class="val">{{ $validity }} jours</span>
      </div>
      <div class="sep"></div>
      <div>
        <span class="lbl">Numéro de Devis</span>
        <span class="val">{{ $quotation->quotation_number }}</span>
      </div>
    </div>
  </header>

  <div class="p2-main">
    <div class="client">
      <div class="client-top">
        <span class="client-kicker">✦ Client</span>
        <span class="client-name">{{ $clientLabel }}</span>
        @if($clientContact)
          <span class="client-contact">— {{ $clientContact }}</span>
        @endif
      </div>
      <div class="client-grid">
        <div><span class="gold-ico">☎</span><strong>{{ $customer?->phone ?: '—' }}</strong></div>
        <div><span class="gold-ico">✉</span>{{ $customer?->email ?: '—' }}</div>
        <div><span class="gold-ico">⌖</span>{{ collect([$customer?->address, $customer?->city])->filter()->implode(', ') ?: 'Casablanca, Maroc' }}</div>
      </div>
    </div>

    <div class="table-wrap">
      <table class="items">
        <thead>
          <tr>
            <th class="th-c" style="width:62px;">APERÇU</th>
            <th>DÉSIGNATION</th>
            <th class="th-c" style="width:48px;">QTÉ</th>
            <th class="th-r" style="width:118px;">PRIX UNITAIRE TTC</th>
            <th class="th-c" style="width:72px;">REMISE %</th>
            <th class="th-r" style="width:118px;">PRIX FINAL TTC</th>
          </tr>
        </thead>
        <tbody>
          @forelse($items as $item)
            @php
              $unitTtc = (float) ($item->unit_price_ttc ?? 0);
              $finalTtc = (float) ($item->final_price_ttc ?? 0);
              $discount = (float) ($item->discount_percent ?? 0);
            @endphp
            <tr>
              <td class="td-c" style="padding-top:{{ $rowPad }};padding-bottom:{{ $rowPad }};">
                <div class="thumb" style="width:{{ $thumbW }};height:{{ $thumbH }};">
                  @if(!empty($item->pdf_image_src))
                    <img src="{{ $item->pdf_image_src }}" alt="">
                  @else
                    <span>DIV</span>
                  @endif
                </div>
              </td>
              <td style="padding-top:{{ $rowPad }};padding-bottom:{{ $rowPad }};">
                <p class="item-title">{{ $item->title }}</p>
                @if($item->dimensions)
                  <div class="item-sub">Dimensions : <strong style="color:#4A453E;">{{ $item->dimensions }}</strong></div>
                @endif
                @if($item->reference)
                  <div class="item-sub">Réf : {{ $item->reference }}</div>
                @endif
              </td>
              <td class="td-c" style="font-weight:700;color:#2A2521;padding-top:{{ $rowPad }};padding-bottom:{{ $rowPad }};">{{ (int) $item->quantity }}</td>
              <td class="td-r" style="padding-top:{{ $rowPad }};padding-bottom:{{ $rowPad }};">{{ $fmt($unitTtc) }}</td>
              <td class="td-c" style="font-weight:600;color:{{ $discount > 0 ? '#2F6B4F' : '#9E988E' }};padding-top:{{ $rowPad }};padding-bottom:{{ $rowPad }};">
                {{ $discount > 0 ? number_format($discount, 0).' %' : '—' }}
              </td>
              <td class="td-r" style="font-weight:700;color:#8C7A5D;padding-top:{{ $rowPad }};padding-bottom:{{ $rowPad }};">{{ $fmt($finalTtc) }}</td>
            </tr>
          @empty
            <tr><td colspan="6" style="text-align:center;color:#8C7A5D;padding:20px;">Aucun article</td></tr>
          @endforelse
        </tbody>
      </table>
    </div>

    <div class="bottom">
      <div>
        <div class="panel">
          <div class="panel-title">CONDITIONS GÉNÉRALES D’ACHAT</div>
          <p>Validité de l'offre : {{ $validity }} jours à compter de la date d'émission. Délais de livraison convenus selon disponibilité. Les commandes ne peuvent faire l'objet d'annulation après validation du devis.</p>
          <div class="eng-title">NOS ENGAGEMENTS</div>
          <div class="eng-grid">
            <div>Sélection mobilier &amp; déco</div>
            <div>Projets résidentiels &amp; pros</div>
            <div>Conseil personnalisé</div>
            <div>Suivi jusqu'à livraison</div>
          </div>
        </div>
        <div class="panel-white">
          <div class="panel-title muted">CONDITIONS DE RÈGLEMENT</div>
          <ul class="pay">
            <li><strong>Acompte à la commande : {{ $deposit }}%</strong></li>
            <li><strong>Solde avant la livraison.</strong></li>
            <li><strong>Délais de livraison : {{ $quotation->delivery_delay ?: 'Selon disponibilité' }}</strong></li>
          </ul>
        </div>
        <div class="merci">
          <span class="merci-script">Merci</span>
          <span class="merci-sub">de votre confiance.</span>
        </div>
      </div>

      <div class="panel totals">
        <div class="panel-title">RÉCAPITULATIF DE L'OFFRE</div>
        <div class="hint">Prix nets en dirhams marocains (MAD)</div>
        <div class="t-row"><span class="t-label">TOTAL PRODUITS TTC</span><span class="t-val">{{ $fmt($productsTotalTtc) }}</span></div>
        <div class="t-row"><span class="t-label">TVA ({{ $vatPct }}%)</span><span class="t-val">{{ $fmt($quotation->vat_amount) }}</span></div>
        <div class="delivery-box">
          <div class="t-row" style="margin:0;">
            <span class="t-label">FRAIS DE LIVRAISON</span>
            <span class="t-val {{ $deliveryIncluded ? 'green' : '' }}">{{ $deliveryIncluded ? 'Inclus' : $fmt($deliveryDisplay) }}</span>
          </div>
          <div class="delivery-note">* Livraison hors Casablanca est payante</div>
        </div>
        <div class="total-box">
          <div class="total-top">
            <span class="total-label">TOTAL TTC</span>
            <span class="total-hint">Net à régler</span>
          </div>
          <div class="total-amount">{{ $fmt($quotation->total_ttc) }}</div>
        </div>
      </div>
    </div>
  </div>

  <footer class="p2-footer">
    <div class="p2-footer-top">
      <div>
        <strong>{{ $settings->company_name ?: 'GROUPE DIVANYA LUXURY' }}</strong>
        <span> · 4 ESPACES BOUTIQUES · ICE : </span>
        <strong>{{ $settings->ice }}</strong>
      </div>
      <div class="p2-footer-page">PAGE 02 — 02</div>
    </div>
    <div class="p2-footer-bottom">
      <a href="{{ $mapsUrl }}" target="_blank" rel="noopener noreferrer" title="Localisation showroom">
        <svg class="footer-ico" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 22s7-7.2 7-12a7 7 0 1 0-14 0c0 4.8 7 12 7 12z" stroke="#C9A44A" stroke-width="2"/>
          <circle cx="12" cy="10" r="2.5" fill="#C9A44A"/>
        </svg>
        <span>{{ $addressDisplay }}</span>
      </a>

      <div class="links">
        <a href="mailto:{{ $email }}" title="Envoyer un email">
          <svg class="footer-ico" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2" stroke="#C9A44A" stroke-width="2"/>
            <path d="M4 7l8 6 8-6" stroke="#C9A44A" stroke-width="2" fill="none"/>
          </svg>
          <span>{{ $email }}</span>
        </a>

        <span class="dot">✦</span>

        <span class="phone-links" style="display:inline-flex;align-items:center;gap:2px;">
          <svg class="footer-ico" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6.6 3.8c.5-.5 1.3-.5 1.8 0l2 2c.5.5.5 1.2.1 1.7L9.2 9.1c1.3 2.5 3.2 4.4 5.7 5.7l1.6-1.3c.5-.4 1.2-.4 1.7.1l2 2c.5.5.5 1.3 0 1.8l-1.2 1.2c-.7.7-1.7 1-2.7.8C10.5 18.4 5.6 13.5 4.6 7.3c-.2-1 .1-2 .8-2.7l1.2-1.2z" fill="#C9A44A"/>
          </svg>
          @foreach($phones as $i => $phone)
            @if($i > 0)<span>/</span>@endif
            <a href="tel:{{ preg_replace('/[^0-9+]/', '', $phone) }}" title="Appeler {{ $phone }}">
              <span>{{ $phone }}</span>
            </a>
          @endforeach
        </span>

        @if($wa1)
          <span class="dot">✦</span>
          <a href="https://wa.me/{{ $wa1 }}" target="_blank" rel="noopener noreferrer" title="WhatsApp">
            <svg class="footer-ico" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#25D366" d="M12.04 2c-5.46 0-9.91 4.43-9.91 9.9 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21h.01c5.46 0 9.9-4.43 9.9-9.9C21.95 6.43 17.5 2 12.04 2zm5.79 14.07c-.24.68-1.41 1.25-1.96 1.33-.5.07-1.14.1-1.84-.12-.42-.13-.97-.31-1.67-.61-2.94-1.27-4.85-4.23-5-4.42-.14-.19-1.18-1.57-1.18-3 0-1.42.74-2.12 1.01-2.41.26-.28.58-.35.77-.35h.55c.18 0 .42-.07.66.5.24.59.82 2.01.89 2.15.07.14.12.31.02.5-.09.19-.14.31-.28.48-.14.17-.29.37-.42.5-.14.14-.28.29-.12.56.16.28.71 1.17 1.53 1.9 1.05.93 1.93 1.22 2.21 1.36.28.14.44.12.6-.07.17-.19.7-.81.89-1.09.19-.28.37-.23.63-.14.26.09 1.66.78 1.95.93.28.14.47.21.54.33.07.12.07.69-.17 1.37z"/>
            </svg>
            <span>{{ $settings->whatsapp_number ?: '0661153279' }}</span>
          </a>
          @if($wa2)
            <span>/</span>
            <a href="https://wa.me/{{ $wa2 }}" target="_blank" rel="noopener noreferrer" title="WhatsApp 2">
              <span>{{ $settings->whatsapp_number_2 }}</span>
            </a>
          @endif
        @endif

        <span class="dot">✦</span>

        <a href="{{ $instagramUrl }}" target="_blank" rel="noopener noreferrer" title="Instagram DIVANYA Luxury">
          <svg class="footer-ico" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="5" stroke="#E4405F" stroke-width="2"/>
            <circle cx="12" cy="12" r="4" stroke="#E4405F" stroke-width="2"/>
            <circle cx="17.5" cy="6.5" r="1.2" fill="#E4405F"/>
          </svg>
          <span>Instagram</span>
        </a>
      </div>
    </div>
  </footer>
</section>
</body>
</html>
