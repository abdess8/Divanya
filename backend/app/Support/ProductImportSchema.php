<?php

namespace App\Support;

/**
 * Canonical Divanya product import schema derived from the Product model / ProductRequest.
 */
class ProductImportSchema
{
    public const MAX_ROWS = 5000;

    public const MAX_FILE_BYTES = 25 * 1024 * 1024;

    public const ALLOWED_EXTENSIONS = ['xlsx', 'xls', 'csv'];

    public const ALLOWED_MIME_TYPES = [
        'text/csv',
        'text/plain',
        'application/csv',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/octet-stream',
    ];

    /**
     * @return list<array{
     *   key: string,
     *   label: string,
     *   required: bool,
     *   type: string,
     *   aliases: list<string>,
     *   db_column: string,
     *   max?: int
     * }>
     */
    public static function fields(): array
    {
        return [
            [
                'key' => 'reference',
                'label' => 'Référence',
                'required' => true,
                'type' => 'string',
                'db_column' => 'reference',
                'max' => 100,
                'aliases' => ['reference', 'référence', 'ref', 'sku', 'code', 'product_code', 'code produit'],
            ],
            [
                'key' => 'title',
                'label' => 'Nom du produit',
                'required' => true,
                'type' => 'string',
                'db_column' => 'title',
                'max' => 255,
                'aliases' => [
                    'title', 'titre', 'name', 'nom', 'nom produit', 'product', 'product name',
                    'produit', 'designation', 'désignation',
                    // Client catalogue uses DESCRIPTION as the product name.
                    'description', 'desc',
                ],
            ],
            [
                'key' => 'selling_price_ht',
                'label' => 'Prix HT',
                'required' => false,
                'type' => 'number',
                'db_column' => 'selling_price_ht',
                'aliases' => [
                    'selling_price_ht', 'price_ht', 'prix_ht', 'prix ht', 'prixht',
                    'price excl. tax', 'price excl tax', 'sellingpriceht', 'prixht_mad',
                    // Client catalogue column.
                    'prix', 'price', 'tarif',
                ],
            ],
            [
                'key' => 'selling_price_ttc',
                'label' => 'Prix TTC',
                'required' => false,
                'type' => 'number',
                'db_column' => 'selling_price_ttc',
                'aliases' => ['selling_price_ttc', 'price_ttc', 'prix_ttc', 'prix ttc', 'prixttc', 'sellingpricettc'],
            ],
            [
                'key' => 'image',
                'label' => 'Images',
                'required' => false,
                'type' => 'string',
                'db_column' => 'image',
                'max' => 10000,
                'aliases' => [
                    'images', 'image', 'image_url', 'imageurl', 'photo', 'photos',
                    'url photo', 'url_image', 'picture', 'pictures', 'img', 'visuel',
                ],
            ],
            [
                'key' => 'category',
                'label' => 'Catégorie',
                'required' => false,
                'type' => 'string',
                'db_column' => 'category',
                'max' => 100,
                'aliases' => ['category', 'categorie', 'catégorie', 'famille'],
            ],
            [
                'key' => 'subcategory',
                'label' => 'Sous-catégorie',
                'required' => false,
                'type' => 'string',
                'db_column' => 'subcategory',
                'max' => 100,
                'aliases' => ['subcategory', 'sous_categorie', 'sous-categorie', 'sous-catégorie', 'sous categorie'],
            ],
            [
                'key' => 'description',
                'label' => 'Description',
                'required' => false,
                'type' => 'string',
                'db_column' => 'description',
                'max' => 10000,
                'aliases' => ['description', 'desc', 'long description'],
            ],
            [
                'key' => 'short_description',
                'label' => 'Description courte',
                'required' => false,
                'type' => 'string',
                'db_column' => 'short_description',
                'max' => 1000,
                'aliases' => ['short_description', 'short description', 'description courte'],
            ],
            [
                'key' => 'unit',
                'label' => 'Unité',
                'required' => false,
                'type' => 'string',
                'db_column' => 'unit',
                'max' => 50,
                'aliases' => ['unit', 'unite', 'unité', 'uom'],
            ],
            [
                'key' => 'purchase_price',
                'label' => 'Prix d\'achat',
                'required' => false,
                'type' => 'number',
                'db_column' => 'purchase_price',
                'aliases' => ['purchase_price', 'purchaseprice', 'prix_achat', 'prix achat', 'cout', 'coût', 'cost'],
            ],
            [
                'key' => 'vat',
                'label' => 'TVA',
                'required' => false,
                'type' => 'vat',
                'db_column' => 'vat',
                'aliases' => ['vat', 'tva', 'tax', 'tax_rate', 'taux tva'],
            ],
            [
                'key' => 'dimensions',
                'label' => 'Dimensions',
                'required' => false,
                'type' => 'string',
                'db_column' => 'dimensions',
                'max' => 255,
                'aliases' => ['dimensions', 'dimension', 'taille', 'size'],
            ],
            [
                'key' => 'material',
                'label' => 'Matière',
                'required' => false,
                'type' => 'string',
                'db_column' => 'material',
                'max' => 255,
                'aliases' => ['material', 'matiere', 'matière', 'matiere'],
            ],
            [
                'key' => 'color',
                'label' => 'Couleur',
                'required' => false,
                'type' => 'string',
                'db_column' => 'color',
                'max' => 255,
                'aliases' => ['color', 'couleur', 'colour'],
            ],
            [
                'key' => 'brand',
                'label' => 'Marque',
                'required' => false,
                'type' => 'string',
                'db_column' => 'brand',
                'max' => 255,
                'aliases' => ['brand', 'marque'],
            ],
            [
                'key' => 'stock_status',
                'label' => 'Statut stock',
                'required' => false,
                'type' => 'string',
                'db_column' => 'stock_status',
                'max' => 100,
                'aliases' => ['stock_status', 'stock', 'statut', 'statut stock', 'statutstock', 'availability'],
            ],
            [
                'key' => 'active',
                'label' => 'Actif',
                'required' => false,
                'type' => 'boolean',
                'db_column' => 'active',
                'aliases' => ['active', 'actif', 'enabled', 'publie', 'publié'],
            ],
        ];
    }

