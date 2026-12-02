<?php

namespace Tests\Feature;

use App\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\WithFaker;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Tests\TestCase;

class CategoryTest extends TestCase
{
    use RefreshDatabase;

    public function test_can_list_categories(): void
    {
        $categories = Category::factory()->count(3)->create();

        $response = $this->getJson('/api/categories');
        $response->assertOk()
            ->assertJsonCount(3)
            ->assertJsonFragment([
                'id' => $categories[0]->id,
                'name' => $categories[0]->name,
                'color' => $categories[0]->color,
            ]);
    }

    public function test_create_categories(): void
    {
        $data = [
            'name' => 'Estudos',
            'color' => '#1A1250',
        ];

        $response = $this->postJson('/api/categories', $data);

        $response
            ->assertCreated()
            ->assertJsonFragment($data);

        $this->assertDatabaseHas('categories', $data);
    }

    public function test_can_show_category(): void
    {
        $category = Category::factory()->create();
        $response = $this->getJson("/api/categories/{$category->id}");

        $response->assertOk()
            ->assertJson([
                'id' => $category->id,
                'name' => $category->name,
                'color' => $category->color,
            ]);
    }

    public function test_can_update_category(): void
    {
        $category = Category::factory()->create();

        $data = [
            'name' => fake()->name(),
            'color' => fake()->hexColor(),
        ];

        $response = $this->putJson("/api/categories/{$category->id}", $data);

        $response->assertOk()
            ->assertJson([
                'message' => 'Categoria atualizada com sucesso',
                'category' => [
                    'id' => $category->id,
                    'name' => $data['name'],
                    'color' => $data['color'],
                ],
            ]);

        $this->assertDatabaseHas('categories', [
            'id' => $category->id,
            'name' => $data['name'],
            'color' => $data['color'],
        ]);
    }

    public function test_can_delete_category(): void
    {
        $category = Category::factory()->create();

        $response = $this->deleteJson("/api/categories/{$category->id}");
        $response->assertNoContent();

        $this->assertDatabaseMissing('categories', [
           'id' => $category->id,
        ]);
    }

    public function test_cannot_create_category_with_invalid_data(): void
    {
        $data = [
            'name' => 'Estudos',
            'color' => 'Invalid_color_XXXX',
        ];

        $response = $this->postJson('/api/categories', $data);
        $response->assertUnprocessable()->assertJsonValidationErrors([
            'color' => [
                'The color field must be 7 characters.',
                'The color field format is invalid.',
            ],
        ]);

        $this->assertDatabaseCount('categories', 0);
    }
}
