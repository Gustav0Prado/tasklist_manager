<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $categories = [
            "Trabalho" => "#4b5bd6",
            "Estudo" => "#2bb38a",
            "Lazer" => "#e8a33d",
            "Saúde" => "#e5566d",
            "Casa" => "#8e6bd8",
        ];

        foreach ($categories as $name => $color) {
            Category::updateOrCreate(
                ["name" => $name],
                [
                    "color" => $color,
                    "is_protected" => true,
                ],
            );
        }
    }
}
