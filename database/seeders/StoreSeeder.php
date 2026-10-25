<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\StoreBanner;
use App\Models\StoreCollection;
use App\Models\StoreFeaturedProduct;
use App\Models\StoreMenuItem;
use App\Models\StoreSetting;
use App\Models\StoreSlide;
use App\Models\StoreTrustItem;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class StoreSeeder extends Seeder
{
    public function run(): void
    {
        if (StoreSetting::query()->exists()) {
            return;
        }

        DB::transaction(function (): void {
            StoreSetting::query()->create(StoreSetting::defaults());

            foreach ([
                ['DIVANYA LUXURY — L’ART D’HABITER', 'Des pièces d’exception pour votre intérieur', 'Tables, bergères, chaises et mobilier de caractère : composez un intérieur où l’élégance rencontre le confort.', 'Tables, bergères, chaises et mobilier de caractère : composez un intérieur où l’élégance rencontre le confort.', '/store/hero.jpg', 'Découvrir nos collections', '/boutique/produits', 'Visiter notre showroom', '/boutique/contact', 0],
                ['SALONS & CANAPÉS', 'Salons & canapés', 'Des lignes accueillantes pour des moments privilégiés.', 'Des lignes accueillantes pour des moments privilégiés.', '/store/mobilier-exterieur.jpg', 'Découvrir la collection', '/boutique/collections/pierre-souple', null, null, 1],
                ['BERGÈRES & FAUTEUILS', 'Bergères & fauteuils', 'Une présence singulière, une invitation au confort.', 'Une présence singulière, une invitation au confort.', '/store/pierre-souple.jpg', 'Découvrir la collection', '/boutique/collections/panneaux-muraux', null, null, 2],
                ['LIVRAISON', 'Livraison dans tout le Maroc', 'Vos pièces quittent le showroom et vous rejoignent partout au Maroc.', 'Vos pièces vous rejoignent partout au Maroc.', '/store/livraison.jpg', 'Découvrir nos collections', '/boutique/produits', 'Visiter notre showroom', '/boutique/contact', 3],
                ['ARTICLES PREMIUM', 'Des pièces choisies', 'Tables, bergères et assises sélectionnées pour leur présence et leur confort.', 'Des pièces choisies pour leur présence et leur confort.', '/store/premium.jpg', 'Voir toute la sélection', '/boutique/produits', null, null, 4],
            ] as [$eyebrow, $title, $subtitle, $mobile, $image, $primary, $primaryHref, $secondary, $secondaryHref, $sort]) {
                StoreSlide::query()->create([
                    'eyebrow' => $eyebrow,
                    'title' => $title,
                    'subtitle' => $subtitle,
                    'mobile_subtitle' => $mobile,
                    'image' => $image,
                    'primary_label' => $primary,
                    'primary_href' => $primaryHref,
                    'secondary_label' => $secondary,
                    'secondary_href' => $secondaryHref,
                    'sort_order' => $sort,
                    'is_active' => true,
                ]);
            }

            foreach ([
                ['Salons & canapés', 'pierre-souple', 'Des lignes accueillantes pour des moments privilégiés.', '/store/pierre-souple.jpg', 'Salon', 0],
                ['Bergères & fauteuils', 'panneaux-muraux', 'Une présence singulière, une invitation au confort.', '/store/panneaux-muraux.jpg', 'Luminaires & Déco', 1],
                ['Tables à manger & chaises', 'mobilier-exterieur', 'Le plaisir de recevoir autour d’un ensemble raffiné.', '/store/mobilier-exterieur.jpg', 'Salle à manger', 2],
            ] as [$name, $slug, $description, $image, $category, $sort]) {
                StoreCollection::query()->create([
                    'name' => $name,
                    'slug' => $slug,
                    'description' => $description,
                    'image' => $image,
                    'product_category' => $category,
                    'sort_order' => $sort,
                    'is_active' => true,
                    'show_on_home' => true,
                ]);
            }

            foreach ([
                ['prod-1', 'Nouveau', 0],
                ['prod-2', 'Best-seller', 1],
                ['prod-3', null, 2],
                ['prod-4', null, 3],
                ['prod-5', null, 4],
                ['prod-6', 'Nouveau', 5],
            ] as [$productId, $badge, $sort]) {
                if (! Product::query()->whereKey($productId)->exists()) {
                    continue;
                }
                StoreFeaturedProduct::query()->create([
                    'product_id' => $productId,
                    'badge' => $badge,
                    'sort_order' => $sort,
                ]);
            }

            StoreBanner::query()->create([
                'slot' => 'inspirations',
                'title' => 'Un intérieur qui vous ressemble',
                'mobile_title' => 'Un intérieur qui vous ressemble',
                'subtitle' => 'Jeux de matières, teintes apaisantes et associations audacieuses : découvrez de nouvelles idées pour composer votre univers.',
                'image' => '/store/inspirations.jpg',
                'cta_label' => 'Trouver l’inspiration',
                'cta_href' => '/boutique/inspirations',
                'points' => [],
                'is_active' => true,
            ]);

            StoreBanner::query()->create([
                'slot' => 'professionnels',
                'title' => 'Votre prochain coup de cœur vous attend à Casablanca',
                'body' => 'Découvrez les matières, appréciez les proportions et imaginez chaque pièce chez vous. Notre équipe vous accompagne dans vos choix.',
                'image' => '/store/villa.jpg',
                'cta_label' => 'Nous rendre visite',
                'cta_href' => '/boutique/contact',
                'points' => [],
                'is_active' => true,
            ]);

            foreach ([
                ['Accueil', '/boutique', 'link', 0],
                ['Collections', '/boutique/produits', 'link', 1],
                ['Nouveautés', '/boutique#selection', 'link', 2],
                ['Inspirations', '/boutique/inspirations', 'link', 3],
                ['Notre univers', '/boutique/a-propos', 'link', 4],
                ['Contact', '/boutique/contact', 'link', 5],
                ['Demander un devis', '/boutique/professionnels', 'cta', 6],
            ] as [$label, $href, $style, $sort]) {
                StoreMenuItem::query()->create([
                    'label' => $label,
                    'href' => $href,
                    'style' => $style,
                    'sort_order' => $sort,
                    'is_active' => true,
                ]);
            }

            foreach ([
                ['truck', 'Livraison dans tout le Maroc', 'À domicile', 0],
                ['shield', 'Paiement sécurisé', 'En showroom', 1],
                ['gem', 'Articles Premium', 'Sélection du showroom', 2],
            ] as [$icon, $title, $subtitle, $sort]) {
                StoreTrustItem::query()->create([
                    'icon' => $icon,
                    'title' => $title,
                    'subtitle' => $subtitle,
                    'sort_order' => $sort,
                    'is_active' => true,
                ]);
            }
        });
    }
}
