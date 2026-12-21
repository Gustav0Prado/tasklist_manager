<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Task;
use App\Models\User;
use Database\Factories\CategoryFactory;
use Database\Factories\TaskFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Ramsey\Uuid\Type\Integer;
use Tests\TestCase;

class TaskTest extends TestCase
{
   use RefreshDatabase;

   private User $guest;

   protected function setUp(): void
   {
      parent::setUp();

      Carbon::setTestNow(Carbon::create(2026, 12, 2, 10, 0, 0)); // quarta-feira

      $this->guest = $this->createGuestSession();
   }

   private function newTask(): TaskFactory
   {
      return Task::factory()->forUser($this->guest);
   }

   private function newCategory(): CategoryFactory
   {
      return Category::factory()->forUser($this->guest);
   }

   protected function tearDown(): void
   {
      Carbon::setTestNow();

      parent::tearDown();
   }

   public function test_can_list_tasks_no_filter(): void
   {
      $tasks = $this->newTask()->count(3)->on(Carbon::today())->create();

      $response = $this->getJson("/api/tasks");
      $response
         ->assertOk()
         ->assertJsonCount(3)
         ->assertJsonFragment([
            "title" => $tasks[0]->title,
         ]);
   }

   public function test_can_list_tasks_on_date(): void
   {
      $day = Carbon::today()->addDays(5)->toDateString();
      $tasks = $this->newTask()->count(3)->on($day)->create();

      $response = $this->getJson("/api/tasks?date={$day}");
      $response
         ->assertOk()
         ->assertJsonCount(3)
         ->assertJsonFragment([
            "title" => $tasks[0]->title,
            "date" => $day,
         ]);
   }

   public function test_can_list_tasks_on_category(): void
   {
      $category = $this->newCategory()->create();
      $tasks = $this->newTask()
         ->count(3)
         ->forCategory($category)
         ->on(Carbon::today())
         ->create();

      $response = $this->getJson("/api/tasks?category_id={$category->id}");
      $response
         ->assertOk()
         ->assertJsonCount(3)
         ->assertJsonFragment([
            "title" => $tasks[0]->title,
            "category_id" => $category->id,
         ]);
   }

   public function test_can_show_task(): void
   {
      $task = $this->newTask()->on(Carbon::today())->create();

      $response = $this->getJson("/api/tasks/{$task->id}");
      $response->assertOk()->assertJsonFragment([
         "title" => $task->title,
         "date" => Carbon::today()->toDateString(),
      ]);
   }

   public function test_can_create_task(): void
   {
      $data = [
         "title" => fake()->text(10),
         "date" => Carbon::today()->toDateString(),
         "recurrence_type" => "none",
      ];

      $response = $this->postJson("/api/tasks", $data);

      $response->assertCreated()->assertJsonFragment([
         "date" => Carbon::today()->toDateString(),
      ]);

      $this->assertDatabaseHas("tasks", $data);
   }

   public function test_can_update_task(): void
   {
      $task = $this->newTask()
         ->on(Carbon::today()->toDateString())
         ->create();

      $day = Carbon::today()->addDay();
      $date_day = $day->toDateString();

      $data = [
         "title" => fake()->text(10),
         "date" => $date_day,
      ];

      $response = $this->putJson("/api/tasks/{$task->id}", $data);

      $response->assertOk()->assertJson([
         "message" => "Task atualizada com sucesso",
         "task" => [
            "id" => $task->id,
            "title" => $data["title"],
            "date" => $date_day,
         ],
      ]);

      $this->assertDatabaseHas("tasks", [
         "id" => $task->id,
         "title" => $data["title"],
         "date" => $date_day,
      ]);
   }

   public function test_can_delete_task(): void
   {
      $task = $this->newTask()->create();

      $response = $this->deleteJson("/api/tasks/{$task->id}");
      $response->assertNoContent();

      $this->assertDatabaseMissing("tasks", [
         "id" => $task->id,
      ]);
   }

   public function test_cannot_create_task_with_invalid_data(): void
   {
      $data = [
         "title" => fake()->text(5),
         "date" => "Invalid_date_XXXX",
         "recurrence_type" => "none",
      ];

      $response = $this->postJson("/api/tasks", $data);
      $response->assertUnprocessable()->assertJsonValidationErrors([
         "date" => ["A data informada é inválida ou não existe."],
      ]);

      $this->assertDatabaseCount("tasks", 0);
   }

