<?php

namespace App\Http\Controllers\Api;

use App\Http\Requests\ToggleTaskRequest;
use App\Http\Resources\TaskResource;
use App\Models\Category;
use App\Models\Task;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreTaskRequest;
use App\Http\Requests\UpdateTaskRequest;
use App\Http\Requests\IndexTaskRequest;
use App\Models\TaskCompletion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Carbon\CarbonPeriod;

class TaskController extends Controller
{
   /**
    * Returns all tasks with no filters
    */
   public function all(Request $request): JsonResponse
   {
      $tasks = $request->user()
         ->tasks()
         ->with("category")
         ->orderByRaw("date is NULL")
         ->orderBy("date")
         ->orderBy("time")
         ->orderBy("id")
         ->get()
         ->map(fn(Task $task) => new TaskResource($task))
         ->values();

      return response()->json($tasks);
   }

   /**
    * Return all tasks from a category
    */
   public function byCategory(Request $request, Category $category): JsonResponse
   {
      $tasks = $request->user()
         ->tasks()
         ->with("category")
         ->where("category_id", $category->id)
         ->orderByRaw("date is NULL")
         ->orderBy("date")
         ->orderBy("time")
         ->orderBy("id")
         ->get()
         ->map(fn(Task $task) => new TaskResource($task))
         ->values();

      return response()->json($tasks);
   }

   /**
    * Display a listing of the resource.
    */
   public function index(IndexTaskRequest $request): JsonResponse
   {
      $date = $request->date ?? Carbon::today()->toDateString();
      $categoryId = $request->category_id;

      $tasks = $request->user()
         ->tasks()
         ->with("category")
         ->where(
            fn($query) => $query
               ->whereNull("date")
               ->orWhereDate("date", "<=", $date),
         )
         ->when(
            $categoryId,
            fn($query, $id) => $query->where("category_id", $id),
         )
         ->get()
         ->filter(fn(Task $task) => $task->occursOn($date))
         ->sortBy("time")
         ->values();

      // Uma única consulta para todas as conclusões da data.
      $completedTaskIds = TaskCompletion::whereIn(
         "task_id",
         $tasks->pluck("id"),
      )
         ->whereDate("date", $date)
         ->pluck("task_id")
         ->flip();

      $resources = $tasks->map(
         fn(Task $task) => new TaskResource(
            $task,
            $date,
            $task->recurrence_type === "none"
               ? (bool) $task->is_done
               : $completedTaskIds->has($task->id),
         ),
      );

      return response()->json($resources);
   }

   /**
    * Store a newly created resource in storage.
    */
   public function store(StoreTaskRequest $request): JsonResponse
   {
      $task = $request->user()->tasks()->create($request->validated());

      return response()->json(
         [
            "message" => "Task criada com sucesso",
            "task" => new TaskResource($task),
         ],
         JsonResponse::HTTP_CREATED,
      );
   }

   /**
    * Display the specified resource.
    */
   public function show(Task $task): JsonResponse
   {
      return response()->json(new TaskResource($task->loadMissing("category")));
   }

   /**
    * Update the specified resource in storage.
    */
   public function update(UpdateTaskRequest $request, Task $task): JsonResponse
   {
      $task->update($request->validated());

      return response()->json(
         [
            "message" => "Task atualizada com sucesso",
            "task" => new TaskResource($task->refresh()),
         ],
         JsonResponse::HTTP_OK,
      );
   }

   /**
    * Remove the specified resource from storage.
    */
   public function destroy(Task $task): JsonResponse
   {
      $task->delete();
      return response()->json(null, JsonResponse::HTTP_NO_CONTENT);
   }

   public function upcoming(Request $request): JsonResponse
   {
      $start = Carbon::today();
      $end = Carbon::today()->addDays(6);

      $period = CarbonPeriod::create($start, $end);

      // `none` sem data pertence só a "Hoje"; não entra em "Próximas".
      $allTasks = $request->user()
         ->tasks()
         ->with("category")
         ->where(
            fn($query) => $query
               ->whereNotNull("date")
               ->orWhere("recurrence_type", "<>", "none"),
         )
         ->get();

      // Uma única consulta para as conclusões de toda a janela.
      $completed = TaskCompletion::whereIn("task_id", $allTasks->pluck("id"))
         ->whereBetween("date", [$start->toDateString(), $end->toDateString()])
         ->get()
         ->mapWithKeys(
            fn(TaskCompletion $completion) => [
               $completion->task_id .
               "|" .
               $completion->date->toDateString() => true,
            ],
         );

      $occurrences = collect();

      foreach ($period as $day) {
         $date = $day->toDateString();

         $tasksOfDay = $allTasks
            ->filter(fn(Task $task) => $task->occursOn($date))
            ->sortBy("time");

         foreach ($tasksOfDay as $task) {
            $occurrences->push(
               new TaskResource(
                  $task,
                  $date,
                  $task->recurrence_type === "none"
                     ? (bool) $task->is_done
                     : $completed->has($task->id . "|" . $date),
               ),
            );
         }
      }

      return response()->json($occurrences->values());
   }

   public function recurring(Request $request): JsonResponse
   {
      $tasks = $request->user()
         ->tasks()
         ->with("category")
         ->where("recurrence_type", "<>", "none")
         ->get()
         ->map(fn(Task $task) => new TaskResource($task))
         ->values();

      return response()->json($tasks);
   }

   public function toggle(ToggleTaskRequest $request, Task $task): JsonResponse
   {
      if ($task->recurrence_type !== "none") {
         $task_completion = TaskCompletion::where("task_id", $task->id)
            ->where("date", $request->date)
            ->first();

         if ($task_completion) {
            $task_completion->delete();
            $done = false;
         } else {
            TaskCompletion::create([
               "task_id" => $task->id,
               "date" => $request->date,
            ]);
            $done = true;
         }
      } else {
         $task->is_done = !$task->is_done;
         $task->save();
         $done = (bool) $task->is_done;
      }

      return response()->json(
         new TaskResource(
            $task->refresh()->loadMissing("category"),
            $request->date,
            $done,
         ),
      );
   }
}
