<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Category extends Model
{
    use HasFactory;

    protected $fillable = ["name", "color", "is_protected"];

    protected $hidden = ["user_id"];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    public function resolveRouteBinding($value, $field = null): ?Model
    {
        $user = request()->user();

        if (!$user) {
            return null;
        }

        return $this->newQuery()
            ->where("user_id", $user->getKey())
            ->where($field ?? $this->getRouteKeyName(), $value)
            ->first();
    }

    protected function casts(): array
    {
        return [
            "is_protected" => "boolean",
        ];
    }
}
