<?php

namespace App\Support;

class PermissionCatalog
{
    /**
     * Central permission catalogue. Super Admin bypasses checks in User::hasPermission()
     * and Gate::before(); these slugs are still assigned so the admin UI can display them.
     *
     * @return list<array{name: string, slug: string, module: string, action: string, description: string}>
     */
    public static function definitions(): array
    {
        $items = [];

        foreach (self::moduleActions() as $module => $actions) {
            foreach ($actions as $action => $meta) {
                $items[] = [
                    'name' => $meta['name'],
                    'slug' => $module.'.'.$action,
                    'module' => $module,
                    'action' => $action,
                    'description' => $meta['description'],
                ];
            }
        }

        return $items;
    }

    /**
     * @return array<string, string>
     */
    public static function moduleLabels(): array
    {
        return [
            'dashboard' => 'Tableau de bord',
            'customers' => 'Clients',
            'products' => 'Produits',
            'opportunities' => 'Opportunités',
            'quotations' => 'Devis',
            'users' => 'Utilisateurs',
            'roles' => 'Rôles',
            'permissions' => 'Permissions',
            'settings' => 'Paramètres',
            'finance' => 'Finance',
            'tax_rates' => 'Taxes (TVA)',
            'audit' => 'Audit',
            'store' => 'Boutique',
        ];
    }

    /**
     * @return array<string, array<string, array{name: string, description: string}>>
     */
    public static function moduleActions(): array
    {
        return [
            'dashboard' => [
                'read' => ['name' => 'Accéder au tableau de bord', 'description' => 'Ouvrir le tableau de bord'],
                'sales' => ['name' => 'KPIs commerciaux', 'description' => 'Indicateurs de son portefeuille'],
                'manager' => ['name' => 'KPIs manager', 'description' => 'Indicateurs d’équipe'],
                'admin' => ['name' => 'KPIs administration', 'description' => 'Indicateurs système et activité'],
            ],
            'customers' => [
                'read' => ['name' => 'Voir tous les clients', 'description' => 'Liste complète des clients'],
                'read_assigned' => ['name' => 'Voir ses clients', 'description' => 'Clients qui lui sont assignés'],
                'create' => ['name' => 'Créer un client', 'description' => 'Ajouter un client'],
                'update' => ['name' => 'Modifier tous les clients', 'description' => 'Modifier n’importe quel client'],
                'update_assigned' => ['name' => 'Modifier ses clients', 'description' => 'Modifier uniquement ses clients'],
                'delete' => ['name' => 'Supprimer un client', 'description' => 'Supprimer un client'],
            ],
            'products' => [
                'read' => ['name' => 'Voir les produits', 'description' => 'Consulter le catalogue'],
                'create' => ['name' => 'Créer un produit', 'description' => 'Ajouter un produit'],
                'update' => ['name' => 'Modifier un produit', 'description' => 'Modifier le catalogue'],
                'delete' => ['name' => 'Supprimer un produit', 'description' => 'Retirer un produit'],
                'import' => ['name' => 'Importer des produits', 'description' => 'Import Excel du catalogue'],
            ],
            'opportunities' => [
                'read' => ['name' => 'Voir toutes les opportunités', 'description' => 'Pipeline complet'],
                'read_assigned' => ['name' => 'Voir ses opportunités', 'description' => 'Opportunités qui lui sont assignées'],
                'create' => ['name' => 'Créer une opportunité', 'description' => 'Ajouter une opportunité'],
                'update' => ['name' => 'Modifier toutes les opportunités', 'description' => 'Modifier n’importe quelle opportunité'],
                'update_assigned' => ['name' => 'Modifier ses opportunités', 'description' => 'Modifier uniquement les siennes'],
                'delete' => ['name' => 'Supprimer une opportunité', 'description' => 'Supprimer une opportunité'],
                'archive' => ['name' => 'Archiver une opportunité', 'description' => 'Archiver ou restaurer'],
                'duplicate' => ['name' => 'Dupliquer une opportunité', 'description' => 'Créer une copie'],
            ],
            'quotations' => [
                'read' => ['name' => 'Voir tous les devis', 'description' => 'Tous les devis'],
                'read_assigned' => ['name' => 'Voir ses devis', 'description' => 'Devis qui lui sont assignés'],
                'create' => ['name' => 'Créer un devis', 'description' => 'Générer un devis'],
                'update' => ['name' => 'Modifier tous les devis', 'description' => 'Modifier n’importe quel devis'],
                'update_assigned' => ['name' => 'Modifier ses devis', 'description' => 'Modifier uniquement les siens'],
                'delete' => ['name' => 'Supprimer un devis', 'description' => 'Supprimer un devis'],
                'duplicate' => ['name' => 'Dupliquer un devis', 'description' => 'Créer une copie'],
                'public_link' => ['name' => 'Partager un devis', 'description' => 'Lien client sécurisé et partage WhatsApp'],
                'print' => ['name' => 'Aperçu PDF', 'description' => 'Ouvrir l’aperçu PDF du devis'],
                'export' => ['name' => 'Télécharger le PDF', 'description' => 'Télécharger le devis en PDF'],
            ],
            'users' => [
                'read' => ['name' => 'Voir les utilisateurs', 'description' => 'Liste des comptes'],
                'create' => ['name' => 'Créer un utilisateur', 'description' => 'Ajouter un compte'],
                'update' => ['name' => 'Modifier un utilisateur', 'description' => 'Modifier un compte ou son rôle'],
                'delete' => ['name' => 'Supprimer un utilisateur', 'description' => 'Supprimer un compte'],
            ],
            'roles' => [
                'read' => ['name' => 'Voir les rôles', 'description' => 'Liste des rôles'],
                'create' => ['name' => 'Créer un rôle', 'description' => 'Ajouter un rôle'],
                'update' => ['name' => 'Modifier un rôle', 'description' => 'Permissions d’un rôle'],
                'delete' => ['name' => 'Supprimer un rôle', 'description' => 'Supprimer un rôle'],
            ],
            'permissions' => [
                'read' => ['name' => 'Voir les permissions', 'description' => 'Catalogue des permissions'],
                'create' => ['name' => 'Créer une permission', 'description' => 'Ajouter une permission'],
                'update' => ['name' => 'Modifier une permission', 'description' => 'Mettre à jour une permission'],
                'delete' => ['name' => 'Supprimer une permission', 'description' => 'Retirer une permission'],
            ],
            'settings' => [
                'read' => ['name' => 'Voir les paramètres', 'description' => 'Consulter la configuration'],
                'update' => ['name' => 'Modifier les paramètres', 'description' => 'Entreprise, devis, apparence'],
            ],
            'finance' => [
                'read' => ['name' => 'Voir la Finance', 'description' => 'Taxes, tarifs, remises et paiements'],
                'update' => ['name' => 'Configurer la Finance', 'description' => 'Modifier la configuration financière'],
            ],
            'tax_rates' => [
                'read' => ['name' => 'Voir les taux de TVA', 'description' => 'Liste des taux'],
                'create' => ['name' => 'Créer un taux de TVA', 'description' => 'Ajouter un taux'],
                'update' => ['name' => 'Modifier un taux de TVA', 'description' => 'Mettre à jour un taux'],
                'delete' => ['name' => 'Supprimer un taux de TVA', 'description' => 'Retirer un taux'],
            ],
            'audit' => [
                'read' => ['name' => 'Voir le journal d’audit', 'description' => 'Consulter la traçabilité'],
            ],
            'store' => [
                'read' => ['name' => 'Voir la boutique', 'description' => 'Consulter la vitrine, les collections et la sélection'],
                'update' => ['name' => 'Modifier la boutique', 'description' => 'Mettre à jour la vitrine, les collections, le menu et les réglages'],
                'orders' => ['name' => 'Gérer les commandes boutique', 'description' => 'Suivre les commandes et les demandes clients'],
            ],
        ];
    }

