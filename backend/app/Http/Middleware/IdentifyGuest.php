<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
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

        $user = DB::transaction(function () use ($guestId) {
            $user = User::firstOrCreate(
                ["guest_id" => $guestId],
                [
                    "name" => "Convidado",
                    "email" => "guest-{$guestId}@tasklist.local",
                    "password" => Str::random(64),
                ],
            );

            if ($user->wasRecentlyCreated) {
                $user->createDefaultCategories();
            }

            return $user;
        });

        Auth::setUser($user);
        $request->setUserResolver(fn() => $user);

        $response = $next($request);
        $response->headers->set("X-Guest-Id", $guestId);

        return $response;
    }
}
