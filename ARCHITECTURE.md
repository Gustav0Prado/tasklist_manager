# Arquitetura

Guia de referência para o desenvolvimento. Quando uma decisão mudar, atualize aqui primeiro.

## 1. Visão geral

```
Navegador (Vue 3 + Vuetify + Tailwind)
   │  axios  ── JSON ──►  Laravel (API REST, /api/*)  ──►  SQLite
   │
   └─ useAlarms: a cada 30 s consulta GET /api/tasks?date=hoje
      e dispara Notification + AlarmDialog na hora marcada
```

- Monousuário: sem login, sem Sanctum, sem `user_id` nas tabelas.
- O back-end só guarda e calcula dados. Alarmes e notificações são responsabilidade do front.

## 2. Pastas

```
tarefas-app/
├─ docker-compose.yml
├─ docker/backend/{Dockerfile,entrypoint.sh}
├─ architecture.md
├─ backend/
│  ├─ app/Http/Controllers/Api/{CategoryController,TaskController}.php
│  ├─ app/Http/Requests/{StoreTaskRequest,StoreCategoryRequest}.php
│  ├─ app/Http/Resources/{TaskResource,CategoryResource}.php
│  ├─ app/Models/{Category,Task,TaskCompletion}.php
│  ├─ app/Services/RecurrenceService.php
│  └─ routes/api.php
└─ frontend/src/
   ├─ App.vue                 # v-app, drawer, app-bar, router-view e diálogos globais
   ├─ api/                    # http.ts, tasks.ts, categories.ts
   ├─ components/
   ├─ composables/            # useAlarms.ts
   ├─ router/index.ts
   ├─ stores/                 # ui.ts, tasks.ts, categories.ts
   ├─ styles/                 # layers.css, tailwind.css
   ├─ types/index.ts
   └─ views/
```

## 3. Modelo de dados

**categories**

| Coluna | Tipo | Observação |
|---|---|---|
| id | bigint | |
| name | string(40) | único |
| color | string(7) | hex, ex.: `#4b5bd6` |

**tasks**

| Coluna | Tipo | Observação |
|---|---|---|
| id | bigint | |
| title | string(120) | obrigatório |
| notes | text, null | |
| category_id | FK, null | `nullOnDelete`: apagar a categoria não apaga a tarefa |
| date | date, null | data da tarefa, ou data de início se for recorrente |
| time | string(5), null | `HH:mm` |
| recurrence_type | string | `none`, `daily`, `weekly`, `monthly` |
| recurrence_days | json, null | lista de 0 (domingo) a 6 (sábado), só em `weekly` |
| is_done | boolean | usado só quando `recurrence_type = none` |

**task_completions** (conclusão de tarefas recorrentes, uma linha por dia)

| Coluna | Tipo | Observação |
|---|---|---|
| id | bigint | |
| task_id | FK | `cascadeOnDelete` |
| date | date | dia concluído; único junto com `task_id` |

## 4. Regra de recorrência (`RecurrenceService`)

Uma tarefa aparece no dia **D** quando:

| Tipo | Aparece quando |
|---|---|
| `none` | `date == D`, ou `date` é nulo e a tarefa ainda não foi concluída (aparece em Hoje) |
| `daily` | `D >= date` (ou `date` nulo: todo dia) |
| `weekly` | `D >= date` e o dia da semana de D está em `recurrence_days` |
| `monthly` | `D >= date` e `dia(D) == dia(date)` |

`done` na ocorrência: se `none`, vale `is_done`; senão, existe linha em `task_completions` com `(task_id, D)`.

Tarefa só com horário e sem data: use `daily` com `time` preenchido.

## 5. API

Convenções: datas em `YYYY-MM-DD`, horas em `HH:mm`, respostas sem o envelope `data` (`JsonResource::withoutWrapping()`), erros de validação em `422` no formato `{ "message": "...", "errors": { campo: [...] } }`.

Formato do `Task` retornado:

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

Fora das listagens por data (`POST`, `PUT`, `GET /tasks/{id}`), `occurrence_date` é `null` e `done` vem de `is_done`.

| Método | Rota | Corpo / query | Resposta |
|---|---|---|---|
| GET | `/api/categories` | | `Category[]` |
| POST | `/api/categories` | `{ name, color }` | `201 Category` |
| PUT | `/api/categories/{id}` | `{ name?, color? }` | `Category` |
| DELETE | `/api/categories/{id}` | | `204` |
| GET | `/api/tasks` | `?date=YYYY-MM-DD&category_id=` | `Task[]` com as recorrências do dia, ordenadas por hora |
| GET | `/api/tasks/upcoming` | | `Task[]` dos próximos 7 dias, com `occurrence_date` |
| GET | `/api/tasks/recurring` | | `Task[]` com `recurrence_type != none` |
| POST | `/api/tasks` | `TaskPayload` | `201 Task` |
| GET | `/api/tasks/{id}` | | `Task` |
| PUT | `/api/tasks/{id}` | `Partial<TaskPayload>` | `Task` |
| DELETE | `/api/tasks/{id}` | | `204` |
| POST | `/api/tasks/{id}/toggle` | `{ date }` | `Task` da ocorrência, com `done` invertido |