    /**
     * @return list<string>
     */
    public static function slugs(): array
    {
        return array_column(self::definitions(), 'slug');
    }

    /**
     * @return list<string>
     */
    public static function slugsForRole(string $slug): array
    {
        $all = self::slugs();

        return match ($slug) {
            'superadmin' => $all,
            'sales_manager' => [
                'dashboard.read', 'dashboard.sales', 'dashboard.manager',
                'customers.read', 'customers.create', 'customers.update',
                'products.read',
                'opportunities.read', 'opportunities.create', 'opportunities.update',
                'opportunities.archive', 'opportunities.duplicate',
                'quotations.read', 'quotations.create', 'quotations.update',
                'quotations.duplicate', 'quotations.public_link', 'quotations.print', 'quotations.export',
                'settings.read', 'finance.read', 'tax_rates.read',
                'store.read', 'store.orders',
            ],
            'sales' => [
                'dashboard.read', 'dashboard.sales',
                'customers.read_assigned', 'customers.create', 'customers.update_assigned',
                'products.read',
                'opportunities.read_assigned', 'opportunities.create', 'opportunities.update_assigned',
                'quotations.read_assigned', 'quotations.create', 'quotations.update_assigned',
                'quotations.public_link', 'quotations.print', 'quotations.export',
                'settings.read', 'finance.read', 'tax_rates.read',
            ],
            'viewer' => [
                'dashboard.read',
                'customers.read',
                'products.read',
                'opportunities.read',
                'quotations.read', 'quotations.print',
                'settings.read',
                'finance.read',
            ],
            default => [],
        };
    }

    /**
     * @return list<array{name: string, slug: string, description: string, is_system: bool}>
     */
    public static function roles(): array
    {
        return [
            [
                'name' => 'Super Admin',
                'slug' => 'superadmin',
                'description' => 'Accès complet au système. Le bypass d’autorisation est centralisé dans User::hasPermission() et Gate::before().',
                'is_system' => true,
            ],
            [
                'name' => 'Responsable commercial',
                'slug' => 'sales_manager',
                'description' => 'Pilotage de l’équipe commerciale : clients, opportunités, devis et KPIs d’équipe.',
                'is_system' => true,
            ],
            [
                'name' => 'Commercial',
                'slug' => 'sales',
                'description' => 'Portefeuille assigné : création et suivi de ses clients, opportunités et devis.',
                'is_system' => true,
            ],
            [
                'name' => 'Lecteur',
                'slug' => 'viewer',
                'description' => 'Consultation en lecture seule des modules autorisés.',
                'is_system' => true,
            ],
        ];
    }
}