   public function test_is_tasks_sorted(): void
   {
      $tasks = collect();
      for ($hour = 12; $hour < 15; $hour++) {
         $tasks->push(
            $this->newTask()
               ->on(Carbon::today(), "{$hour}:00")
               ->create(),
         );
      }

      $response = $this->getJson("api/tasks");

      $expected = $tasks->sortBy("time")->pluck("time")->values()->all();

      $actual = collect($response->json())->pluck("time")->all();

      $this->assertEquals($expected, $actual);
   }

   public function test_is_upcoming_right(): void
   {
      $tasks = collect();
      for ($offset = 1; $offset <= 3; $offset++) {
         $tasks->push(
            $this->newTask()
               ->on(Carbon::today()->addDays($offset))
               ->create(),
         );
      }

      $response = $this->getJson("api/tasks/upcoming");
      $response
         ->assertOk()
         ->assertJsonCount(3)
         ->assertJsonFragment([
            "title" => $tasks[0]->title,
            "date" => $tasks[0]->date->toDateString(),
         ]);
   }

   public function test_is_recurring_right(): void
   {
      $tasks = collect();
      $tasks->push($this->newTask()->on(Carbon::today())->daily()->create());
      $tasks->push(
         $this->newTask()
            ->on(Carbon::today()->addDays(1))
            ->daily()
            ->create(),
      );
      $tasks->push(
         $this->newTask()
            ->on(Carbon::today()->addDays(2))
            ->daily()
            ->create(),
      );

      $response = $this->getJson("api/tasks/recurring");
      $response
         ->assertOk()
         ->assertJsonCount(3)
         ->assertJsonFragment([
            "title" => $tasks[0]->title,
            "date" => $tasks[0]->date->toDateString(),
            "recurrence_type" => "daily",
         ]);
   }

   public function test_is_toggle_right(): void
   {
      $task0 = $this->newTask()->on(Carbon::today())->create();
      $task1 = $this->newTask()->on(Carbon::today())->daily()->create();

      $response0 = $this->postJson("api/tasks/{$task0->id}/toggle", [
         "date" => $task0->date->toDateString(),
      ]);
      $response0->assertOk()->assertJsonFragment([
         "done" => true,
      ]);

      $response1 = $this->postJson("api/tasks/{$task1->id}/toggle", [
         "date" => $task1->date->toDateString(),
      ]);
      $response1->assertOk()->assertJsonFragment([
         "done" => true,
      ]);

      $this->assertDatabaseHas("task_completions", [
         "task_id" => $task1->id,
         "date" => $task1->date->toDateString(),
      ]);
   }

   public function test_is_midnight_right(): void
   {
      $task = $this->newTask()->on(Carbon::today(), "23:59")->create();

      $response = $this->getJson("api/tasks/{$task->id}")
         ->assertOk()
         ->assertOk()
         ->assertJsonFragment([
            "time" => "23:59",
         ]);
   }

   public function test_upcoming_returns_each_occurrence_with_its_own_date(): void
   {
      $this->newTask()->on(Carbon::today())->daily()->create();

      $response = $this->getJson("api/tasks/upcoming");

      $response->assertOk()->assertJsonCount(7);

      $expected = collect(range(0, 6))
         ->map(
            fn(int $offset) => Carbon::today()
               ->addDays($offset)
               ->toDateString(),
         )
         ->all();

      $this->assertSame(
         $expected,
         collect($response->json())->pluck("occurrence_date")->all(),
      );
   }

   public function test_upcoming_includes_weekly_only_on_configured_days(): void
   {
      // Hoje é quarta-feira (3). A tarefa ocorre quarta e sexta (5).
      $this->newTask()
         ->weekly([3, 5])
         ->on(Carbon::today())
         ->create();

      $response = $this->getJson("api/tasks/upcoming");

      $response->assertOk()->assertJsonCount(2);

      $this->assertSame(
         [
            Carbon::today()->toDateString(),
            Carbon::today()->addDays(2)->toDateString(),
         ],
         collect($response->json())->pluck("occurrence_date")->all(),
      );
   }

