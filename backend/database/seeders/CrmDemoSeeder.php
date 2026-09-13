<?php

namespace Database\Seeders;

use App\Models\AuditLog;
use App\Models\CompanySetting;
use App\Models\Customer;
use App\Models\Opportunity;
use App\Models\Product;
use App\Models\Quotation;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;

class CrmDemoSeeder extends Seeder
{
    public const DEMO_PASSWORD = 'DivanyaDemo2026!';

    public function run(): void
    {
        $this->call(RbacSeeder::class);
        $this->seedUsers();
        $this->seedProducts();
        $this->seedCustomers();
        $this->seedOpportunities();
        $this->seedQuotations();
        $this->seedCompanySettings();
        $this->seedAuditLogs();
    }

    private function seedUsers(): void
    {
        $roles = Role::query()->pluck('id', 'slug');
        $password = env('DIVANYA_ADMIN_PASSWORD', self::DEMO_PASSWORD);

        foreach ([
            ['id' => 'usr-1', 'first_name' => 'Salma', 'last_name' => 'Benjelloun', 'email' => 'directrice@divanya.ma', 'role' => 'superadmin', 'phone' => '+212 6 61 88 99 00', 'created_at' => '2025-01-10 00:00:00'],
            ['id' => 'usr-2', 'first_name' => 'Yassine', 'last_name' => 'Mansouri', 'email' => 'commercial@divanya.ma', 'role' => 'sales', 'phone' => '+212 6 98 76 54 32', 'created_at' => '2025-02-01 00:00:00'],
            ['id' => 'usr-3', 'first_name' => 'Kenza', 'last_name' => 'Alami', 'email' => 'kenza@divanya.ma', 'role' => 'sales', 'phone' => '+212 6 77 44 22 11', 'created_at' => '2025-03-15 00:00:00'],
        ] as $user) {
            $slug = $user['role'];
            unset($user['role']);
            User::query()->create($user + [
                'name' => $user['first_name'].' '.$user['last_name'],
                'role_id' => $roles[$slug],
                'password' => $password,
                'active' => true,
                'updated_at' => $user['created_at'],
            ]);
        }
    }

