<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

class Task extends Model
{
    /** @use HasFactory<\Database\Factories\TaskFactory> */
    use HasFactory;

    protected $fillable = [
        'title', 'notes', 'category_id', 'date',
        'time', 'recurrence_type', 'recurrence_days'
    ];

    protected $hidden = ['is_done', 'user_id'];

    protected $casts = [
        'date' => 'date',
        'recurrence_days' => 'array',
        'is_done' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function task_completions(): HasMany
    {
        return $this->hasMany(TaskCompletion::class);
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

    // Essa tarefa cai nesse dia? ($date = 'YYYY-MM-DD')
    public function occursOn(string $date): bool
    {
        $day = Carbon::parse($date);
        $start = $this->date; // Carbon ou null

        return match ($this->recurrence_type) {
            'none'    => $start ? $start->isSameDay($day) : $day->isSameDay(Carbon::today()),
            'daily'   => ! $start || $day->gte($start),
            'weekly'  => (! $start || $day->gte($start))
                            && in_array($day->dayOfWeek, $this->recurrence_days ?? []),
            'monthly' => $start && $day->gte($start) && $day->day === min($start->day, $day->daysInMonth),
            default   => false,
        };
    }
}