   public function test_upcoming_done_is_per_occurrence(): void
   {
      $task = $this->newTask()->on(Carbon::today())->daily()->create();
      $tomorrow = Carbon::today()->addDay()->toDateString();

      $this->postJson("api/tasks/{$task->id}/toggle", ["date" => $tomorrow])
         ->assertOk()
         ->assertJsonFragment(["done" => true, "occurrence_date" => $tomorrow]);

      $response = $this->getJson("api/tasks/upcoming")
         ->assertOk()
         ->assertJsonCount(7);
      $byDate = collect($response->json())->keyBy("occurrence_date");

      $this->assertFalse($byDate[Carbon::today()->toDateString()]["done"]);
      $this->assertTrue($byDate[$tomorrow]["done"]);
   }

   public function test_index_includes_none_without_date_even_when_done(): void
   {
      $open = $this->newTask()->create([
         "date" => null,
         "recurrence_type" => "none",
      ]);
      $done = $this->newTask()
         ->done()
         ->create(["date" => null, "recurrence_type" => "none"]);

      $response = $this->getJson("api/tasks")->assertOk()->assertJsonCount(2);
      $byId = collect($response->json())->keyBy("id");

      $this->assertFalse($byId[$open->id]["done"]);
      $this->assertTrue($byId[$done->id]["done"]);
      $this->assertSame(
         Carbon::today()->toDateString(),
         $byId[$done->id]["occurrence_date"],
      );
   }

   public function test_done_is_per_occurrence_for_weekly_task(): void
   {
      $task = $this->newTask()
         ->weekly([3])
         ->on(Carbon::today())
         ->create();

      $this->postJson("api/tasks/{$task->id}/toggle", [
         "date" => Carbon::today()->toDateString(),
      ])
         ->assertOk()
         ->assertJsonFragment(["done" => true]);

      $this->getJson("api/tasks?date=" . Carbon::today()->toDateString())
         ->assertOk()
         ->assertJsonFragment(["done" => true]);

      $nextWeek = Carbon::today()->addWeek()->toDateString();

      $this->getJson("api/tasks?date={$nextWeek}")
         ->assertOk()
         ->assertJsonFragment([
            "done" => false,
            "occurrence_date" => $nextWeek,
         ]);
   }

   public function test_monthly_falls_on_last_day_of_shorter_months(): void
   {
      $task = $this->newTask()
         ->monthly()
         ->create(["date" => "2026-01-31"]);

      $this->assertTrue($task->occursOn("2026-02-28"));
      $this->assertFalse($task->occursOn("2026-02-27"));
      $this->assertTrue($task->occursOn("2026-03-31"));
      $this->assertTrue($task->occursOn("2026-04-30"));
      $this->assertFalse($task->occursOn("2026-04-29"));
   }

   public function test_monthly_uses_leap_day_in_february(): void
   {
      $task = $this->newTask()
         ->monthly()
         ->create(["date" => "2028-01-31"]);

      $this->assertTrue($task->occursOn("2028-02-29"));
      $this->assertFalse($task->occursOn("2028-02-28"));
      $this->assertTrue($task->occursOn("2028-03-31"));
   }

   public function test_can_create_daily_task_without_date(): void
   {
      $response = $this->postJson("/api/tasks", [
         "title" => "Beber água",
         "time" => "09:00",
         "recurrence_type" => "daily",
      ]);

      $response
         ->assertCreated()
         ->assertJsonPath("task.date", null)
         ->assertJsonPath("task.recurrence_type", "daily");

      $this->assertDatabaseHas("tasks", [
         "title" => "Beber água",
         "date" => null,
         "recurrence_type" => "daily",
      ]);
   }

   public function test_cannot_create_monthly_task_without_date(): void
   {
      $response = $this->postJson("/api/tasks", [
         "title" => "Fechar o mês",
         "recurrence_type" => "monthly",
      ]);

      $response->assertUnprocessable()->assertJsonValidationErrors("date");
      $this->assertDatabaseCount("tasks", 0);
   }

   public function test_index_and_upcoming_include_daily_task_without_date(): void
   {
      $task = $this->newTask()
         ->daily()
         ->create(["date" => null, "time" => "09:00"]);

      $this->getJson("api/tasks")
         ->assertOk()
         ->assertJsonFragment([
            "id" => $task->id,
            "date" => null,
            "occurrence_date" => Carbon::today()->toDateString(),
         ]);

      $this->getJson("api/tasks/upcoming")->assertOk()->assertJsonCount(7);
   }