    private function seedProducts(): void
    {
        $products = [
            ['prod-1', 'DIV-SOF-001', 'CANAPÉ MODULAIRE ÉLÉGANCE', 'Salon', 'Canapés', 'Canapé modulable 3 places, revêtement tissu premium italien haute résistance. Structure en hêtre massif.', 'Canapé modulable 3 places • Tissu premium • Couleur beige', 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80', ['https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=800&q=80'], 5200, 8500, 10200, '280 x 105 x 82 cm', 'Tissu premium bouclé & Hêtre massif', 'Beige Écru', 'DIVANYA Signature', 'En stock', '2025-01-15', '2025-05-10'],
            ['prod-2', 'DIV-TAB-002', 'TABLE BASSE LUXOR', 'Salon', 'Tables basses', 'Table basse bi-plateau en marbre de Carrare blanc poli et structure métal noir mat poudré au four.', 'Table basse en marbre • Structure métal noir mat • 120x70x35 cm', 'https://images.unsplash.com/photo-1533090161767-e6ffed986b88?auto=format&fit=crop&w=800&q=80', null, 1900, 3200, 3840, '120 x 70 x 35 cm', 'Marbre poli & Acier thermolaqué', 'Marbre blanc veiné & Noir mat', 'DIVANYA Atelier', 'En stock', '2025-01-18', '2025-04-12'],
            ['prod-3', 'DIV-ARM-003', 'FAUTEUIL DESIGN MILAN', 'Salon', 'Fauteuils', 'Fauteuil design ergonomique italien avec piétement fuselé en chêne teinté noir et assise en tissu texturé haut de gamme.', 'Fauteuil design italien • Tissu haut de gamme • Couleur gris clair', 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=80', null, 1650, 2900, 3480, '84 x 82 x 78 cm', 'Tissu chiné & Piètement chêne massif noir', 'Gris Clair Poudré', 'DIVANYA Milano', 'En stock', '2025-01-20', '2025-05-18'],
            ['prod-4', 'DIV-DIN-004', 'TABLE À MANGER VENIZIA', 'Salle à manger', 'Tables de repas', 'Grande table à manger 6 à 8 places avec plateau en céramique aspect marbre Calacatta résistant aux rayures et à la chaleur.', 'Table 6 places • Plateau céramique effet marbre • Pieds métal noir', 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=800&q=80', null, 6100, 9800, 11760, '220 x 100 x 76 cm', 'Céramique Calacatta & Piétement mikado noir', 'Marbre Blanc & Pieds Noir', 'DIVANYA Signature', 'Sur commande (2-4 sem)', '2025-02-05', '2025-05-20'],
            ['prod-5', 'DIV-CHA-005', 'CHAISE DE SALLE À MANGER', 'Salle à manger', 'Chaises', 'Chaise capitonnée moderne avec surpiqûres en losange, rembourrage mousse haute résilience et pieds fins en métal époxy noir.', 'Chaise rembourrée • Revêtement tissu premium • Couleur taupe', 'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=800&q=80', null, 850, 1450, 1740, '52 x 58 x 86 cm', 'Tissu velours déperlant & Métal noir', 'Taupe Chaud', 'DIVANYA Milano', 'En stock', '2025-02-08', '2025-05-22'],
            ['prod-6', 'DIV-SOF-006', "CANAPÉ D'ANGLE CASABLANCA ROYAL", 'Salon', "Canapés d'angle", "Canapé d'angle panoramique de luxe avec méridienne profonde et détails en laiton brossé doré sur les accoudoirs.", "Canapé d'angle majestueux • Velours soyeux • Laiton doré", 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=800&q=80', null, 11000, 18500, 22200, '340 x 180 x 85 cm', 'Velours Royal & Laiton satiné', 'Vert Forêt & Or', 'DIVANYA Signature', 'Sur commande (2-4 sem)', '2025-03-01', '2025-05-24'],
            ['prod-7', 'DIV-DEC-007', 'LUSTRE SUSPENDU OR & GÉOMÉTRIE', 'Luminaires & Déco', 'Suspensions', 'Lustre architectural sculptural composé de cercles et triangles dorés suspendus avec éclairage LED indirect tamisé.', 'Suspension architecturale • Finition or brossé • LED blanc chaud', 'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=800&q=80', null, 2800, 4900, 5880, 'Diamètre 90 cm, Hauteur réglable', 'Laiton massif brossé & Diffuseurs acrylique', 'Or brossé mat', 'DIVANYA Atelier', 'En stock', '2025-03-10', '2025-05-25'],
            ['prod-8', 'DIV-OFF-008', 'BUREAU DIRECTION EXECUTIVE PRESTIGE', 'Bureau & Prestige', 'Bureaux', 'Bureau de direction exécutif avec retour intégré, tiroirs amortis et insert cuir pleine fleur noir avec passe-câbles invisibles.', 'Bureau direction • Noyer Canaletto & Cuir pleine fleur', 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=800&q=80', null, 7800, 12800, 15360, '220 x 95 x 75 cm', 'Noyer américain Canaletto, Cuir italien', 'Noyer foncé & Cuir noir', 'DIVANYA Atelier', 'Édition limitée', '2025-03-12', '2025-05-26'],
        ];

        foreach ($products as [$id, $reference, $title, $category, $subcategory, $description, $shortDescription, $image, $additionalImages, $purchasePrice, $sellingPriceHT, $sellingPriceTTC, $dimensions, $material, $color, $brand, $stockStatus, $createdAt, $updatedAt]) {
            Product::query()->create(compact('id', 'reference', 'title', 'category', 'subcategory', 'description', 'image', 'dimensions', 'material', 'color', 'brand') + [
                'short_description' => $shortDescription,
                'additional_images' => $additionalImages,
                'unit' => 'Pièce',
                'purchase_price' => $purchasePrice,
                'selling_price_ht' => $sellingPriceHT,
                'vat' => 0.20,
                'selling_price_ttc' => $sellingPriceTTC,
                'stock_status' => $stockStatus,
                'active' => true,
                'created_at' => $createdAt.' 00:00:00',
                'updated_at' => $updatedAt.' 00:00:00',
            ]);
        }
    }

    private function seedCustomers(): void
    {
        foreach ([
            ['id' => 'cust-1', 'company_name' => 'Kabbaj Architecture & Design', 'contact_name' => 'M. Mehdi Kabbaj', 'phone' => '+212 6 12 34 56 78', 'email' => 'contact@kabbaj-architecture.ma', 'address' => "Boulevard d'Anfa, Résidence Les Palmiers, 4ème étage", 'city' => 'Casablanca', 'ice' => '001948271000039', 'if_num' => '48291044', 'notes' => "Cabinet d'architecture d'intérieur haut de gamme pour villas à Anfa et Dar Bouazza.", 'assigned_to' => 'usr-2', 'created_at' => '2025-02-14 00:00:00'],
            ['id' => 'cust-2', 'company_name' => 'Atlas Luxury Hospitality', 'contact_name' => 'Mme Leila Benmansour', 'phone' => '+212 6 63 90 12 34', 'email' => 'l.benmansour@atlashospitality.ma', 'address' => 'Avenue Mohammed VI', 'city' => 'Marrakech', 'ice' => '002391048000088', 'if_num' => '72910482', 'notes' => "Projet d'aménagement suites et lounge pour hôtel boutique 5 étoiles.", 'assigned_to' => 'usr-2', 'created_at' => '2025-03-01 00:00:00'],
            ['id' => 'cust-3', 'company_name' => 'Villa Californie Prestige', 'contact_name' => 'M. Youssef El Amrani', 'phone' => '+212 6 71 55 44 33', 'email' => 'youssef.elamrani@gmail.com', 'address' => 'Rue des Jasmins, Quartier Californie', 'city' => 'Casablanca', 'ice' => '001889201000055', 'notes' => "Client particulier pour salon d'honneur et salle à manger villa contemporaine.", 'assigned_to' => 'usr-3', 'created_at' => '2025-04-10 00:00:00'],
            ['id' => 'cust-4', 'company_name' => 'Finance & Private Banking Advisory', 'contact_name' => 'Dr. Karim Tazi', 'phone' => '+212 6 65 33 22 11', 'email' => 'k.tazi@fpba-finance.com', 'address' => 'Casablanca Finance City (CFC), Tour CFC, Étage 14', 'city' => 'Casablanca', 'ice' => '003184920000012', 'if_num' => '66291033', 'notes' => 'Aménagement salon VIP et bureaux exécutifs.', 'assigned_to' => 'usr-1', 'created_at' => '2025-05-02 00:00:00'],
        ] as $customer) {
            Customer::query()->create($customer + ['updated_at' => $customer['created_at']]);
        }
    }

    private function seedOpportunities(): void
    {
        $opportunities = [
            ['opp-1', 'Aménagement Salon Villa Anfa', 'cust-1', 'Architecte', 'usr-2', 36000, 43200, 60, '2026-09-30', 'Devis envoyé', 'Prioritaire', 'Architecte partenaire', 'Sélection mobilier complet pour salon de réception et séjour contemporain (canapés modulaires, tables basses marbre, fauteuils design).', "Boulevard d'Anfa, Casablanca", 'Devis DEV-2026-0008 remis en main propre au showroom. Client très intéressé par le tissu bouclé écru.', null, "Aujourd'hui — 14:32", '2026-08-30', '2026-09-04'],
            ['opp-2', 'Mobilier Lounge & Chaises Suite VIP', 'cust-2', 'Hôtel', 'usr-2', 65000, 78000, 70, '2026-10-15', 'Négociation', 'Prioritaire', 'Recommandation', "Fourniture de 20 chaises de salle à manger premium et 4 ensembles salon pour l'espace lounge VIP de l'hôtel boutique.", 'Hivernage, Marrakech', 'Discussion en cours sur la remise volume de 5% et planning de livraison en 2 phases.', null, 'Hier — 11:00', '2026-08-18', '2026-09-03'],
            ['opp-3', 'Villa Californie — Réception & Salle à Manger', 'cust-3', 'Particulier', 'usr-3', 28500, 34200, 50, '2026-09-25', 'Devis à préparer', 'Haute', 'Showroom Casablanca', 'Table Venizia en céramique marbre et 8 chaises capitonnées assorties pour villa Californie.', 'Quartier Californie, Casablanca', "Client séduit par l'échantillon céramique Calacatta et le lustre architectural or brossé.", null, '02 sept. — 18:20', '2026-08-25', '2026-09-02'],
            ['opp-4', 'Salon VIP & Bureaux Exécutifs CFC', 'cust-4', 'Entreprise', 'usr-1', 31750, 38100, 100, '2026-08-30', 'Gagné', 'Normale', 'Recommandation', 'Fourniture bureau direction prestige en noyer Canaletto, chaises ergonomiques cuir et salon accueil VIP.', 'Tour CFC Étage 14, Casablanca', 'Acompte de 50% encaissé. Mobilier livré et installé avec procès-verbal de réception signé sans réserve.', null, '30 août — 17:00', '2026-08-05', '2026-08-30'],
            ['opp-5', 'Penthouse Marina — Salon & Terrasse Couverte', 'cust-1', 'Architecte', 'usr-2', 48000, 57600, 30, '2026-11-15', 'En discussion', 'Haute', 'Architecte partenaire', "Aménagement d'un penthouse de 350 m² à Casablanca Marina. Ligne épurée, finitions laiton et marbre.", 'Marina de Casablanca', "Présentation du catalogue aux maîtres d'ouvrage prévue la semaine prochaine.", null, '03 sept. — 10:15', '2026-09-01', '2026-09-03'],
            ['opp-6', 'Restaurant Gastronomique Le Cèdre', 'cust-2', 'Restaurant', 'usr-3', 52000, 62400, 20, '2026-12-01', 'Nouveau contact', 'Normale', 'Instagram', 'Mobilier pour 60 couverts, banquettes sur-mesure en velours côtelé et tables bistrot chêne.', 'Gauthier, Casablanca', 'Prise de contact via notre compte Instagram officiel.', null, '03 sept. — 16:45', '2026-09-03', '2026-09-03'],
            ['opp-7', 'Résidence Privée Dar Bouazza', 'cust-3', 'Particulier', 'usr-2', 19000, 22800, 15, '2026-10-30', 'Nouveau contact', 'Normale', 'Showroom Casablanca', "Canapé d'angle extérieur et table basse pour pool house.", 'Dar Bouazza, Casablanca', 'Visite spontanée au showroom le week-end dernier.', null, '02 sept. — 17:00', '2026-09-02', '2026-09-02'],
            ['opp-8', 'Boutique Hôtel Palm Oasis', 'cust-2', 'Hôtel', 'usr-1', 85000, 102000, 0, '2026-07-31', 'Perdu', 'Normale', 'Salon / Foire', 'Projet de rénovation de 12 suites junior.', 'Palmeraie, Marrakech', 'Le client exigeait une livraison sous 10 jours ouvrés que nos ateliers ne pouvaient pas garantir sans dégrader la finition artisanale.', 'Délai', '28 juil. — 15:20', '2026-07-10', '2026-07-28'],
        ];

        foreach ($opportunities as [$id, $projectName, $customerId, $clientType, $commercialId, $amountHT, $amountTTC, $probability, $closingDate, $status, $priority, $source, $description, $location, $notes, $lossReason, $lastActivity, $createdAt, $updatedAt]) {
            Opportunity::query()->create([
                'id' => $id, 'project_name' => $projectName, 'customer_id' => $customerId, 'client_type' => $clientType,
                'commercial_id' => $commercialId, 'estimated_amount_ht' => $amountHT, 'estimated_amount_ttc' => $amountTTC,
                'probability' => $probability, 'expected_closing_date' => $closingDate, 'status' => $status, 'priority' => $priority,
                'source' => $source, 'description' => $description, 'project_location' => $location, 'notes' => $notes,
                'loss_reason' => $lossReason, 'last_activity' => $lastActivity, 'archived' => false,
                'created_at' => $createdAt.' 00:00:00', 'updated_at' => $updatedAt.' 00:00:00',
            ]);
        }

        $activities = [
            ['act-1', 'opp-1', 'devis', 'Devis DEV-2026-0008 créé', 'Proposition commerciale A4 3 pages éditée et remise au client.', 'Yassine Mansouri', "Aujourd'hui — 14:32"],
            ['act-2', 'opp-1', 'appel', 'Client contacté par téléphone', 'Confirmation de rendez-vous pour la présentation des échantillons tissus.', 'Yassine Mansouri', 'Hier — 16:10'],
            ['act-3', 'opp-1', 'statut', 'Opportunité créée', 'Projet enregistré suite à la visite de M. Mehdi Kabbaj au showroom.', 'Yassine Mansouri', '01 sept. — 11:45'],
            ['act-4', 'opp-1', 'note', 'Client ajouté', 'Fiche société Kabbaj Architecture & Design créée.', 'Salma Benjelloun', '30 août — 09:20'],
            ['act-5', 'opp-2', 'reunion', 'Réunion de négociation', "Échange avec la directrice des achats sur les conditions de garantie et d'entretien.", 'Yassine Mansouri', 'Hier — 11:00'],
            ['act-6', 'opp-2', 'email', 'Envoi de la proposition tarifaire ajustée', 'Transmission du devis actualisé par email.', 'Yassine Mansouri', '02 sept. — 15:30'],
            ['act-7', 'opp-3', 'whatsapp', 'Échange WhatsApp avec M. El Amrani', 'Envoi des photos de réalisation similaires pour le lustre suspendu.', 'Kenza Alami', '02 sept. — 18:20'],
            ['act-8', 'opp-3', 'statut', 'Passé en devis à préparer', 'Métrés confirmés avec le client.', 'Kenza Alami', '01 sept. — 14:00'],
            ['act-9', 'opp-4', 'statut', 'Affaire conclue (Gagné)', "Contrat d'ameublement finalisé et acompte 50% reçu.", 'Salma Benjelloun', '30 août — 17:00'],
            ['act-10', 'opp-5', 'appel', 'Appel préparatoire', 'Calage des dimensions du grand salon traversant.', 'Yassine Mansouri', '03 sept. — 10:15'],
            ['act-11', 'opp-6', 'statut', 'Nouveau contact qualifié', 'Demande de catalogue professionnel et grille tarifaire.', 'Kenza Alami', '03 sept. — 16:45'],
            ['act-12', 'opp-7', 'note', 'Visite showroom enregistrée', 'Fiche contact complétée avec souhaits de coloris.', 'Yassine Mansouri', '02 sept. — 17:00'],
            ['act-13', 'opp-8', 'statut', 'Opportunité marquée comme Perdue', 'Motif : Délai de confection trop court pour nos standards de qualité.', 'Salma Benjelloun', '28 juil. — 15:20'],
        ];

        foreach ($activities as [$id, $opportunityId, $type, $title, $description, $user, $date]) {
            Opportunity::query()->findOrFail($opportunityId)->activities()->create(compact('id', 'type', 'title', 'description', 'user', 'date'));
        }

        foreach ([
            ['att-1', 'opp-1', 'Plan_Masse_Salon_Anfa.pdf', '2.4 MB', 'pdf', '#', '2026-08-28'],
            ['att-2', 'opp-1', 'Planche_Matières_Moodboard.jpg', '3.8 MB', 'image', '#', '2026-08-29'],
            ['att-3', 'opp-2', 'Cahier_Des_Charges_Mobilier_Hotel.pdf', '4.1 MB', 'pdf', '#', '2026-08-20'],
            ['att-4', 'opp-4', 'PV_Reception_CFC_Signe.pdf', '1.2 MB', 'pdf', '#', '2026-08-30'],
        ] as [$id, $opportunityId, $name, $size, $type, $url, $date]) {
            Opportunity::query()->findOrFail($opportunityId)->attachments()->create(compact('id', 'name', 'size', 'type', 'url', 'date'));
        }
    }

    private function seedQuotations(): void
    {
        $quotations = [
            ['id' => 'quot-1', 'quotation_number' => 'DEV-2026-0008', 'customer_id' => 'cust-1', 'commercial_id' => 'usr-2', 'opportunity_id' => 'opp-1', 'project_title' => 'Aménagement Salon & Espace Réception', 'delivery_location' => 'Casablanca, Maroc', 'date' => '03 septembre 2026', 'validity_days' => 30, 'status' => 'Envoyé', 'visual_mode' => 'luxury', 'delivery_fee' => 500, 'delivery_included' => false, 'deposit_percentage' => 50, 'total_ht' => 36500, 'vat_rate' => 0.20, 'vat_amount' => 7300, 'total_ttc' => 43800, 'notes' => "Délais de livraison : Selon disponibilité\nModalités de paiement : 50% à la commande, solde à la livraison\nValidité : 30 jours", 'delivery_delay' => 'Selon disponibilité', 'payment_terms' => '50% à la commande, solde à la livraison', 'public_token' => 'd8f92a7e9301bc42e61', 'public_link_enabled' => true, 'created_at' => '2026-09-03 10:30:00', 'updated_at' => '2026-09-03 10:30:00'],
            ['id' => 'quot-2', 'quotation_number' => 'DEV-2026-0001', 'customer_id' => 'cust-4', 'commercial_id' => 'usr-1', 'opportunity_id' => 'opp-4', 'project_title' => 'Salon Exécutif CFC', 'delivery_location' => 'Tour CFC, Casablanca', 'date' => '10 Février 2026', 'validity_days' => 30, 'status' => 'Accepté', 'visual_mode' => 'luxury', 'total_ht' => 22600, 'vat_rate' => 0.20, 'vat_amount' => 4520, 'total_ttc' => 27120, 'notes' => 'Livraison et installation offertes pour commande direction CFC.', 'delivery_delay' => '2 semaines', 'payment_terms' => '50% à la commande, solde à réception', 'public_token' => 'a7c29e4190fa77bc11', 'public_link_enabled' => true, 'created_at' => '2026-02-10 14:15:00', 'updated_at' => '2026-02-15 11:20:00'],
        ];

        $items = [
            'quot-1' => [
                ['qi-1', 'prod-1', 'DIV-SOF-001', 'CANAPÉ MODULAIRE ÉLÉGANCE', 'Canapé modulaire 3 places, tissu premium bouclé beige', 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80', 'L 280 × P 105 × H 82 cm', 8500, 1, 8500],
                ['qi-2', 'prod-2', 'DIV-TAB-002', 'TABLE BASSE LUXOR', 'Table basse en marbre de Carrare blanc poli et piétement métal noir', 'https://images.unsplash.com/photo-1533090161767-e6ffed986b88?auto=format&fit=crop&w=800&q=80', 'L 120 × P 70 × H 35 cm', 3200, 1, 3200],
                ['qi-3', 'prod-3', 'DIV-ARM-003', 'FAUTEUIL DESIGN MILAN', 'Fauteuil design ergonomique italien avec piétement fuselé en chêne noir', 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=80', 'L 84 × P 82 × H 78 cm', 2900, 2, 5800],
                ['qi-4', 'prod-4', 'DIV-DIN-004', 'TABLE À MANGER VENIZIA', 'Table à manger 6 à 8 places, plateau céramique aspect marbre Calacatta', 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=800&q=80', 'L 220 × P 100 × H 76 cm', 9800, 1, 9800],
                ['qi-5', 'prod-5', 'DIV-CHA-005', 'CHAISE DE SALLE À MANGER', 'Chaise capitonnée moderne, rembourrage haute résilience, pieds métal', 'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=800&q=80', 'L 56 × P 58 × H 86 cm', 1450, 6, 8700],
            ],
            'quot-2' => [
                ['qi-201', 'prod-8', 'DIV-OFF-008', 'BUREAU DIRECTION EXECUTIVE PRESTIGE', "Bureau de direction haut de gamme\nNoyer Canaletto & Cuir noir", 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=800&q=80', null, 12800, 1, 12800],
                ['qi-202', 'prod-7', 'DIV-DEC-007', 'LUSTRE SUSPENDU OR & GÉOMÉTRIE', 'Suspension architecturale or brossé', 'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=800&q=80', null, 4900, 2, 9800],
            ],
        ];

        foreach ($quotations as $attributes) {
            $quotation = Quotation::query()->create($attributes);
            foreach ($items[$quotation->id] as [$id, $productId, $reference, $title, $description, $image, $dimensions, $unitPriceHT, $quantity, $totalHT]) {
                $unitPriceTtc = round($unitPriceHT * 1.2, 2);
                $finalPriceTtc = round($unitPriceTtc * $quantity, 2);
                $quotation->items()->create([
                    'id' => $id, 'product_id' => $productId, 'reference' => $reference, 'title' => $title,
                    'description' => $description, 'image' => $image, 'unit' => 'Pièce', 'dimensions' => $dimensions,
                    'unit_price_ht' => $unitPriceHT,
                    'unit_price_ttc' => $unitPriceTtc,
                    'quantity' => $quantity,
                    'discount_percent' => 0,
                    'final_price_ttc' => $finalPriceTtc,
                    'total_ht' => $totalHT,
                ]);
            }
        }
    }

    private function seedCompanySettings(): void
    {
        CompanySetting::query()->create([
            'id' => 1,
            'company_name' => 'GROUPE DIVANYA LUXURY',
            'legal_name' => 'GROUPE DIVANYA LUXURY SARL',
            'subtitle' => 'MOBILIER • SALON • FOURNITURE',
            'address' => '19, Rue Mohamed Abdou (Palmiers), Casablanca',
            'showroom' => 'Showroom Casablanca (Palmiers)',
            'city' => 'Casablanca',
            'country' => 'Maroc',
            'phone' => '05 22 98 67 97 / 05 22 99 42 47',
            'email' => 'info@divanya.ma',
            'website' => 'www.divanya.ma',
            'ice' => '002847192000045',
            'if_num' => '53829104',
            'rc' => '492104 / Casablanca',
            'patente' => '37194022',
            'currency' => 'MAD',
            'currency_symbol' => 'DH',
            'timezone' => 'Africa/Casablanca',
            'locale' => 'fr',
            'date_format' => 'd/m/Y',
            'quotation_prefix' => 'DEV',
            'primary_color' => '#D99A00',
            'secondary_color' => '#171717',
            'accent_color' => '#C9A227',
            'background_color' => '#F8F9FA',
            'default_vat' => 0.20,
            'quotation_validity' => 30,
            'default_quotation_mode' => 'luxury',
            'default_deposit_percentage' => 50,
            'default_delivery_terms' => 'Selon disponibilité',
            'default_payment_terms' => '50% à la commande, solde à la livraison',
            'payment_conditions' => 'Acompte minimum de 50% exigé à la commande. Solde restant intégralement réglé au moment de la livraison.',
            'delivery_conditions' => "Selon disponibilité des stocks et délais d'approvisionnement.",
            'presentation_text' => "DIVANYA est une enseigne spécialisée dans la vente d’ameublement, de décoration et de solutions d’aménagement intérieur, proposant une sélection de mobilier pensée pour répondre aux exigences des particuliers comme des professionnels.\n\nÀ travers 4 magasins, DIVANYA accompagne ses clients dans leurs projets en leur proposant des collections alliant élégance, confort, qualité et fonctionnalité.\n\nNotre équipe met son savoir-faire et son sens du conseil au service de chaque projet, de la sélection des pièces jusqu’à leur intégration harmonieuse dans les espaces.\n\nNotre engagement : proposer un mobilier de qualité, un accompagnement personnalisé et une expérience client à la hauteur de vos projets.\n\nDIVANYA — L’art d’aménager vos espaces avec élégance.",
            'logo_url' => '/divanya-logo-transparent.png',
            'showroom_image' => '/showroom-facade.jpg',
            'instagram_url' => 'https://instagram.com/divanya.luxury',
            'facebook_url' => 'https://facebook.com/divanyaluxury',
            'google_maps_url' => 'https://maps.google.com/?q=19+Rue+Mohamed+Abdou+Palmiers+Casablanca',
            'whatsapp_number' => '0661153279',
            'whatsapp_number_2' => '0661085309',
            'default_footer' => 'GROUPE DIVANYA LUXURY • Showroom Palmiers Casablanca • 19, Rue Mohamed Abdou • info@divanya.ma',
        ]);
    }

    private function seedAuditLogs(): void
    {
        foreach ([
            ['log-1', 'usr-1', 'Salma Benjelloun', 'superadmin', 'Génération de devis', 'Devis', 'DEV-2025-0458', 'Kabbaj Architecture & Design (43 200,00 MAD)', '2025-05-25 10:30:12', '196.200.174.42 (Casablanca)'],
            ['log-2', 'usr-1', 'Salma Benjelloun', 'superadmin', 'Lien public activé', 'Lien de partage', 'DEV-2025-0458', '/quote/public/d8f92a7e9301bc42e61', '2025-05-25 10:35:04', '196.200.174.42 (Casablanca)'],
            ['log-3', 'usr-2', 'Yassine Mansouri', 'sales', 'Consultation devis', 'Devis', 'DEV-2025-0458', 'Consultation aperçu 3 pages', '2025-05-25 14:12:30', '105.158.22.18 (Casablanca)'],
            ['log-4', 'usr-1', 'Salma Benjelloun', 'superadmin', 'Création produit', 'Produit', 'DIV-OFF-008', 'BUREAU DIRECTION EXECUTIVE PRESTIGE', '2025-03-12 16:45:00', '196.200.174.42 (Casablanca)'],
        ] as [$id, $userId, $userName, $userRole, $action, $entity, $entityId, $entityLabel, $timestamp, $ip]) {
            AuditLog::query()->create([
                'id' => $id,
                'user_id' => $userId,
                'user_name' => $userName,
                'user_role' => $userRole,
                'action' => $action,
                'entity' => $entity,
                'entity_id' => $entityId,
                'entity_label' => $entityLabel,
                'timestamp' => $timestamp,
                'ip' => $ip,
            ]);
        }
    }
}