Validação de `StoreTaskRequest`: `title` obrigatório (máx. 120); `category_id` existente e opcional; `date` em `Y-m-d`; `time` em `H:i`; `recurrence_type` em `none,daily,weekly,monthly`; `recurrence_days` obrigatório se `weekly` (lista de 0 a 6).

Ajustes únicos no Laravel:

```php
// app/Providers/AppServiceProvider.php, método boot()
\Illuminate\Http\Resources\Json\JsonResource::withoutWrapping();
```

```php
// config/cors.php (depois de php artisan config:publish cors)
'paths' => ['api/*'],
'allowed_origins' => ['http://localhost:5173'],
```

## 6. Rotas do front

| Rota | View | Dados |
|---|---|---|
| `/` | redireciona para `/hoje` | |
| `/hoje` | `TodayView` | `tasksApi.list({ date: hoje })` |
| `/categoria/:id` | `TodayView` | mesmo, com `category_id = id` (a view copia `route.params.id` para `store.categoryId`) |
| `/proximas` | `UpcomingView` | `tasksApi.upcoming()` agrupado por `occurrence_date` |
| `/recorrentes` | `RecurringView` | `tasksApi.recurring()` |
| `/configuracoes` | `SettingsView` | botão de permissão de notificação |

Criar e editar tarefas e categorias não tem rota: são diálogos globais abertos pela store `ui`.

## 7. Componentes

| Componente | Responsabilidade |
|---|---|
| `App.vue` | Estrutura (`v-app`), inicia `useAlarms`, carrega categorias, monta os diálogos globais |
| `AppSidebar` | Links de navegação, lista de categorias com cor, botão "Nova categoria" |
| `TaskList` | Recebe `tasks`; mostra estado vazio com chamada para criar |
| `TaskItem` | Checkbox (`toggle`), título, horário, categoria, chip de recorrência, menu editar/excluir |
| `TaskDialog` | Formulário de criar/editar; usa `editingTask` da store `ui` |
| `DatePickerField` | Encapsula `v-date-picker` (só dias) e emite `YYYY-MM-DD` |
| `TimePickerField` | Encapsula o dial (`v-time-picker`) e emite `HH:mm` |
| `RecurrenceSelect` | Tipo de repetição e, se semanal, os dias da semana |
| `CategoryFormDialog` | Cria e edita categoria (nome + cor) |
| `AlarmDialog` | Abre quando `ui.alarmTask` existe; botões "Concluir" e "Adiar 10 min" |

## 8. Stores e composables

| Item | Conteúdo |
|---|---|
| `stores/ui` | `taskDialog`, `editingTask`, `categoryDialog`, `alarmTask`, `snackbar`, `openTask()`, `showAlarm()`, `notify()` |
| `stores/tasks` | `tasks`, `loading`, `date`, `categoryId`, `fetch()`, `save()`, `remove()`, `toggle()` (otimista, desfaz em caso de erro) |
| `stores/categories` | `items`, `fetch()`, `save()`, `remove()` |
| `composables/useAlarms` | Polling de 30 s em `/tasks?date=hoje`; dispara `Notification` e `ui.showAlarm()` uma vez por tarefa/dia/hora |

## 9. Fluxo do alarme

1. `App.vue` chama `useAlarms()` ao montar.
2. A cada 30 s, busca as tarefas de hoje e procura as não concluídas cuja hora está dentro de uma janela de 2 minutos.
3. Para cada uma ainda não disparada: cria a `Notification` (se a permissão foi concedida) e define `ui.alarmTask`.
4. `AlarmDialog` abre. "Concluir" chama `tasksStore.toggle()`; "Adiar 10 min" fecha o diálogo e programa novo disparo daqui a 10 minutos.

A permissão de notificação deve ser pedida por um clique do usuário (`askNotificationPermission()` na tela de configurações). Com a aba fechada não há alarme; isso exigiria Service Worker e Web Push.

## 10. Docker

```bash
docker compose up -d      # sobe backend (8000) e frontend (5173)
docker compose logs -f    # acompanha os logs
docker compose down       # derruba tudo
```

- O back-end roda `composer install`, gera a chave, cria o SQLite e roda as migrations ao iniciar (`docker/backend/entrypoint.sh`).
- O front roda `npm install` e `npm run dev` com `VITE_API_URL=http://localhost:8000/api`.
- Os projetos precisam existir antes (`composer create-project` e `npm create vue`).
- Comandos pontuais: `docker compose exec backend php artisan make:model ...`

## 11. Ordem sugerida de implementação

1. Migrations e models (`categories`, `tasks`, `task_completions`) e seeder com as categorias padrão
2. `CategoryController` + rotas
3. `RecurrenceService` + `GET /tasks`, com testes
4. `POST/PUT/DELETE /tasks` e `toggle`
5. Front: `TodayView` + `TaskList` + `TaskItem` com `toggle`
6. `TaskDialog` com os pickers e `RecurrenceSelect`
7. Categorias no `AppSidebar` e `CategoryFormDialog`
8. `UpcomingView` e `RecurringView`
9. `useAlarms`, `AlarmDialog` e `SettingsView`
