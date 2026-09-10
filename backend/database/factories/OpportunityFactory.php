<?php

namespace Database\Factories;

use App\Models\Customer;
use App\Models\Opportunity;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Opportunity> */
class OpportunityFactory extends Factory
{
    public function definition(): array
    {
        $amount = fake()->randomFloat(2, 5000, 100000);

        return [
            'id' => 'opp-'.Str::lower((string) Str::ulid()),
            'project_name' => fake()->sentence(4),
            'customer_id' => Customer::factory(),
            'client_type' => 'Entreprise',
            'commercial_id' => User::factory(),
            'estimated_amount_ht' => $amount,
            'estimated_amount_ttc' => $amount * 1.20,
            'probability' => fake()->numberBetween(0, 100),
            'expected_closing_date' => fake()->dateTimeBetween('now', '+6 months'),
            'status' => 'Nouveau contact',
            'priority' => 'Normale',
            'source' => 'Showroom Casablanca',
            'description' => fake()->paragraph(),
            'project_location' => fake()->city(),
            'last_activity' => 'À l’instant',
            'archived' => false,
        ];
    }
}
