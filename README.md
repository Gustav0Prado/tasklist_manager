# Tarefas

Aplicativo web para acompanhar tarefas em formato de checklist, com categorias, horários, alarmes e tarefas recorrentes. Projeto pessoal de portfólio, feito com Vue.js no front-end e Laravel no back-end.

![Repo-Demo.gif](Repo-Demo.gif "Demo da Repo")

## Funcionalidades

- Checklist de tarefas organizadas por categorias (Trabalho, Estudo, Lazer etc.), com possibilidade de criar novas categorias
- Visões de todas as tarefas, do dia, dos próximos dias, das recorrentes e agrupada por categoria
- Botão flutuante (FAB) em todas as telas de tarefas, que cria uma nova tarefa já configurada com a data selecionada em Hoje, a recorrência diária em Recorrentes ou a categoria em `/categorias/:id`; nas demais telas, o diálogo abre sem configuração padrão
- Data e horário opcionais em cada tarefa, escolhidos em um calendário de dias e em um dial de horário
- Notificações do navegador e popup de alarme quando chega a hora da tarefa
- Tarefas recorrentes por dia, por horário ou por ambos
- Persistência por navegador: não há cadastro nem login; o back-end cria um usuário convidado por sessão do navegador (cookie do Laravel + `guest_id`), com categorias e tarefas isoladas por usuário. O front-end guarda o `guest_id` em `localStorage` e o envia no header `X-Guest-Id`, então a identidade sobrevive mesmo se o cookie não for enviado; limpar os dados do navegador inicia um novo usuário.
- Aviso ao abrir o site informando que o aplicativo é experimental, que os dados ficam vinculados ao navegador e à sessão atual e que a lentidão na primeira abertura é normal por causa dos planos gratuitos de hospedagem e banco de dados; para fechar, é necessário segurar o botão por 5 segundos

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

O `entrypoint.sh` do back-end instala as dependências (se necessário), aplica as migrations pendentes com `php artisan migrate --force --seed`, limpa os caches e sobe o servidor. Os dados e as sessões ficam persistidos no PostgreSQL (`./postgres_data`) enquanto o volume existir. O `DatabaseSeeder` não cria mais categorias globais: as cinco categorias padrão são criadas para cada usuário convidado no primeiro request (`IdentifyGuest`). O banco de testes `tasklist_test` é criado automaticamente por `docker/initdb/01-create-test-db.sql` quando o volume do PostgreSQL está vazio. Em um volume já existente, crie-o uma vez:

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

A aplicação abre em `http://localhost:5173`. O back-end libera essa origem no CORS (`config/cors.php`) com `supports_credentials = true`, e o axios usa `withCredentials: true` para enviar o cookie de sessão e o header `X-Guest-Id` com o UUID salvo no `localStorage`. Em produção, quando front e back estiverem em domínios diferentes, use HTTPS e configure `SESSION_SAME_SITE=none` e `SESSION_SECURE_COOKIE=true` no back-end para o navegador enviar o cookie entre sites.

### Hospedagem em planos gratuitos (Render + Neon)

O front-end pode rodar na Vercel e o back-end no Render usando PostgreSQL no Neon. Nos planos gratuitos:

- o serviço do Render hiberna após um período sem acessos, e o Neon também pode levar alguns segundos para responder na primeira conexão. Por isso, a primeira abertura do site e algumas ações podem demorar mais que o normal; isso é esperado e não indica erro;
- como front e back ficam em domínios diferentes, o cookie de sessão é cross-site: use HTTPS no back-end e configure `SESSION_SAME_SITE=none` e `SESSION_SECURE_COOKIE=true` no Render. O front também envia `X-Guest-Id` a partir do `localStorage`, então o convidado é reutilizado mesmo quando o cookie não é armazenado;
- no Neon, use `DB_SSLMODE=require` (o Neon exige SSL) e as credenciais do banco nas variáveis `DB_*` do Render.

O plano gratuito do Render não oferece shell/CLI. Para zerar os dados sem apagar o schema, abra o **SQL Editor** do Neon e execute:

```sql
TRUNCATE TABLE task_completions, tasks, categories, sessions, personal_access_tokens, password_reset_tokens, users RESTART IDENTITY CASCADE;
```

Isso remove tarefas, categorias (inclusive as legadas sem `user_id`), usuários convidados e sessões; no próximo acesso um novo convidado é criado com as cinco categorias padrão. A tabela `migrations` é preservada.

Se quiser realmente recriar o schema (`migrate:fresh`), rode localmente apontando para o Neon (com PHP e Composer instalados):

