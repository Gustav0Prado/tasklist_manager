<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

class IdentifyGuest
{
    public function handle(Request $request, Closure $next): Response
    {
        $session = $request->session();
        $guestId = $request->header("X-Guest-Id") ?? $session->get("guest_id");

        if (!is_string($guestId) || !Str::isUuid($guestId)) {
            $guestId = (string) Str::uuid();
        }

        if ($session->get("guest_id") !== $guestId) {
            $session->put("guest_id", $guestId);
        }

        $user = User::where("guest_id", $guestId)->first();

        if (!$user) {
            try {
                $user = DB::transaction(function () use ($guestId) {
                    $user = User::create([
                        "guest_id" => $guestId,
                        "name" => "Convidado",
                        "email" => "guest-{$guestId}@tasklist.local",
                        "password" => Str::random(64),
                    ]);

                    $user->createDefaultCategories();

                    return $user;
                });
            } catch (UniqueConstraintViolationException) {
                // Requisições paralelas com o mesmo X-Guest-Id podem tentar
                // criar o usuário ao mesmo tempo; reutiliza o vencedor.
                $user = User::where("guest_id", $guestId)->firstOrFail();
            }
        }

        Auth::setUser($user);
        $request->setUserResolver(fn() => $user);

        $response = $next($request);
        $response->headers->set("X-Guest-Id", $guestId);

        return $response;
    }
}
