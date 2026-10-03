<?php

namespace Database\Seeders;

use App\Models\DiscountRule;
use App\Models\PaymentMethod;
use App\Models\PaymentTerm;
use App\Models\Permission;
use App\Models\Role;
use App\Models\TaxRate;
use App\Support\PermissionCatalog;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RbacSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function (): void {
            $permissions = [];
            foreach (PermissionCatalog::definitions() as $definition) {
                $permissions[$definition['slug']] = Permission::query()->updateOrCreate(
                    ['slug' => $definition['slug']],
                    $definition + ['is_system' => true, 'status' => 'active'],
                );
            }

            foreach (PermissionCatalog::roles() as $roleDefinition) {
                $role = Role::query()->updateOrCreate(
                    ['slug' => $roleDefinition['slug']],
                    $roleDefinition + ['status' => 'active'],
                );

                $ids = collect(PermissionCatalog::slugsForRole($role->slug))
                    ->map(fn (string $slug) => $permissions[$slug]->id)
                    ->all();

                $role->permissions()->sync($ids);
            }

            $this->seedTaxRates();
            $this->seedPaymentMethods();
            $this->seedPaymentTerms();
            $this->seedDiscountRules();
        });
    }

    private function seedTaxRates(): void
    {
        $rates = [
            ['name' => 'TVA 20%', 'rate' => 0.20, 'description' => 'Taux normal Maroc', 'is_default' => true],
            ['name' => 'TVA 10%', 'rate' => 0.10, 'description' => 'Taux réduit', 'is_default' => false],
            ['name' => 'TVA 0%', 'rate' => 0.00, 'description' => 'Exonéré', 'is_default' => false],
        ];

        foreach ($rates as $rate) {
            TaxRate::query()->updateOrCreate(
                ['name' => $rate['name']],
                $rate + ['status' => 'active'],
            );
        }
    }

    private function seedPaymentMethods(): void
    {
        $methods = [
            ['name' => 'Espèces', 'code' => 'cash', 'description' => 'Paiement en espèces', 'is_default' => false, 'sort_order' => 1],
            ['name' => 'Chèque', 'code' => 'check', 'description' => 'Paiement par chèque', 'is_default' => false, 'sort_order' => 2],
            ['name' => 'Virement bancaire', 'code' => 'transfer', 'description' => 'Virement bancaire', 'is_default' => true, 'sort_order' => 3],
            ['name' => 'Carte bancaire', 'code' => 'card', 'description' => 'Paiement par carte', 'is_default' => false, 'sort_order' => 4],
            ['name' => 'TPE', 'code' => 'tpe', 'description' => 'Terminal de paiement électronique', 'is_default' => false, 'sort_order' => 5],
            ['name' => 'Autre', 'code' => 'other', 'description' => 'Autre mode de paiement', 'is_default' => false, 'sort_order' => 6],
        ];

        foreach ($methods as $method) {
            PaymentMethod::query()->updateOrCreate(
                ['code' => $method['code']],
                $method + ['status' => 'active'],
            );
        }
    }

    private function seedPaymentTerms(): void
    {
        $terms = [
            [
                'name' => 'Comptant',
                'code' => 'cash_full',
                'description' => '100% à la commande',
                'installments' => [
                    ['percent' => 100, 'label' => 'à la commande', 'timing' => 'order'],
                ],
                'is_default' => false,
                'sort_order' => 1,
            ],
            [
                'name' => '50 / 50',
                'code' => '50_50',
                'description' => '50% à la commande / 50% avant livraison',
                'installments' => [
                    ['percent' => 50, 'label' => 'à la commande', 'timing' => 'order'],
                    ['percent' => 50, 'label' => 'avant livraison', 'timing' => 'before_delivery'],
                ],
                'is_default' => true,
                'sort_order' => 2,
            ],
            [
                'name' => '30 / 70',
                'code' => '30_70',
                'description' => '30% à la commande / 70% avant livraison',
                'installments' => [
                    ['percent' => 30, 'label' => 'à la commande', 'timing' => 'order'],
                    ['percent' => 70, 'label' => 'avant livraison', 'timing' => 'before_delivery'],
                ],
                'is_default' => false,
                'sort_order' => 3,
            ],
            [
                'name' => 'À réception',
                'code' => 'on_delivery',
                'description' => '100% à la livraison',
                'installments' => [
                    ['percent' => 100, 'label' => 'à la livraison', 'timing' => 'delivery'],
                ],
                'is_default' => false,
                'sort_order' => 4,
            ],
        ];

        foreach ($terms as $term) {
            PaymentTerm::query()->updateOrCreate(
                ['code' => $term['code']],
                $term + ['status' => 'active'],
            );
        }

        $default = PaymentTerm::query()->where('is_default', true)->first();
        if ($default) {
            DB::table('company_settings')->where('id', 1)->update([
                'default_payment_term_id' => $default->id,
                'default_payment_terms' => $default->description,
            ]);
        }

        $defaultMethod = PaymentMethod::query()->where('is_default', true)->first();
        if ($defaultMethod) {
            DB::table('company_settings')->where('id', 1)->update([
                'default_payment_method_id' => $defaultMethod->id,
            ]);
        }
    }

    private function seedDiscountRules(): void
    {
        $rules = [
            [
                'name' => 'Remise commerciale',
                'type' => 'percent',
                'value' => 0,
                'role_slug' => null,
                'description' => 'Remise par défaut sur devis',
                'is_default' => true,
            ],
            [
                'name' => 'Plafond Commercial',
                'type' => 'role_max',
                'value' => 0.05,
                'role_slug' => 'sales',
                'description' => 'Remise maximale autorisée pour le rôle Commercial',
                'is_default' => false,
            ],
            [
                'name' => 'Plafond Responsable commercial',
                'type' => 'role_max',
                'value' => 0.15,
                'role_slug' => 'sales_manager',
                'description' => 'Remise maximale autorisée pour le Responsable commercial',
                'is_default' => false,
            ],
            [
                'name' => 'Plafond Super Admin',
                'type' => 'role_max',
                'value' => 1.0,
                'role_slug' => 'superadmin',
                'description' => 'Aucune illimitée (100%)',
                'is_default' => false,
            ],
        ];

        foreach ($rules as $rule) {
            $query = ['name' => $rule['name']];
            if ($rule['type'] === 'role_max') {
                $query = ['type' => 'role_max', 'role_slug' => $rule['role_slug']];
            }
            DiscountRule::query()->updateOrCreate($query, $rule + ['status' => 'active']);
        }
    }
}
