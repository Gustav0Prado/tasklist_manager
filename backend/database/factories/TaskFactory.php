<?php

namespace Database\Factories;

use App\Models\Category;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class TaskFactory extends Factory
{
    public function definition(): array
    {
        return [
            'title'           => fake()->sentence(3),
            'notes'           => null,
            'category_id'     => null,
            'date'            => null,
            'time'            => null,
            'recurrence_type' => 'none',
            'recurrence_days' => null,
            'is_done'         => false,
        ];
    }

    // Tarefa avulsa em uma data (e horário, se informado)
    public function on(string $date, ?string $time = null): static
    {
        return $this->state(fn () => ['date' => $date, 'time' => $time]);
    }

    public function daily(): static
    {
        return $this->state(fn () => ['recurrence_type' => 'daily']);
    }

    public function weekly(array $days): static
    {
        return $this->state(fn () => [
            'recurrence_type' => 'weekly',
            'recurrence_days' => $days,
        ]);
    }

    public function monthly(): static
    {
        return $this->state(fn () => ['recurrence_type' => 'monthly']);
    }

    public function done(): static
    {
        return $this->state(fn () => ['is_done' => true]);
    }

    public function forCategory(Category $category): static
    {
        return $this->state(fn () => ['category_id' => $category->id]);
    }

    public function forUser(User $user): static
    {
        return $this->state(fn () => ['user_id' => $user->id]);
    }
}
