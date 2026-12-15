# Tarefas

Aplicativo web monousuário para acompanhar tarefas em formato de checklist, com categorias, horários, alarmes e tarefas recorrentes. Projeto pessoal de portfólio, feito com Vue.js no front-end e Laravel no back-end.

## Funcionalidades

- Checklist de tarefas organizadas por categorias (Trabalho, Estudo, Lazer etc.), com possibilidade de criar novas categorias
- Visões de todas as tarefas, do dia, dos próximos dias, das recorrentes e agrupada por categoria
- Botão flutuante (FAB) em todas as telas de tarefas, que cria uma nova tarefa já configurada com a data selecionada em Hoje, a recorrência diária em Recorrentes ou a categoria em `/categorias/:id`; nas demais telas, o diálogo abre sem configuração padrão
- Data e horário opcionais em cada tarefa, escolhidos em um calendário de dias e em um dial de horário
- Notificações do navegador e popup de alarme quando chega a hora da tarefa
- Tarefas recorrentes por dia, por horário ou por ambos
- Uso individual: não há contas, login nem separação de usuários

## Tecnologias

| Camada    | Tecnologias                                                                        |
| --------- | ---------------------------------------------------------------------------------- |
| Front-end | Vue 3, TypeScript, Vite, Vue Router, Pinia, Vuetify, Tailwind CSS, Axios, date-fns |
| Back-end  | Laravel (API REST), PostgreSQL 17                                                  |

## Estrutura

```
tasklist_manager/
├─ backend/     # API em Laravel
├─ frontend/    # Aplicação Vue
├─ docker/      # Scripts de inicialização do Postgres
├─ docker-compose.yaml
└─ ARCHITECTURE.md
```

No back-end, as rotas ficam em `routes/api.php`, os controllers em `app/Http/Controllers/Api`, os Resources que formatam a resposta JSON em `app/Http/Resources` e a regra de recorrência no model `Task` (`Task::occursOn()`). No front-end, as telas ficam em `src/views`, os componentes em `src/components`, o estado em `src/stores` e as chamadas à API em `src/api`.

## Como rodar

### Docker (recomendado)

Requisitos: Docker e Docker Compose.

```bash
docker compose up -d
docker compose logs -f
```

- Back-end: `http://localhost:8000/api`
- Front-end: `http://localhost:5173`
- PostgreSQL: banco `tasklist`, com os dados persistidos em `./postgres_data`.

O `entrypoint.sh` do back-end instala as dependências (se necessário), gera a `APP_KEY` e recria o schema com `migrate:fresh --seed` antes de subir o servidor. Como o `migrate:fresh` apaga as tabelas existentes, os dados do banco são perdidos a cada reinicialização do container do back-end. O banco de testes `tasklist_test` é criado automaticamente por `docker/initdb/01-create-test-db.sql` quando o volume do PostgreSQL está vazio. Em um volume já existente, crie-o uma vez:

```bash
docker compose exec db sh -c 'createdb -U "$POSTGRES_USER" tasklist_test'
```

### Back-end local (sem Docker)

Requisitos: PHP 8.4, Composer e um PostgreSQL acessível.

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
# edite o .env com DB_CONNECTION=pgsql, DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME e DB_PASSWORD
php artisan migrate
php artisan serve
```

A API fica disponível em `http://localhost:8000/api`.

### Front-end

```bash
cd frontend
npm install
npm run dev
```

O arquivo `frontend/.env` é opcional e permite sobrescrever o endereço padrão da API (`http://localhost:8000`):

```
VITE_API_URL=http://localhost:8000
```

A aplicação abre em `http://localhost:5173`. O back-end precisa liberar essa origem no CORS (`config/cors.php`).

## API

Todas as datas trafegam como `YYYY-MM-DD` e os horários como `HH:mm`. As respostas não usam o envelope `data` do Laravel.

