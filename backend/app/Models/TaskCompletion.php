<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TaskCompletion extends Model
{
    protected $fillable = ['task_id', 'date'];
    protected $casts = ['date' => 'date:Y-m-d'];
}
