<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Str;

class MakeApiResource extends Command
{
    protected $signature = 'make:api-resource {name}';

    protected $description = 'Generate a complete API resource';

    public function handle(): int
    {
        $name = Str::studly($this->argument('name'));
        $variable = lcfirst($name);

        // Model, Migration e Factory
        $this->call('make:model', [
            'name' => $name,
            '--migration' => true,
            '--factory' => true,
        ]);

        // Requests
        $this->call('make:request', ['name' => "Store{$name}Request"]);
        $this->call('make:request', ['name' => "Update{$name}Request"]);

        // Feature Test
        $this->call('make:test', ['name' => "{$name}Test"]);

        // Controller (gerado pelo stub próprio, sem passar pelo make:controller)
        $controllerPath = app_path("Http/Controllers/Api/{$name}Controller.php");

        if (file_exists($controllerPath)) {
            $this->error("Controller {$name}Controller already exists!");

            return self::FAILURE;
        }

        if (! is_dir(dirname($controllerPath))) {
            mkdir(dirname($controllerPath), 0755, true);
        }

        $stub = <<<'PHP'
        <?php

        namespace App\Http\Controllers\Api;

        use App\Http\Controllers\Controller;
        use App\Http\Requests\Store{{ name }}Request;
        use App\Http\Requests\Update{{ name }}Request;
        use App\Models\{{ name }};
        use Illuminate\Http\JsonResponse;

        class {{ name }}Controller extends Controller
        {
            public function index(): JsonResponse
            {
                //
            }

            public function store(Store{{ name }}Request $request): JsonResponse
            {
                //
            }

            public function show({{ name }} ${{ variable }}): JsonResponse
            {
                //
            }

            public function update(Update{{ name }}Request $request, {{ name }} ${{ variable }}): JsonResponse
            {
                //
            }

            public function destroy({{ name }} ${{ variable }}): JsonResponse
            {
                //
            }
        }
        PHP;

        $stub = str_replace(
            ['{{ name }}', '{{ variable }}'],
            [$name, $variable],
            $stub
        );

        file_put_contents($controllerPath, $stub . PHP_EOL);

        $this->info("API Resource {$name} generated successfully!");

        return self::SUCCESS;
    }
}
