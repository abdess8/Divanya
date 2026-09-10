<?php

namespace Database\Factories;

use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<Product> */
class ProductFactory extends Factory
{
    public function definition(): array
    {
        $price = fake()->randomFloat(2, 500, 20000);

        return [
            'id' => 'prod-'.Str::lower((string) Str::ulid()),
            'reference' => fake()->unique()->bothify('DIV-???-###'),
            'title' => fake()->words(4, true),
            'category' => fake()->randomElement(['Salon', 'Salle à manger', 'Bureau & Prestige']),
            'description' => fake()->paragraph(),
            'image' => fake()->imageUrl(),
            'unit' => 'Pièce',
            'selling_price_ht' => $price,
            'vat' => 0.20,
            'selling_price_ttc' => $price * 1.20,
            'stock_status' => 'En stock',
            'active' => true,
        ];
    }
}
