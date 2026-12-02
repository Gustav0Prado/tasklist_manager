<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TaskCompletion extends Model
{
    protected $fillable = ['task_id', 'date'];
    protected $casts = ['date' => 'date:Y-m-d'];

    public function task(): BelongsTo
    {
        return $this->belongsTo(Task::class);
    }
}
