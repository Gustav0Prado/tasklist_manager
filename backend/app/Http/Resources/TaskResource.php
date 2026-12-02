<?php

namespace App\Http\Resources;

use App\Models\TaskCompletion;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TaskResource extends JsonResource
{
    public function __construct(
        $resource,
        private ?string $occurrenceDate = null,
        private ?bool $done = null,
    ) {
        parent::__construct($resource);
    }

    public function toArray(Request $request): array
    {
        $task = $this->resource;
        $isRecurring = $task->recurrence_type !== 'none';

        $done = $this->done;

        if ($done === null) {
            $done = $this->occurrenceDate !== null && $isRecurring
                ? TaskCompletion::where('task_id', $task->id)
                    ->whereDate('date', $this->occurrenceDate)
                    ->exists()
                : (bool) $task->is_done;
        }

        return [
            'id'              => $task->id,
            'title'           => $task->title,
            'notes'           => $task->notes,
            'category_id'     => $task->category_id,
            'category'        => $task->category ? [
                'id'    => $task->category->id,
                'name'  => $task->category->name,
                'color' => $task->category->color,
            ] : null,
            'date'            => $task->date?->toDateString(),
            'time'            => $task->time,
            'recurrence_type' => $task->recurrence_type,
            'recurrence_days' => $task->recurrence_days,
            'done'            => $done,
            'occurrence_date' => $this->occurrenceDate,
        ];
    }
}
