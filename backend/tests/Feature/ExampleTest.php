<?php

namespace Tests\Feature;

use Tests\TestCase;

class ExampleTest extends TestCase
{
    public function test_the_application_returns_a_successful_response(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertSee('id="root"', false);
    }

    public function test_nested_spa_paths_are_served_while_api_routes_remain_json(): void
    {
        $this->get('/quote/public/d8f92a7e9301bc42e61')
            ->assertOk()
            ->assertSee('id="root"', false);

        $this->getJson('/api/health')
            ->assertOk()
            ->assertJsonPath('status', 'ok');
    }
}
