<?php

namespace Tests;

use App\Models\User;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected $seed = true;

    /**
     * Starts a real browser-like API session and returns its guest user.
     */
    protected function createGuestSession(): User
    {
        $this->disableCookieEncryption();

        $response = $this->getJson("/api/categories")->assertOk();

        $cookie = collect($response->headers->getCookies())->first(
            fn($cookie) => $cookie->getName() === config("session.cookie"),
        );

        $this->assertNotNull(
            $cookie,
            "A primeira requisição deve criar o cookie de sessão.",
        );

        $this->withCredentials()->withCookie(
            $cookie->getName(),
            $cookie->getValue(),
        );

        return User::whereNotNull("guest_id")->latest("id")->firstOrFail();
    }

    /**
     * Discards cookies and session state to emulate another browser.
     */
    protected function startNewBrowserSession(): void
    {
        $this->defaultCookies = [];
        $this->app["session"]->forgetDrivers();
    }
}