   public function test_upcoming_excludes_none_without_date(): void
   {
      $this->newTask()->create(["date" => null, "recurrence_type" => "none"]);
      $this->newTask()
         ->done()
         ->create(["date" => null, "recurrence_type" => "none"]);

      $this->getJson("api/tasks/upcoming")->assertOk()->assertJsonCount(0);
   }

   public function test_upcoming_includes_none_with_date_on_its_day(): void
   {
      $date = Carbon::today()->addDays(2)->toDateString();
      $this->newTask()->on($date)->create();

      $this->getJson("api/tasks/upcoming")
         ->assertOk()
         ->assertJsonCount(1)
         ->assertJsonFragment(["occurrence_date" => $date]);
   }

   public function test_cannot_change_dateless_task_to_monthly_without_date(): void
   {
      $task = $this->newTask()->create([
         "date" => null,
         "recurrence_type" => "none",
      ]);

      $this->putJson("/api/tasks/{$task->id}", ["recurrence_type" => "monthly"])
         ->assertUnprocessable()
         ->assertJsonValidationErrors("date");
   }

   public function test_can_change_task_to_monthly_using_existing_date(): void
   {
      $task = $this->newTask()->on(Carbon::today())->create();

      $this->putJson("/api/tasks/{$task->id}", ["recurrence_type" => "monthly"])
         ->assertOk()
         ->assertJsonPath("task.recurrence_type", "monthly")
         ->assertJsonPath("task.date", Carbon::today()->toDateString());
   }

   public function test_cannot_update_weekly_task_with_invalid_recurrence_days(): void
   {
      $task = $this->newTask()
         ->weekly([3])
         ->on(Carbon::today())
         ->create();

      $this->putJson("/api/tasks/{$task->id}", ["recurrence_days" => [9]])
         ->assertUnprocessable()
         ->assertJsonValidationErrors("recurrence_days.0");
   }

   public function test_index_queries_completions_once_for_all_tasks(): void
   {
      $this->newTask()->count(10)->on(Carbon::today())->daily()->create();

      DB::enableQueryLog();
      $this->getJson("api/tasks")->assertOk();
      $queries = DB::getQueryLog();
      DB::disableQueryLog();

      $completionQueries = collect($queries)->filter(
         fn(array $query) => str_contains($query["query"], "task_completions"),
      );

      $this->assertCount(1, $completionQueries);
   }

   /**
    * Testes da função byCategory
    */

   public function test_byCategory_can_list_tasks_no_recurrence(): void
   {
      $category = $this->newCategory()->create();

      $this->newTask()
         ->on(Carbon::yesterday())
         ->forCategory($category)
         ->create();
      $this->newTask()->on(Carbon::today())->forCategory($category)->create();
      $this->newTask()->on(Carbon::tomorrow())->forCategory($category)->create();

      $this->getJson("api/categories/{$category->id}/tasks")
         ->assertOk()
         ->assertJsonCount(3);
   }

   public function test_byCategory_can_list_tasks_without_date(): void
   {
      $category = $this->newCategory()->create();

      $this->newTask()->forCategory($category)->create();
      $this->newTask()->forCategory($category)->create();

      $this->getJson("api/categories/{$category->id}/tasks")
         ->assertOk()
         ->assertJsonCount(2);
   }

   public function test_byCategory_can_list_done_tasks(): void
   {
      $category = $this->newCategory()->create();

      $this->newTask()->forCategory($category)->done()->create();
      $this->newTask()->forCategory($category)->done()->create();

      $this->getJson("api/categories/{$category->id}/tasks")
         ->assertOk()
         ->assertJsonCount(2);
   }

   public function test_byCategory_cant_list_tasks_from_other_categories(): void
   {
      $category1 = $this->newCategory()->create();
      $category2 = $this->newCategory()->create();

      $this->newTask()->forCategory($category1)->create();
      $this->newTask()->forCategory($category1)->create();

      $this->newTask()->forCategory($category2)->create();

      $this->getJson("api/categories/{$category1->id}/tasks")
         ->assertOk()
         ->assertJsonCount(2);

      $this->getJson("api/categories/{$category2->id}/tasks")
         ->assertOk()
         ->assertJsonCount(1);
   }

   public function test_byCategory_list_recurrent_tasks_once(): void
   {
      $category = $this->newCategory()->create();

      $this->newTask()->forCategory($category)->daily()->create();
      $this->newTask()
         ->forCategory($category)
         ->weekly([0])
         ->create();
      $this->newTask()->forCategory($category)->monthly()->create();

      $this->getJson("api/categories/{$category->id}/tasks")
         ->assertOk()
         ->assertJsonCount(3);
   }