| Método | Rota                     | Descrição                                                                                                  | Resposta                                        |
| ------ | ------------------------ | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| GET    | `/api/categories`        | Lista categorias                                                                                           | `200 Category[]`                                |
| POST   | `/api/categories`        | Cria uma categoria                                                                                         | `201 { message, category }`                     |
| GET    | `/api/categories/{id}`   | Detalha uma categoria                                                                                      | `200 Category`                                  |
| GET    | `/api/categories/{id}/tasks` | Lista todas as tarefas da categoria, de qualquer data, inclusive concluídas                            | `200 Task[]`, sem filtro de data                |
| PUT    | `/api/categories/{id}`   | Edita uma categoria                                                                                        | `200 { message, category }`                     |
| DELETE | `/api/categories/{id}`   | Remove uma categoria                                                                                       | `204`, ou `403` se `is_protected`               |
| GET    | `/api/tasks`             | Lista as tarefas que ocorrem na data (`?date=YYYY-MM-DD`, padrão hoje) e/ou na categoria (`?category_id=`) | `200 Task[]`, ordenado por horário              |
| GET    | `/api/tasks/upcoming`    | Ocorrências dos próximos 7 dias (hoje até hoje + 6)                                                        | `200 Task[]`, com `occurrence_date` de cada dia |
| GET    | `/api/tasks/recurring`   | Lista as tarefas com `recurrence_type != none`                                                             | `200 Task[]`                                    |
| GET    | `/api/tasks/all`         | Lista todas as tarefas, de qualquer data, inclusive as sem categoria e as concluídas                       | `200 Task[]`, sem filtro de data                |
| POST   | `/api/tasks`             | Cria uma tarefa                                                                                            | `201 { message, task }`                         |
| GET    | `/api/tasks/{id}`        | Detalha uma tarefa                                                                                         | `200 Task`                                      |
| PUT    | `/api/tasks/{id}`        | Edita uma tarefa                                                                                           | `200 { message, task }`                         |
| DELETE | `/api/tasks/{id}`        | Remove uma tarefa                                                                                          | `204`                                           |
| POST   | `/api/tasks/{id}/toggle` | Marca ou desmarca a ocorrência da data enviada                                                             | `200 Task` com `done` invertido                 |

Categorias com `is_protected = true` não podem ser removidas: o `DELETE` retorna `403`. `GET /api/categories/{id}/tasks` retorna `404` quando a categoria não existe.

Formato de uma tarefa:

```json
{
  "id": 1,
  "title": "Revisar PR",
  "notes": null,
  "category_id": 2,
  "category": { "id": 2, "name": "Trabalho", "color": "#4b5bd6" },
  "date": "2026-12-01",
  "time": "09:00",
  "recurrence_type": "weekly",
  "recurrence_days": [1, 2, 3, 4, 5],
  "done": false,
  "occurrence_date": "2026-12-01"
}
```

- Em `GET /tasks`, `GET /tasks/upcoming` e `POST /tasks/{id}/toggle`, `occurrence_date` é o dia da ocorrência listada e `done` é o estado daquela ocorrência.
- Em `GET /tasks/{id}`, `POST /tasks` e `PUT /tasks/{id}`, `occurrence_date` é `null` e `done` vem de `is_done` (usado apenas por tarefas sem recorrência).
- Em `GET /tasks/all` e `GET /categories/{id}/tasks`, `occurrence_date` é `null` e `done` vem de `is_done`: são as definições das tarefas, não ocorrências. Cada tarefa recorrente aparece uma única vez.
- A ordem de `/tasks/all` e `/categories/{id}/tasks` é `date` ascendente (nulos por último), depois `time` e `id`.
- Tarefas `none` sem data aparecem em “Hoje”, concluídas ou não, e não em “Próximas”; tarefas recorrentes sem data começam imediatamente.
- `monthly` no dia 31 cai no último dia dos meses mais curtos.

Erros de validação retornam `422` no formato `{ "message": "...", "errors": { campo: [...] } }`.

## Como funcionam as recorrências

Cada tarefa guarda a regra de repetição (`none`, `daily`, `weekly` ou `monthly`). A conclusão de uma tarefa recorrente é registrada por data em `task_completions`, então marcar a tarefa como feita hoje não afeta os outros dias. A decisão de qual dia a tarefa ocorre fica em `Task::occursOn()`.

Tarefas `daily` e `weekly` podem ser criadas sem data (começam imediatamente); `monthly` exige uma data de início.

## Como funcionam os alarmes

Com a aba aberta, o front-end consulta as tarefas do dia a cada 30 segundos e, na hora marcada, dispara uma notificação do navegador e um popup de alarme. É necessário permitir as notificações quando o navegador pedir.

## Testes

Backend:

```bash
docker compose exec backend php artisan test
```

Frontend:

```bash
docker compose exec frontend npm run test -- --run
```

Os testes do backend forçam `DB_CONNECTION=pgsql` e `DB_DATABASE=tasklist_test` no `backend/phpunit.xml`, então o banco de desenvolvimento (`tasklist`) não é utilizado pela suíte. O `TestCase` define `$seed = true`, então o `DatabaseSeeder` é executado e as categorias padrão existem nos testes. O banco `tasklist_test` precisa existir.
