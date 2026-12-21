<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class GuestSessionTest extends TestCase
{
    use RefreshDatabase;

    public function test_first_request_creates_guest_user_with_default_categories(): void
    {
        $response = $this->getJson("/api/categories")->assertOk();

        $response->assertJsonCount(count(User::DEFAULT_CATEGORIES));

        $user = User::sole();

        $this->assertTrue(Str::isUuid($user->guest_id));
        $this->assertSame($user->guest_id, $response->headers->get("X-Guest-Id"));
        $this->assertCount(count(User::DEFAULT_CATEGORIES), $user->categories);

        foreach ($user->categories as $category) {
            $this->assertSame($user->id, $category->user_id);
            $this->assertTrue($category->is_protected);
        }
    }

    public function test_same_session_reuses_same_guest_user_and_data(): void
    {
        $user = $this->createGuestSession();

        $this->postJson("/api/tasks", [
            "title" => "Minha tarefa",
            "date" => "2026-12-20",
            "recurrence_type" => "none",
        ])
            ->assertCreated()
            ->assertJsonPath("task.title", "Minha tarefa");

        $this->getJson("/api/tasks/all")
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath("0.title", "Minha tarefa");

        $this->assertSame(1, User::count());
        $this->assertSame($user->id, User::sole()->id);
    }

    public function test_different_sessions_create_different_guest_users_and_isolated_data(): void
    {
        $userA = $this->createGuestSession();
        $categoryA = $userA->categories()->firstOrFail();

        $taskA = Task::factory()
            ->forUser($userA)
            ->forCategory($categoryA)
            ->on("2026-12-20")
            ->create();

        // Outro navegador começa sem cookies de sessão.
        $this->startNewBrowserSession();
        $userB = $this->createGuestSession();

        $this->assertNotSame($userA->id, $userB->id);
        $this->assertNotSame($userA->guest_id, $userB->guest_id);

        $this->getJson("/api/tasks/all")->assertOk()->assertExactJson([]);
        $this->getJson("/api/tasks/{$taskA->id}")
            ->assertNotFound()
            ->assertExactJson([]);
        $this->putJson("/api/tasks/{$taskA->id}", ["title" => "Invadida"])
            ->assertNotFound();
        $this->deleteJson("/api/tasks/{$taskA->id}")->assertNotFound();
        $this->postJson("/api/tasks/{$taskA->id}/toggle", [
            "date" => "2026-12-20",
        ])->assertNotFound();

        $this->getJson("/api/categories/{$categoryA->id}")
            ->assertNotFound()
            ->assertExactJson([]);
        $this->getJson("/api/categories/{$categoryA->id}/tasks")->assertNotFound();
        $this->assertDatabaseHas("tasks", ["id" => $taskA->id]);
    }

    public function test_guest_cannot_attach_task_to_category_from_another_guest(): void
    {
        $userA = $this->createGuestSession();
        $categoryA = $userA->categories()->firstOrFail();

        $this->startNewBrowserSession();
        $this->createGuestSession();

        $this->postJson("/api/tasks", [
            "title" => "Tarefa",
            "category_id" => $categoryA->id,
            "recurrence_type" => "none",
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors("category_id");

        $this->getJson("/api/tasks?category_id={$categoryA->id}")
            ->assertUnprocessable()
            ->assertJsonValidationErrors("category_id");
    }

    public function test_guests_can_have_categories_with_the_same_name(): void
    {
        $userA = $this->createGuestSession();

        $this->postJson("/api/categories", [
            "name" => "Projetos",
            "color" => "#112233",
        ])->assertCreated();

        $this->postJson("/api/categories", [
            "name" => "Projetos",
            "color" => "#332211",
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors("name");

        $this->startNewBrowserSession();
        $userB = $this->createGuestSession();

        $this->postJson("/api/categories", [
            "name" => "Projetos",
            "color" => "#332211",
        ])
            ->assertCreated()
            ->assertJsonPath("category.name", "Projetos");

        $categoryA = Category::where("user_id", $userA->id)
            ->where("name", "Projetos")
            ->firstOrFail();
        $categoryB = Category::where("user_id", $userB->id)
            ->where("name", "Projetos")
            ->firstOrFail();

        $this->assertNotSame($categoryA->id, $categoryB->id);
        $this->assertSame("#332211", $categoryB->color);

        $this->putJson("/api/categories/{$categoryA->id}", [
            "name" => "Outro",
        ])->assertNotFound();
        $this->deleteJson("/api/categories/{$categoryA->id}")->assertNotFound();
    }

    public function test_guest_id_header_reuses_guest_user_in_a_new_session(): void
    {
        $guestId = (string) Str::uuid();

        $this->withHeader("X-Guest-Id", $guestId)
            ->getJson("/api/categories")
            ->assertOk()
            ->assertJsonCount(count(User::DEFAULT_CATEGORIES));

        $user = User::sole();
        $this->assertSame($guestId, $user->guest_id);

        $task = Task::factory()->forUser($user)->create([
            "title" => "Da sessão anterior",
        ]);

        $this->startNewBrowserSession();
        $this->withHeader("X-Guest-Id", $guestId)
            ->getJson("/api/tasks/all")
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath("0.id", $task->id);

        $this->assertSame(1, User::count());
        $this->assertSame(count(User::DEFAULT_CATEGORIES), Category::count());
    }

    public function test_invalid_guest_id_header_is_ignored_and_a_valid_uuid_is_generated(): void
    {
        $response = $this->withHeader("X-Guest-Id", "invalido")
            ->getJson("/api/categories")
            ->assertOk();

        $user = User::sole();

        $this->assertTrue(Str::isUuid($user->guest_id));
        $this->assertNotSame("invalido", $user->guest_id);
        $this->assertSame($user->guest_id, $response->headers->get("X-Guest-Id"));
    }

    public function test_update_task_rejects_category_from_another_guest(): void
    {
        $userA = $this->createGuestSession();
        $categoryA = $userA->categories()->firstOrFail();

        $this->startNewBrowserSession();
        $userB = $this->createGuestSession();
        $taskB = Task::factory()->forUser($userB)->create([
            "title" => "Tarefa B",
            "category_id" => null,
        ]);

        $this->putJson("/api/tasks/{$taskB->id}", [
            "title" => "Tentativa",
            "category_id" => $categoryA->id,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors("category_id");

        $this->assertDatabaseHas("tasks", [
            "id" => $taskB->id,
            "title" => "Tarefa B",
            "category_id" => null,
        ]);
    }

    public function test_category_rename_uniqueness_is_scoped_to_guest(): void
    {
        $user = $this->createGuestSession();

        $this->postJson("/api/categories", [
            "name" => "Projetos",
            "color" => "#112233",
        ])->assertCreated();

        $other = $this->postJson("/api/categories", [
            "name" => "Outro",
            "color" => "#332211",
        ])->assertCreated()->json("category");

        $this->putJson("/api/categories/{$other['id']}", [
            "name" => "Projetos",
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors("name");

        $this->putJson("/api/categories/{$other['id']}", [
            "name" => "Outro",
            "color" => "#445566",
        ])
            ->assertOk()
            ->assertJsonPath("category.color", "#445566");
    }

    public function test_api_allows_credentials_and_exposes_guest_id_for_the_frontend_origin(): void
    {
        $response = $this->withHeader("Origin", "http://localhost:5173")
            ->getJson("/api/categories")
            ->assertOk();

        $response->assertHeader("Access-Control-Allow-Origin", "http://localhost:5173");
        $response->assertHeader("Access-Control-Allow-Credentials", "true");
        $response->assertHeader("Access-Control-Expose-Headers", "X-Guest-Id");
        $response->assertHeader("X-Guest-Id");
    }
}