    /**
     * @return list<string>
     */
    public static function requiredKeys(): array
    {
        return array_values(array_map(
            fn (array $field) => $field['key'],
            array_filter(self::fields(), fn (array $field) => $field['required'])
        ));
    }

    /**
     * @return array<string, array{key: string, label: string, required: bool, type: string, aliases: list<string>, db_column: string, max?: int}>
     */
    public static function keyed(): array
    {
        $keyed = [];
        foreach (self::fields() as $field) {
            $keyed[$field['key']] = $field;
        }

        return $keyed;
    }

    /**
     * Sample rows for the official template.
     *
     * @return list<array<string, mixed>>
     */
    public static function sampleRows(): array
    {
        return [
            [
                'reference' => 'DIV-SAL-010',
                'title' => 'Canapé 3 Places Velours Noir Divanya',
                'selling_price_ttc' => 19800,
                'image' => '',
                'selling_price_ht' => 16500,
                'category' => 'Salon',
                'subcategory' => 'Canapés',
                'description' => 'Structure en hêtre massif verni noir mat, velours côtelé italien.',
                'short_description' => 'Canapé velours noir 3 places',
                'unit' => 'Pièce',
                'purchase_price' => 9000,
                'vat' => 0.20,
                'dimensions' => '240 x 95 x 85 cm',
                'material' => 'Velours & Hêtre',
                'color' => 'Noir & Or',
                'brand' => 'DIVANYA Luxury',
                'stock_status' => 'En stock',
                'active' => true,
            ],
            [
                'reference' => 'DIV-SAM-008',
                'title' => 'Table Salle à Manger Marbre Sahara Noir',
                'selling_price_ttc' => 28800,
                'image' => '',
                'selling_price_ht' => 24000,
                'category' => 'Salle à manger',
                'subcategory' => 'Tables',
                'description' => 'Plateau marbre poli biseauté 30mm, piètement laiton brossé.',
                'short_description' => 'Table marbre Sahara noir',
                'unit' => 'Pièce',
                'purchase_price' => 14000,
                'vat' => 0.20,
                'dimensions' => '220 x 110 x 76 cm',
                'material' => 'Marbre Noir & Laiton',
                'color' => 'Noir Sahara & Or',
                'brand' => 'DIVANYA Luxury',
                'stock_status' => 'Sur commande',
                'active' => true,
            ],
        ];
    }

