# Backend — API de Tarefas

API REST em Laravel do projeto Tarefas. Para visão geral, funcionalidades e instruções completas de Docker/PostgreSQL, consulte o [README da raiz](../README.md).

## Desenvolvimento

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan serve
```

Configure o PostgreSQL no `.env` (`DB_CONNECTION=pgsql`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`).

## Estrutura principal

- `app/Http/Controllers/Api` — controllers da API
- `app/Http/Requests` — validação de entrada
- `app/Http/Resources/TaskResource.php` — formato de resposta de `Task`
- `app/Models/Task.php` — regra de recorrência em `occursOn()`
- `routes/api.php` — rotas

## Testes

```bash
php artisan test
```

O `phpunit.xml` força `DB_CONNECTION=pgsql` e `DB_DATABASE=tasklist_test`; o banco `tasklist` de desenvolvimento não é usado pela suíte. O banco `tasklist_test` precisa existir.
