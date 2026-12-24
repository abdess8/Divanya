<!DOCTYPE html>
<html lang="fr">
<head>
<meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
<title>{{ $quotation->quotation_number }} — DIVANYA Luxury</title>
<style>
{!! $fontFaceCss !!}

/* DomPDF-safe luxury PDF — cream pages, gold accents, stepped gradients.
   Margins match Chromium luxury template: @page 0 + inner padding ~48px / 28px. */

@page {
  size: A4 portrait;
  /*
   * DomPDF A4 = 297mm tall. Bottom margin reserves the page-index band only.
   * Content (incl. page-2 footer) must stay above this band so canvas text is not clipped.
   * 16mm ≈ page-index line + ~10mm clearance below the glyphs.
   */
  margin: 0 0 16mm 0;
}

* { box-sizing: border-box; }

html, body {
  margin: 0;
  padding: 0;
  background: #FAF6EE;
  color: #221E1B;
  font-family: 'Lato', DejaVu Sans, sans-serif;
  font-size: 11px;
  line-height: 1.45;
}

.page {
  width: 100%;
  page-break-after: always;
  position: relative;
  overflow: hidden;
}
.page:last-child { page-break-after: auto; }
.page-1 { background: #FAF6EE; }
.page-2 { background: #FAF8F2; }

/*
 * Page-2 only sheet fills the DomPDF content box (297mm − 16mm margin = 281mm).
 * Explicit cell heights (not height:100%) keep the footer on-page without orphaning.
 */
.p2-sheet {
  width: 100%;
  height: 281mm;
  border-collapse: collapse;
  table-layout: fixed;
}
.p2-sheet-main {
  height: 262mm;
  vertical-align: top;
  padding: 0;
  overflow: hidden;
}
.p2-sheet-foot {
  height: 19mm;
  vertical-align: bottom;
  padding: 0;
  overflow: hidden;
  page-break-inside: avoid;
}

/* Stepped cream → gold → cream bar (DomPDF has no reliable CSS gradients) */
.gold-top { width: 100%; border-collapse: collapse; margin: 0; padding: 0; }
.gold-top td { height: 4px; font-size: 0; line-height: 0; padding: 0; border: 0; }
.g1 { background: #FAF6EE; width: 18%; }
.g2 { background: #EAD9A8; width: 14%; }
.g3 { background: #C9A44A; width: 36%; }
.g4 { background: #EAD9A8; width: 14%; }
.g5 { background: #FAF6EE; width: 18%; }
.page-2 .g1, .page-2 .g5 { background: #FAF8F2; }

/* ——— PAGE 1 ——— */
.p1-pad { padding: 28px 48px 0 48px; }
.p1-body-pad { padding: 28px 48px 20px 48px; }
.p1-foot-pad { padding: 0; }
.p1-footer { display: none; } /* page index painted by DomPDF canvas — avoids duplicates */
.p1-rule { display: none; }
.page-num { display: none; }

.hdr { width: 100%; border-collapse: collapse; border-bottom: 1px solid #E8DFC8; padding-bottom: 8px; }
.hdr td { vertical-align: top; padding: 0 0 18px 0; }
.logo { height: 58px; width: auto; max-width: 260px; display: block; }
.logo-sm { height: 34px; width: auto; max-width: 180px; display: block; }

.prop-title {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #221E1B;
  margin: 0 0 10px 0;
  text-align: right;
  padding-left: 2px;
  line-height: 1.15;
}
.meta-table { width: 100%; max-width: 340px; border-collapse: collapse; margin-left: auto; margin-top: 2px; }
.meta-table td { padding: 0; margin: 0; vertical-align: middle; line-height: 1.05; height: 13px; }
.meta-label {
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #8C7A5D;
  text-align: right;
  padding-right: 12px;
  white-space: nowrap;
  line-height: 1.05;
}
.meta-value {
  font-size: 10px;
  font-weight: 700;
  color: #221E1B;
  text-align: right;
  white-space: nowrap;
  width: 120px;
  line-height: 1.05;
}

.edition { width: 100%; border-collapse: collapse; margin: 0 0 20px 0; }
.edition td { vertical-align: middle; padding: 0; }
.edition-label {
  font-size: 8.5px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  font-weight: 700;
  color: #8C7A5D;
  white-space: nowrap;
  padding-right: 12px;
  padding-left: 2px;
}
.edition-line {
  height: 1px;
  background: #E8DFC8;
  border-top: 1px solid #D5C29A;
  font-size: 0;
  line-height: 0;
}
.edition-diamond { color: #C9A44A; font-size: 11px; padding-left: 10px; white-space: nowrap; }

.kicker { margin: 0 0 6px 0; padding-left: 2px; }
.kicker-line {
  display: inline-block;
  width: 22px;
  height: 1px;
  background: #C9A44A;
  vertical-align: middle;
  margin-right: 8px;
}
.kicker-text {
  font-size: 8.5px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  font-weight: 700;
  color: #8C7A5D;
  vertical-align: middle;
}
.hero {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #221E1B;
  margin: 0 0 8px 0;
  line-height: 1.25;
  padding-left: 2px;
}
.hero-underline {
  width: 64px;
  height: 2px;
  background: #C9A44A;
  margin: 0 0 16px 2px;
  font-size: 0;
}

.split { width: 100%; border-collapse: collapse; }
.split > tbody > tr > td { vertical-align: top; }
.split-copy { width: 56%; padding-right: 18px; }
.split-frame { width: 44%; }

.copy p {
  margin: 0 0 9px 0;
  font-size: 11px;
  line-height: 1.65;
  color: #4A453E;
  text-align: justify;
}
.copy .sign {
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid #E8DFC8;
  font-style: italic;
  color: #8C7A5D;
  font-size: 11.5px;
}

/* Frame: soft cream panel approximating linear-gradient(180deg, #FBF9F4, #F5EFE4) */
.frame {
  padding: 10px;
  background: #F7F2E8;
  border: 1px solid #E2D4B6;
}
.frame-img {
  height: 260px;
  border: 1px solid #E8DFC8;
  background: #FAF8F3;
  text-align: center;
  overflow: hidden;
}
.frame-img img {
  width: 100%;
  height: 260px;
  object-fit: cover;
  display: block;
}
.collection {
  width: 100%;
  border-collapse: collapse;
  margin-top: 10px;
}
.collection td {
  vertical-align: middle;
  text-align: center;
  font-size: 8.5px;
  font-weight: 700;
  letter-spacing: 0.4em;
  text-transform: uppercase;
  color: #8C7A5D;
  padding: 0;
}
.collection .tick {
  width: 28px;
  height: 1px;
  background: #D5C29A;
  font-size: 0;
}

/* ——— PAGE 2 ——— */
.p2-pad { padding: 12px 28px 0 28px; }
.p2-main-pad { padding: 6px 28px 4px 28px; }

/* Soft header wash ≈ linear-gradient(180deg, #FDFCFA, #FAF8F2) */
.p2-header {
  width: 100%;
  border-collapse: collapse;
  border-bottom: 1px solid #E8DFC8;
  background: #FBF9F5;
}
.p2-header td { vertical-align: middle; padding: 10px 0 10px 0; }
.p2-meta { width: 100%; max-width: 360px; border-collapse: collapse; margin-left: auto; }
.p2-meta td { padding: 0; margin: 0; vertical-align: middle; line-height: 1.05; height: 12px; }
.p2-meta .lbl {
  font-size: 7.5px;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  font-weight: 700;
  color: #8C7A5D;
  text-align: right;
  padding-right: 10px;
  white-space: nowrap;
  line-height: 1.05;
}
.p2-meta .val {
  font-size: 9.5px;
  font-weight: 700;
  color: #2A2521;
  text-align: right;
  white-space: nowrap;
  width: 120px;
  line-height: 1.05;
}

/* Client strip ≈ linear-gradient(90deg, #FDFCFA, #FAF7F1, #FDFCFA) */
.client {
  background: #FAF7F1;
  border: 1px solid #E8DFC8;
  padding: 9px 16px;
  margin: 0 0 8px 0;
  font-size: 10px;
  color: #4A453E;
}
.client-kicker {
  font-size: 8.5px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  font-weight: 700;
  color: #8C7A5D;
  padding-left: 2px;
  padding-right: 8px;
  white-space: nowrap;
}
.client-name {
  font-size: 12px;
  font-weight: 700;
  color: #2A2521;
  padding-left: 2px;
}
.client-contact { color: #7C7267; font-size: 10px; }
.client-grid { width: 100%; border-collapse: collapse; margin-top: 6px; border-top: 1px solid #E8DFC8; }
.client-grid td { padding: 7px 8px 0 0; font-size: 10px; width: 33%; }
.client-grid strong { color: #2A2521; font-weight: 700; }
.gold-ico { color: #C9A44A; padding-right: 3px; }

.table-wrap {
  border: 1px solid #E8DFC8;
  background: #fff;
  margin: 0 0 8px 0;
}
table.items { width: 100%; border-collapse: collapse; }
/* Thead wash ≈ linear-gradient(90deg, #F5EFEB, #EFE7D8, #F5EFEB) */
table.items thead th {
  background: #F0E8D8;
  color: #8C7A5D;
  font-size: 8.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  padding: 8px 7px;
  border-bottom: 1px solid #E8DFC8;
  text-align: left;
}
table.items tbody td {
  padding: 8px 7px;
  border-bottom: 1px solid #F0EAE0;
  vertical-align: middle;
  font-size: 10.5px;
  color: #4A453E;
}
table.items tbody tr:last-child td { border-bottom: none; }
.th-c, .td-c { text-align: center; }
.th-r, .td-r { text-align: right; }
.item-title {
  font-size: 10.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: #2A2521;
  line-height: 1.3;
  margin: 0;
  padding-left: 2px;
}
.item-sub { font-size: 9px; color: #8C7A5D; margin-top: 2px; padding-left: 2px; }
.thumb {
  width: 48px;
  height: 40px;
  border: 1px solid #E8DFC8;
  background: #FAF8F3;
  margin: 0 auto;
  text-align: center;
  overflow: hidden;
}
.thumb img { width: 48px; height: 40px; display: block; object-fit: cover; }
.thumb span { color: #C9A44A; font-size: 8px; font-weight: 700; line-height: 40px; }

.bottom { width: 100%; border-collapse: collapse; margin-top: 4px; }
.bottom > tbody > tr > td { vertical-align: top; }
.bottom-left { width: 55%; padding-right: 10px; }
.bottom-right { width: 45%; }

/* Panel wash ≈ linear-gradient(160deg, #FAF8F2, #F4EEE2) */
.panel {
  background: #F6F0E6;
  border: 1px solid #E8DFC8;
  padding: 9px 11px;
}
.panel-white {
  background: #FFFEFB;
  border: 1px solid #E8DFC8;
  padding: 8px 11px;
  margin-top: 8px;
}
.panel-title {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #2A2521;
  padding: 0 0 5px 2px;
  border-bottom: 1px solid #E8DFC8;
  margin-bottom: 6px;
}
.panel-title.muted { color: #8C7A5D; font-size: 9.5px; }
.panel p {
  margin: 0 0 5px 0;
  font-size: 9px;
  line-height: 1.45;
  color: #4A453E;
}
.eng-title {
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #8C7A5D;
  margin: 6px 0 3px 0;
  padding-top: 5px;
  border-top: 1px solid #E8DFC8;
}
.eng-grid { width: 100%; border-collapse: collapse; }
.eng-grid td {
  font-size: 8.5px;
  color: #2A2521;
  padding: 1px 6px 1px 0;
  width: 50%;
}
.eng-check { color: #8C7A5D; font-weight: 700; padding-right: 3px; }

.pay { margin: 0; padding: 0; list-style: none; }
.pay li {
  margin: 2px 0;
  font-size: 9px;
  color: #4A453E;
  list-style: none;
}
.pay-star { color: #C9A44A; padding-right: 3px; }
.pay-bank { padding-left: 11px; font-weight: normal; }
.pay-bank.small { font-size: 8px; }

.merci { margin-top: 8px; padding-left: 2px; }
.merci-script {
  font-family: 'Alex Brush', DejaVu Sans, cursive;
  font-size: 30px;
  color: #1F1C18;
  line-height: 1;
  display: block;
}
.merci-sub {
  font-size: 9.5px;
  color: #4A453E;
  letter-spacing: 0.06em;
  display: block;
  padding-left: 2px;
}

.totals .hint {
  font-size: 8px;
  color: #7C7267;
  margin: -2px 0 7px 0;
}
.t-row { width: 100%; border-collapse: collapse; margin-bottom: 4px; }
.t-row td { padding: 2px 0; font-size: 10.5px; vertical-align: baseline; }
.t-label {
  font-size: 8.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #5C554C;
}
.t-val { font-weight: 700; color: #2A2521; text-align: right; }
.t-val.green { color: #2F6B4F; }
.delivery-box {
  background: #FFFEFB;
  border: 1px solid #E8DFC8;
  padding: 7px;
  margin: 4px 0 8px 0;
}
.delivery-note {
  font-size: 7.5px;
  color: #8C7A5D;
  font-style: italic;
  margin-top: 2px;
}
/* Total wash ≈ linear-gradient(90deg, #F8F3E9, #F4EBD7, #EFE4D0) */
.total-box {
  background: #F3EAD6;
  border: 1px solid #D5C29A;
  padding: 9px 11px;
}
.total-label {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #221E1B;
}
.total-hint {
  font-size: 7.5px;
  color: #7C7267;
  text-transform: uppercase;
  font-weight: 700;
  text-align: right;
}
.total-amount {
  text-align: right;
  font-size: 22px;
  font-weight: 700;
  color: #8C7A5D;
  margin-top: 3px;
  letter-spacing: 0.01em;
}

/* Page-2 footer — in-flow (NOT position:fixed) so it never repeats on page 1 */
.p2-footer {
  background: #F6F2EA;
  border-top: 1px solid #E8DFC8;
  padding: 5px 28px 4px 28px;
  font-size: 7.5px;
  color: #6B645A;
  page-break-inside: avoid;
}
.p2-footer-row {
  width: 100%;
  border-collapse: collapse;
  margin: 0;
  table-layout: fixed;
}
.p2-footer-row td {
  padding: 1px 0;
  vertical-align: middle;
  font-size: 7.5px;
  color: #4A453E;
  line-height: 1.3;
}
.p2-footer-row a {
  color: #4A453E;
  text-decoration: none;
  white-space: nowrap;
}
.p2-footer-unit {
  white-space: nowrap;
}
.p2-f-ico {
  width: 8px;
  height: 8px;
  max-width: 8px;
  max-height: 8px;
  vertical-align: middle;
  margin-right: 2px;
  border: 0;
}
.p2-f-sep {
  color: #C9A44A;
  padding: 0 4px;
  font-size: 7px;
}
.p2-footer-brand {
  width: 100%;
  border-collapse: collapse;
  margin-top: 3px;
  border-top: 1px solid #E8DFC8;
}
.p2-footer-brand td {
  vertical-align: middle;
  padding: 3px 0 0 0;
  font-size: 7.5px;
  color: #6B645A;
  line-height: 1.25;
}
.p2-footer-brand .brand-cell {
  text-align: left;
  padding-right: 12px;
  white-space: nowrap;
}
.p2-footer-brand .brand-cell strong { color: #2A2521; }
/* Reserved column so canvas page-index never overlaps contact/ICE text */
.p2-footer-brand .page-slot {
  width: 95px;
  text-align: right;
  white-space: nowrap;
  padding: 0;
}
.dot { color: #C9A44A; padding: 0 5px; }
</style>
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
    $issueDate = $formatDate($quotation->date ?: $quotation->created_at);
    $validity = (int) ($quotation->validity_days ?: $settings->quotation_validity ?: 30);
    $vatPct = (int) round(((float) $quotation->vat_rate) * 100);
    $deposit = (int) ($quotation->deposit_percentage ?? 50);
    $clientLabel = $customer?->company_name ?: ($customer?->contact_name ?: 'Client Particulier');
    $clientContact = ($customer?->company_name && $customer?->contact_name) ? $customer->contact_name : null;
    $deliveryIncluded = (bool) $quotation->delivery_included || (float) $deliveryDisplay <= 0;
    $itemCount = $items->count();
    $rowPad = $itemCount <= 2 ? '11px' : ($itemCount <= 4 ? '8px' : '6px');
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

    // DomPDF-safe 8×8 PNG icons (SVG sizing is unreliable in DomPDF)
    $pngIcon = static function (callable $draw): string {
        $im = imagecreatetruecolor(16, 16);
        imagesavealpha($im, true);
        $transparent = imagecolorallocatealpha($im, 0, 0, 0, 127);
        imagefill($im, 0, 0, $transparent);
        $draw($im);
        ob_start();
        imagepng($im);
        $bin = ob_get_clean();
        imagedestroy($im);

        return 'data:image/png;base64,'.base64_encode($bin ?: '');
    };

    $icoPin = $pngIcon(static function ($im): void {
        $gold = imagecolorallocate($im, 201, 164, 74);
        imagefilledellipse($im, 8, 7, 10, 10, $gold);
        $hole = imagecolorallocatealpha($im, 0, 0, 0, 127);
        imagefilledellipse($im, 8, 7, 4, 4, $hole);
        imagefilledpolygon($im, [8, 15, 4, 9, 12, 9], $gold);
    });
    $icoWa = $pngIcon(static function ($im): void {
        $green = imagecolorallocate($im, 37, 211, 102);
        $white = imagecolorallocate($im, 255, 255, 255);
        imagefilledellipse($im, 8, 8, 14, 14, $green);
        imagefilledpolygon($im, [4, 14, 6, 11, 8, 12], $green);
        imageline($im, 5, 8, 7, 10, $white);
        imageline($im, 7, 10, 11, 6, $white);
    });
    $icoIg = $pngIcon(static function ($im): void {
        $pink = imagecolorallocate($im, 228, 64, 95);
        imagerectangle($im, 2, 2, 13, 13, $pink);
        imagerectangle($im, 3, 3, 12, 12, $pink);
        imageellipse($im, 8, 8, 6, 6, $pink);
        imagefilledellipse($im, 11, 5, 2, 2, $pink);
    });
@endphp

{{-- ===================== PAGE 1 — COVER ===================== --}}
<div class="page page-1">
  <table class="gold-top" cellspacing="0" cellpadding="0"><tr>
    <td class="g1"></td><td class="g2"></td><td class="g3"></td><td class="g4"></td><td class="g5"></td>
  </tr></table>

  <div class="p1-pad">
    <table class="hdr" cellspacing="0" cellpadding="0">
      <tr>
        <td style="width:42%;">
          @if($logoSrc)
            <img class="logo" src="{{ $logoSrc }}" alt="GROUPE DIVANYA LUXURY">
          @else
            <div style="font-size:20px;font-weight:700;letter-spacing:.18em;color:#C9A44A;padding-left:2px;">DIVANYA</div>
            <div style="font-size:9px;letter-spacing:.3em;padding-left:2px;">LUXURY</div>
          @endif
        </td>
        <td style="width:58%;">
          <h1 class="prop-title">PROPOSITION DE PRIX</h1>
          <table class="meta-table" cellspacing="0" cellpadding="0" align="right">
            <tr>
              <td class="meta-label">DATE D'ÉMISSION</td>
              <td class="meta-value">{{ $issueDate }}</td>
            </tr>
            <tr>
              <td class="meta-label">DURÉE DE VALIDITÉ DE L'OFFRE</td>
              <td class="meta-value">{{ $validity }} jours</td>
            </tr>
            <tr>
              <td class="meta-label">NUMÉRO DE DEVIS</td>
              <td class="meta-value">{{ $quotation->quotation_number }}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </div>

  <div class="p1-body-pad">
    <table class="edition" cellspacing="0" cellpadding="0">
      <tr>
        <td class="edition-label">ÉDITION LUXE &amp; AMÉNAGEMENT</td>
        <td class="edition-line">&nbsp;</td>
        <td class="edition-diamond">✦</td>
      </tr>
    </table>

    <div class="kicker">
      <span class="kicker-line">&nbsp;</span><span class="kicker-text">Présentation</span>
    </div>
    <h2 class="hero">L'ART D'AMÉNAGER VOS ESPACES</h2>
    <div class="hero-underline">&nbsp;</div>

    <table class="split" cellspacing="0" cellpadding="0">
      <tr>
        <td class="split-copy copy">
          @foreach($presentation as $p)
            <p>{{ $p }}</p>
          @endforeach
          <p class="sign">DIVANYA — L’art d’aménager vos espaces avec élégance.</p>
        </td>
        <td class="split-frame">
          <div class="frame">
            <div class="frame-img">
              @if($showroomSrc)
                <img src="{{ $showroomSrc }}" alt="COLLECTION PRESTIGE">
              @endif
            </div>
            <table class="collection" cellspacing="0" cellpadding="0">
              <tr>
                <td class="tick">&nbsp;</td>
                <td>COLLECTION PRESTIGE</td>
                <td class="tick">&nbsp;</td>
              </tr>
            </table>
          </div>
        </td>
      </tr>
    </table>
  </div>
</div>

{{-- ===================== PAGES 2+ — ARTICLES (conditions et total sur la dernière) ===================== --}}
@foreach($itemPages as $pageItems)
<div class="page page-2">
  <table class="p2-sheet" cellspacing="0" cellpadding="0">
    <tr>
      <td class="p2-sheet-main">
        <table class="gold-top" cellspacing="0" cellpadding="0"><tr>
          <td class="g1"></td><td class="g2"></td><td class="g3"></td><td class="g4"></td><td class="g5"></td>
        </tr></table>

        <div class="p2-pad">
          <table class="p2-header" cellspacing="0" cellpadding="0">
            <tr>
              <td style="width:34%;">
                @if($logoSrc)
                  <img class="logo-sm" src="{{ $logoSrc }}" alt="DIVANYA">
                @else
                  <strong style="letter-spacing:.18em;color:#C9A44A;">DIVANYA</strong>
                @endif
              </td>
              <td style="width:66%;">
                <table class="p2-meta" cellspacing="0" cellpadding="0" align="right">
                  <tr>
                    <td class="lbl">DATE D'ÉMISSION</td>
                    <td class="val">{{ $issueDate }}</td>
                  </tr>
                  <tr>
                    <td class="lbl">DURÉE DE VALIDITÉ DE L'OFFRE</td>
                    <td class="val">{{ $validity }} jours</td>
                  </tr>
                  <tr>
                    <td class="lbl">NUMÉRO DE DEVIS</td>
                    <td class="val">{{ $quotation->quotation_number }}</td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </div>

        <div class="p2-main-pad">
    @if($loop->first)
    <div class="client">
      <table cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;">
        <tr>
          <td>
            <span class="client-kicker">✦ Client</span>
            <span class="client-name">{{ $clientLabel }}</span>
            @if($clientContact)
              <span class="client-contact">— {{ $clientContact }}</span>
            @endif
          </td>
        </tr>
      </table>
      <table class="client-grid" cellspacing="0" cellpadding="0">
        <tr>
          <td><span class="gold-ico">☎</span><strong>{{ $customer?->phone ?: '—' }}</strong></td>
          <td><span class="gold-ico">✉</span>{{ $customer?->email ?: '—' }}</td>
          <td><span class="gold-ico">⌖</span>{{ collect([$customer?->address, $customer?->city])->filter()->implode(', ') ?: 'Casablanca, Maroc' }}</td>
        </tr>
      </table>
    </div>

    @endif

    @if($pageItems->isNotEmpty() || $items->isEmpty())
    <div class="table-wrap">
      <table class="items" cellspacing="0" cellpadding="0">
        <thead>
          <tr>
            <th class="th-c" style="width:58px;">APERÇU</th>
            <th>DÉSIGNATION</th>
            <th class="th-c" style="width:44px;">QTÉ</th>
            <th class="th-r" style="width:110px;">PRIX UNITAIRE TTC</th>
            <th class="th-c" style="width:68px;">REMISE %</th>
            <th class="th-r" style="width:110px;">PRIX FINAL TTC</th>
          </tr>
        </thead>
        <tbody>
          @forelse($pageItems as $item)
            @php
              $unitTtc = (float) ($item->unit_price_ttc ?? 0);
              $finalTtc = (float) ($item->final_price_ttc ?? 0);
              $discount = (float) ($item->discount_percent ?? 0);
            @endphp
            <tr>
              <td class="td-c" style="padding-top:{{ $rowPad }};padding-bottom:{{ $rowPad }};">
                <div class="thumb" style="width:{{ $thumbW }};height:{{ $thumbH }};">
                  @if(!empty($item->pdf_image_src))
                    <img src="{{ $item->pdf_image_src }}" alt="" style="width:{{ $thumbW }};height:{{ $thumbH }};">
                  @else
                    <span style="line-height:{{ $thumbH }};">DIV</span>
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
              <td class="td-c" style="font-weight:700;color:{{ $discount > 0 ? '#2F6B4F' : '#9E988E' }};padding-top:{{ $rowPad }};padding-bottom:{{ $rowPad }};">
                {{ $discount > 0 ? number_format($discount, 0).' %' : '—' }}
              </td>
              <td class="td-r" style="font-weight:700;color:#8C7A5D;padding-top:{{ $rowPad }};padding-bottom:{{ $rowPad }};">{{ $fmt($finalTtc) }}</td>
            </tr>
          @empty
            <tr><td colspan="6" style="text-align:center;color:#8C7A5D;padding:18px;">Aucun article</td></tr>
          @endforelse
        </tbody>
      </table>
    </div>
    @endif

    @if($loop->last)
    <table class="bottom" cellspacing="0" cellpadding="0">
      <tr>
        <td class="bottom-left">
          <div class="panel">
            <div class="panel-title">CONDITIONS GÉNÉRALES D’ACHAT</div>
            <p>Validité de l'offre : {{ $validity }} jours à compter de la date d'émission. Délais de livraison convenus selon disponibilité. Les commandes ne peuvent faire l'objet d'annulation après validation du devis.</p>
            <div class="eng-title">NOS ENGAGEMENTS</div>
            <table class="eng-grid" cellspacing="0" cellpadding="0">
              <tr>
                <td><span class="eng-check">✓</span>Sélection mobilier &amp; déco</td>
                <td><span class="eng-check">✓</span>Projets résidentiels &amp; pros</td>
              </tr>
              <tr>
                <td><span class="eng-check">✓</span>Conseil personnalisé</td>
                <td><span class="eng-check">✓</span>Suivi jusqu'à livraison</td>
              </tr>
            </table>
          </div>
          <div class="panel-white">
            <div class="panel-title muted">CONDITIONS DE RÈGLEMENT</div>
            <ul class="pay">
              <li><span class="pay-star">✦</span><strong>Acompte à la commande : {{ $deposit }}%</strong></li>
              <li><span class="pay-star">✦</span><strong>Solde avant la livraison.</strong></li>
              <li><span class="pay-star">✦</span><strong>Délais de livraison : {{ $quotation->delivery_delay ?: 'Selon disponibilité' }}</strong></li>
              @if (filled($settings->bank_rib))
                <li><span class="pay-star">✦</span><strong>Virement bancaire{{ filled($settings->bank_name) ? ' — '.$settings->bank_name : '' }}</strong><br>
                  <span class="pay-bank">RIB : {{ $settings->bank_rib }}</span>
                  @if (filled($settings->bank_iban) || filled($settings->bank_swift))
                    <br><span class="pay-bank small">{{ filled($settings->bank_iban) ? 'IBAN : '.$settings->bank_iban : '' }}{{ filled($settings->bank_iban) && filled($settings->bank_swift) ? ' · ' : '' }}{{ filled($settings->bank_swift) ? 'SWIFT : '.$settings->bank_swift : '' }}</span>
                  @endif
                </li>
              @endif
            </ul>
          </div>
          <div class="merci">
            <span class="merci-script">Merci</span>
            <span class="merci-sub">de votre confiance.</span>
          </div>
        </td>
        <td class="bottom-right">
          <div class="panel totals">
            <div class="panel-title">RÉCAPITULATIF DE L'OFFRE</div>
            <div class="hint">Prix nets en dirhams marocains (MAD)</div>
            <table class="t-row" cellspacing="0" cellpadding="0">
              <tr>
                <td class="t-label">TOTAL PRODUITS TTC</td>
                <td class="t-val">{{ $fmt($productsTotalTtc) }}</td>
              </tr>
            </table>
            <table class="t-row" cellspacing="0" cellpadding="0">
              <tr>
                <td class="t-label">Dont TVA Incluse ({{ $vatPct }}%)</td>
                <td class="t-val">{{ $fmt($quotation->vat_amount) }}</td>
              </tr>
            </table>
            <div class="delivery-box">
              <table class="t-row" cellspacing="0" cellpadding="0">
                <tr>
                  <td class="t-label">FRAIS DE LIVRAISON</td>
                  <td class="t-val {{ $deliveryIncluded ? 'green' : '' }}">{{ $deliveryIncluded ? 'Inclus' : $fmt($deliveryDisplay) }}</td>
                </tr>
              </table>
              <div class="delivery-note">* Livraison hors Casablanca est payante</div>
            </div>
            <div class="total-box">
              <table class="t-row" cellspacing="0" cellpadding="0">
                <tr>
                  <td class="total-label">TOTAL TTC</td>
                  <td class="total-hint">Net à régler</td>
                </tr>
              </table>
              <div class="total-amount">{{ $fmt($quotation->total_ttc) }}</div>
            </div>
          </div>
        </td>
      </tr>
    </table>
    @endif
  </div>
      </td>
    </tr>
    <tr>
      <td class="p2-sheet-foot">
        <div class="p2-footer">
          <table class="p2-footer-row" cellspacing="0" cellpadding="0">
            <tr>
              <td>
                <span class="p2-footer-unit"><a href="{{ $mapsUrl }}"><img class="p2-f-ico" src="{{ $icoPin }}" width="8" height="8" alt="">{{ $addressDisplay }}</a></span>
                <span class="p2-f-sep">✦</span>
                <span class="p2-footer-unit"><a href="mailto:{{ $email }}">✉ {{ $email }}</a></span>
                <span class="p2-f-sep">✦</span>
                <span class="p2-footer-unit">
                  @foreach($phones as $i => $phone)
                    @if($i === 0)☎ @endif
                    @if($i > 0)<span> / </span>@endif
                    <a href="tel:{{ preg_replace('/[^0-9+]/', '', $phone) }}">{{ $phone }}</a>
                  @endforeach
                </span>
              </td>
            </tr>
            <tr>
              <td>
                @if($wa1)
                  <span class="p2-footer-unit">
                    <a href="https://wa.me/{{ $wa1 }}"><img class="p2-f-ico" src="{{ $icoWa }}" width="8" height="8" alt="">{{ $settings->whatsapp_number ?: '0661153279' }}</a>
                    @if($wa2)
                      <span> / </span>
                      <a href="https://wa.me/{{ $wa2 }}">{{ $settings->whatsapp_number_2 }}</a>
                    @endif
                  </span>
                  <span class="p2-f-sep">✦</span>
                @endif
                <span class="p2-footer-unit"><a href="{{ $instagramUrl }}"><img class="p2-f-ico" src="{{ $icoIg }}" width="8" height="8" alt="">Instagram</a></span>
              </td>
            </tr>
          </table>
          <table class="p2-footer-brand" cellspacing="0" cellpadding="0">
            <tr>
              <td class="brand-cell">
                <strong>{{ $settings->company_name ?: 'GROUPE DIVANYA LUXURY' }}</strong>
                <span> · 4 ESPACES BOUTIQUES · ICE : </span>
                <strong>{{ $settings->ice }}</strong>
              </td>
              <td class="page-slot">&nbsp;</td>
            </tr>
          </table>
        </div>
      </td>
    </tr>
  </table>
</div>
@endforeach
</body>
</html>
