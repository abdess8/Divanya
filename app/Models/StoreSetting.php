<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StoreSetting extends Model
{
    protected $guarded = [];

    public $incrementing = false;

    protected $keyType = 'int';

    public static function defaults(): array
    {
        return [
            'brand_name' => 'Divanya Luxury',
            'brand_subtitle' => 'LUXURY',
            'search_placeholder' => 'Rechercher un meuble, une collection…',
            'currency_label' => 'DH',
            'contact_email' => 'info@divanya.ma',
            'contact_phone' => '05 22 98 67 97',
            'contact_address' => '19, Rue Mohamed Abdou (Palmiers)',
            'contact_city' => 'Casablanca',
            'about_title' => 'Le goût des beaux intérieurs',
            'about_body' => 'Chez Divanya Luxury, nous pensons le mobilier comme une rencontre entre style, confort et personnalité. Explorez nos collections et trouvez les pièces qui donneront une nouvelle dimension à votre intérieur.',
            'pro_title' => 'Professionnels',
            'pro_intro' => 'Architectes, décorateurs, promoteurs, hôtels et revendeurs.',
            'pro_points' => ['Tarifs professionnels', 'Devis rapides', 'Accompagnement sur mesure'],
            'section_kicker' => 'NOTRE SÉLECTION',
            'section_title' => 'Nos pièces coups de cœur',
            'collections_title' => 'L’élégance, dans chaque détail',
            'footer_text' => 'L’élégance prend place chez vous.',
        ];
    }

    public static function current(): self
    {
        return static::query()->first() ?? static::query()->create(static::defaults());
    }

    protected static function booted(): void
    {
        static::creating(function (self $settings): void {
            $settings->id ??= 1;
        });
    }

    protected function casts(): array
    {
        return [
            'pro_points' => 'array',
        ];
    }
}