   public function test_byCategory_occurrence_date_null(): void
   {
      $category = $this->newCategory()->create();

      $this->newTask()->forCategory($category)->daily()->create();
      $this->newTask()
         ->forCategory($category)
         ->weekly([0])
         ->create();
      $this->newTask()->forCategory($category)->monthly()->create();

      $this->getJson("api/categories/{$category->id}/tasks")
         ->assertOk()
         ->assertJsonCount(3)
         ->assertJsonPath("task.occurrence_date", null);
   }

   public function test_byCategory_error_when_category_doesnt_exist(): void
   {
      $max = PHP_INT_MAX;
      $this->getJson("api/categories/{$max}/tasks")
         ->assertNotFound()
         ->assertExactJson([]);
   }

   public function test_byCategory_empty_category_returns_empty_array(): void
   {
      $category = $this->newCategory()->create();

      $this->getJson("api/categories/{$category->id}/tasks")
         ->assertOk()
         ->assertExactJson([]);
   }

   public function test_byCategory_sort_order_correct(): void
   {
      $category = $this->newCategory()->create();

      $t5 = $this->newTask()->forCategory($category)->create();

      $t1 = $this->newTask()
         ->forCategory($category)
         ->on(Carbon::today())
         ->create();

      $t2 = $this->newTask()
         ->forCategory($category)
         ->on(Carbon::tomorrow(), "10:00")
         ->create();

      $t3 = $this->newTask()
         ->forCategory($category)
         ->on(Carbon::tomorrow(), "12:00")
         ->create();

      $t4 = $this->newTask()
         ->forCategory($category)
         ->on(Carbon::tomorrow(), "12:00")
         ->create();

      $this->getJson("api/categories/{$category->id}/tasks")
         ->assertOk()
         ->assertJsonPath("*.id", [
            $t1->id,
            $t2->id,
            $t3->id,
            $t4->id,
            $t5->id,
         ]);
   }

   /**
    * Testes da função all()
    */
   public function test_all_can_list_different_or_no_categories(): void
   {
      $category_1 = $this->newCategory()->create();
      $category_2 = $this->newCategory()->create();

      $t1 = $this->newTask()->forCategory($category_1)->create();
      $t1 = $this->newTask()->forCategory($category_2)->create();
      $t1 = $this->newTask()->create();

      $this->getJson("api/tasks/all")->assertOk()->assertJsonCount(3);
   }

   public function test_all_can_list_past_future_null_tasks(): void
   {
      $this->newTask()->create();
      $this->newTask()->on(Carbon::yesterday())->create();
      $this->newTask()->on(Carbon::today())->create();
      $this->newTask()->on(Carbon::tomorrow())->create();

      $this->getJson("api/tasks/all")->assertOk()->assertJsonCount(4);
   }

   public function test_all_list_recurrent_once(): void
   {
      $this->newTask()->daily()->create();
      $this->newTask()
         ->weekly([0])
         ->create();
      $this->newTask()->monthly()->create();

      $this->getJson("api/tasks/all")->assertOk()->assertJsonCount(3);
   }

   public function test_all_return_occurrence_date_null(): void
   {
      $this->newTask()->on(Carbon::today())->create();
      $this->newTask()
         ->weekly([0])
         ->create();

      $this->getJson("api/tasks/all")
         ->assertOk()
         ->assertJsonCount(2)
         ->assertJsonPath("*.occurence_date", [null, null]);
   }

   public function test_all_return_empty_when_no_tasks(): void
   {
      $this->getJson("api/tasks/all")->assertOk()->assertExactJson([]);
   }

   public function test_all_sort_order_correct(): void
   {
      $t1 = $this->newTask()->on(Carbon::today())->create();

      $t2 = $this->newTask()->on(Carbon::tomorrow(), "10:00")->create();

      $t3 = $this->newTask()->on(Carbon::tomorrow(), "12:00")->create();

      $t4 = $this->newTask()->on(Carbon::tomorrow(), "12:00")->create();

      $this->getJson("api/tasks/all")
         ->assertOk()
         ->assertJsonPath("*.id", [$t1->id, $t2->id, $t3->id, $t4->id]);
   }
}
