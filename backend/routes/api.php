<?php

use App\Http\Controllers\Api\TaskController;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\CategoryController;

Route::get("categories/{category}/tasks", [
   TaskController::class,
   "byCategory",
]);
Route::apiResource("categories", CategoryController::class);

Route::get("tasks/upcoming", [TaskController::class, "upcoming"]);
Route::get("tasks/recurring", [TaskController::class, "recurring"]);
Route::get("tasks/all", [TaskController::class, "all"]);

Route::post("tasks/{task}/toggle", [TaskController::class, "toggle"]);
Route::apiResource("tasks", TaskController::class);