    public static function normalizeHeader(string $header): string
    {
        $normalized = mb_strtolower(trim($header));
        $normalized = str_replace(['_', '-'], ' ', $normalized);
        $normalized = preg_replace('/\s+/', ' ', $normalized) ?? $normalized;

        return $normalized;
    }

    /**
     * Columns that may share the same spreadsheet header (client DESCRIPTION → title + description).
     *
     * @return list<list<string>>
     */
    public static function shareableColumnGroups(): array
    {
        return [
            ['title', 'description'],
        ];
    }

    public static function columnsMayShare(string $fieldA, string $fieldB): bool
    {
        foreach (self::shareableColumnGroups() as $group) {
            if (in_array($fieldA, $group, true) && in_array($fieldB, $group, true)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Auto-map spreadsheet headers to canonical keys.
     *
     * Exact alias matches are applied first (all fields), then fuzzy matches.
     * Client files (REFERENCE | DESCRIPTION | PRIX | IMAGES) map DESCRIPTION to both
     * title and description without consuming the column twice incorrectly.
     *
     * @param  list<string>  $headers
     * @return array{mapping: array<string, string|null>, confidence: array<string, string>}
     */
    public static function autoMap(array $headers): array
    {
        $mapping = [];
        $confidence = [];
        foreach (self::fields() as $field) {
            $mapping[$field['key']] = null;
            $confidence[$field['key']] = 'none';
        }

        $usedHeaders = [];

        // Pass 1: exact alias / key matches (high confidence).
        foreach (self::fields() as $field) {
            $aliases = array_map(fn (string $alias) => self::normalizeHeader($alias), $field['aliases']);
            $keyNorm = self::normalizeHeader($field['key']);

            foreach ($headers as $header) {
                if (in_array($header, $usedHeaders, true) && ! self::headerReusableFor($field['key'], $header, $mapping)) {
                    continue;
                }

                $normalized = self::normalizeHeader($header);
                if ($normalized === $keyNorm || in_array($normalized, $aliases, true)) {
                    $mapping[$field['key']] = $header;
                    $confidence[$field['key']] = 'high';
                    if (! in_array($header, $usedHeaders, true)) {
                        $usedHeaders[] = $header;
                    }
                    break;
                }
            }
        }

        // Pass 2: fuzzy / contains matches for remaining fields.
        foreach (self::fields() as $field) {
            if ($mapping[$field['key']] !== null) {
                continue;
            }

            $aliases = array_map(fn (string $alias) => self::normalizeHeader($alias), $field['aliases']);
            foreach ($headers as $header) {
                if (in_array($header, $usedHeaders, true) && ! self::headerReusableFor($field['key'], $header, $mapping)) {
                    continue;
                }

                $normalized = self::normalizeHeader($header);
                foreach ($aliases as $alias) {
                    // Avoid overly short fuzzy matches (e.g. "prix" matching inside "prix ttc" already taken).
                    if ($alias === '' || mb_strlen($alias) < 3) {
                        continue;
                    }
                    if (str_contains($normalized, $alias) || (mb_strlen($normalized) >= 3 && str_contains($alias, $normalized))) {
                        $mapping[$field['key']] = $header;
                        $confidence[$field['key']] = 'medium';
                        if (! in_array($header, $usedHeaders, true)) {
                            $usedHeaders[] = $header;
                        }
                        break 2;
                    }
                }
            }
        }

        // Client format: DESCRIPTION also fills description when it was used as title.
        if (
            ($mapping['title'] ?? null) !== null
            && ($mapping['description'] ?? null) === null
            && in_array(self::normalizeHeader((string) $mapping['title']), ['description', 'desc'], true)
        ) {
            $mapping['description'] = $mapping['title'];
            $confidence['description'] = 'high';
        }

        return ['mapping' => $mapping, 'confidence' => $confidence];
    }

    /**
     * @param  array<string, string|null>  $mapping
     */
    private static function headerReusableFor(string $fieldKey, string $header, array $mapping): bool
    {
        foreach ($mapping as $otherKey => $mappedHeader) {
            if ($mappedHeader === $header && self::columnsMayShare($fieldKey, (string) $otherKey)) {
                return true;
            }
        }

        return false;
    }
}