```bash
cd backend
DB_CONNECTION=pgsql \
DB_HOST=... \
DB_PORT=5432 \
DB_DATABASE=... \
DB_USERNAME=... \
DB_PASSWORD=... \
DB_SSLMODE=require \
php artisan migrate:fresh --seed --force
```

Como alternativa sem CLI, no SQL Editor do Neon execute `DROP SCHEMA public CASCADE; CREATE SCHEMA public;` e faça um novo deploy manual no Render; o `entrypoint.sh` roda `php artisan migrate --force --seed` e recria as tabelas. Evite fazer isso enquanto o site estiver em uso.

## API

Todas as datas trafegam como `YYYY-MM-DD` e os horários como `HH:mm`. As respostas não usam o envelope `data` do Laravel.

Cada navegador recebe um cookie de sessão do Laravel (`SESSION_DRIVER=database`) e um usuário convidado identificado por `users.guest_id` (UUID gerado/guardado em `localStorage` pelo front e enviado no header `X-Guest-Id`; o back-end também mantém `session('guest_id')` e devolve `X-Guest-Id`). Categorias e tarefas pertencem a esse usuário: listagens e buscas só enxergam os próprios dados, IDs de outro usuário retornam `404` e um `category_id` de outro usuário falha na validação (`422`). No primeiro request do usuário, as cinco categorias padrão protegidas são criadas.

| Método | Rota                         | Descrição                                                                                                  | Resposta                                        |
| ------ | ---------------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| GET    | `/api/categories`            | Lista categorias                                                                                           | `200 Category[]`                                |
| POST   | `/api/categories`            | Cria uma categoria                                                                                         | `201 { message, category }`                     |
| GET    | `/api/categories/{id}`       | Detalha uma categoria                                                                                      | `200 Category`                                  |
| GET    | `/api/categories/{id}/tasks` | Lista todas as tarefas da categoria, de qualquer data, inclusive concluídas                                | `200 Task[]`, sem filtro de data                |
| PUT    | `/api/categories/{id}`       | Edita uma categoria                                                                                        | `200 { message, category }`                     |
| DELETE | `/api/categories/{id}`       | Remove uma categoria                                                                                       | `204`, ou `403` se `is_protected`               |
| GET    | `/api/tasks`                 | Lista as tarefas que ocorrem na data (`?date=YYYY-MM-DD`, padrão hoje) e/ou na categoria (`?category_id=`) | `200 Task[]`, ordenado por horário              |
| GET    | `/api/tasks/upcoming`        | Ocorrências dos próximos 7 dias (hoje até hoje + 6)                                                        | `200 Task[]`, com `occurrence_date` de cada dia |
| GET    | `/api/tasks/recurring`       | Lista as tarefas com `recurrence_type != none`                                                             | `200 Task[]`                                    |
| GET    | `/api/tasks/all`             | Lista todas as tarefas, de qualquer data, inclusive as sem categoria e as concluídas                       | `200 Task[]`, sem filtro de data                |
| POST   | `/api/tasks`                 | Cria uma tarefa                                                                                            | `201 { message, task }`                         |
| GET    | `/api/tasks/{id}`            | Detalha uma tarefa                                                                                         | `200 Task`                                      |
| PUT    | `/api/tasks/{id}`            | Edita uma tarefa                                                                                           | `200 { message, task }`                         |
| DELETE | `/api/tasks/{id}`            | Remove uma tarefa                                                                                          | `204`                                           |
| POST   | `/api/tasks/{id}/toggle`     | Marca ou desmarca a ocorrência da data enviada                                                             | `200 Task` com `done` invertido                 |

Categorias com `is_protected = true` não podem ser removidas: o `DELETE` retorna `403`. `GET /api/categories/{id}/tasks` retorna `404` quando a categoria não existe ou pertence a outro usuário. As categorias padrão (Trabalho, Estudo, Lazer, Saúde e Casa) são criadas para cada usuário convidado e não podem ser excluídas, mas podem ser editadas.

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

Os testes do backend forçam `DB_CONNECTION=pgsql` e `DB_DATABASE=tasklist_test` no `backend/phpunit.xml`, então o banco de desenvolvimento (`tasklist`) não é utilizado pela suíte. O `TestCase` define `$seed = true` e oferece `createGuestSession()` para simular um navegador com cookie de sessão e usuário convidado. O `GuestSessionTest` cobre criação de usuário e categorias padrão, reuso na mesma sessão, isolamento entre navegadores, validação de categoria de outro usuário e CORS. O banco `tasklist_test` precisa existir.
