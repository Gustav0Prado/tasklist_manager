<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[Fillable(['name', 'email', 'password', 'guest_id'])]
#[Hidden(['password', 'remember_token', 'guest_id'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    public const DEFAULT_CATEGORIES = [
        'Trabalho' => '#4b5bd6',
        'Estudo' => '#2bb38a',
        'Lazer' => '#e8a33d',
        'Saúde' => '#e5566d',
        'Casa' => '#8e6bd8',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function categories(): HasMany
    {
        return $this->hasMany(Category::class);
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    public function createDefaultCategories(): void
    {
        foreach (self::DEFAULT_CATEGORIES as $name => $color) {
            $this->categories()->firstOrCreate(
                ['name' => $name],
                [
                    'color' => $color,
                    'is_protected' => true,
                ],
            );
        }
    }
}
