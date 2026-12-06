# Arquitetura

Guia de referência para o desenvolvimento. Quando uma decisão mudar, atualize aqui primeiro.

## 1. Visão geral

```text
Navegador (Vue 3 + Vuetify + Tailwind)
   │  axios  ── JSON ──►  Laravel (API REST, /api/*)  ──► PostgreSQL
   │
   └─ useAlarms: a cada 30 s consulta GET /api/tasks?date=hoje
      e dispara Notification + AlarmDialog na hora marcada
```

- Monousuário: sem login, sem Sanctum, sem `user_id` nas tabelas.
- O back-end só guarda e calcula dados. Alarmes e notificações são responsabilidade do front.

## 2. Pastas

```text
tasklist_manager/
├─ docker-compose.yaml
├─ docker/initdb/01-create-test-db.sql
├─ ARCHITECTURE.md
├─ backend/
│  ├─ Dockerfile
│  ├─ entrypoint.sh
│  ├─ app/Console/Commands/MakeApiResource.php
│  ├─ app/Http/Controllers/Api/{CategoryController,TaskController}.php
│  ├─ app/Http/Requests/{IndexTaskRequest,StoreTaskRequest,UpdateTaskRequest,ToggleTaskRequest}.php
│  ├─ app/Http/Requests/{StoreCategoryRequest,UpdateCategoryRequest}.php
│  ├─ app/Http/Resources/TaskResource.php
│  ├─ app/Models/{Category,Task,TaskCompletion}.php
│  ├─ config/app.php
│  ├─ database/{migrations,seeders,factories}/
│  ├─ routes/api.php
│  ├─ tests/Feature/{CategoryTest,TaskTest}.php
│  └─ phpunit.xml
└─ frontend/src/
   ├─ App.vue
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
| is_protected | boolean | se `true`, a categoria não pode ser excluída pela API |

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

**task_completions**

Conclusão de tarefas recorrentes, uma linha por dia.

| Coluna | Tipo | Observação |
|---|---|---|
| id | bigint | |
| task_id | FK | `cascadeOnDelete` |
| date | date | dia concluído; único junto com `task_id` |

## 4. Regra de recorrência (`Task::occursOn`)

A regra fica no model `Task`, em `occursOn(string $date)`. Uma tarefa aparece no dia **D** quando:

| Tipo | Aparece quando |
|---|---|
| `none` | `date == D`, ou `date` é nulo e D é hoje (aparece em Hoje, concluída ou não) |
| `daily` | `D >= date` (ou `date` nulo: todo dia) |
| `weekly` | `D >= date` e o dia da semana de D está em `recurrence_days` |
| `monthly` | `D >= date` e `dia(D) == min(dia(date), diasNoMês(D))` |

Em `monthly`, o dia 31 cai no último dia dos meses mais curtos (fevereiro, abril, junho, setembro e novembro). `monthly` exige `date`; `daily` e `weekly` aceitam `date` nulo e começam imediatamente. `none` sem data aparece apenas em Hoje e não entra em `GET /tasks/upcoming`.

`done` na ocorrência:
- Se `none`, vale `is_done`.
- Senão, existe linha em `task_completions` com `(task_id, D)`.

O `occurrence_date` não é calculado pelo model: ele é a data consultada pelo endpoint (`index`, `upcoming` ou `toggle`) e é formatado pelo `TaskResource`.

Tarefa só com horário e sem data: use `daily` com `time` preenchido.

## 5. API

Convenções:
- Datas em `YYYY-MM-DD`; horas em `HH:mm`.
- Respostas sem o envelope `data` do Laravel (`JsonResource::withoutWrapping()`).
- O `TaskResource` é o único lugar que formata o `Task` retornado ao front.
- Erros de validação em `422` no formato `{ "message": "...", "errors": { campo: [...] } }`.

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

`occurrence_date` e `done`:
- Em `GET /tasks`, `GET /tasks/upcoming` e `POST /tasks/{id}/toggle`, `occurrence_date` é o dia da ocorrência listada e `done` é o estado daquela ocorrência (`task_completions` para recorrentes, `is_done` para `none`).
- Em `POST /tasks`, `PUT /tasks/{id}` e `GET /tasks/{id}`, `occurrence_date` é `null` e `done` vem de `is_done`.

| Método | Rota | Corpo / query | Resposta |
|---|---|---|---|
| GET | `/api/categories` | | `Category[]` |
| POST | `/api/categories` | `{ name, color }` | `201 { message, category }` |
| GET | `/api/categories/{id}` | | `Category` |
| PUT | `/api/categories/{id}` | `{ name?, color? }` | `{ message, category }` |
| DELETE | `/api/categories/{id}` | | `204`, ou `403` se `is_protected` |
| GET | `/api/tasks` | `?date=YYYY-MM-DD&category_id=` | `Task[]` das ocorrências do dia (padrão: hoje), ordenadas por hora |
| GET | `/api/tasks/upcoming` | | `Task[]` das ocorrências de hoje até hoje + 6, com `occurrence_date` de cada dia |
| GET | `/api/tasks/recurring` | | `Task[]` com `recurrence_type != none` |
| POST | `/api/tasks` | `TaskPayload` | `201 { message, task }` |
| GET | `/api/tasks/{id}` | | `Task` |
| PUT | `/api/tasks/{id}` | `Partial<TaskPayload>` | `{ message, task }` |
| DELETE | `/api/tasks/{id}` | | `204` sem corpo |
| POST | `/api/tasks/{id}/toggle` | `{ date }` | `Task` da ocorrência, com `done` invertido |

Categorias com `is_protected = true` não podem ser removidas: o `DELETE` retorna `403`.

Regras de `GET /tasks`:
- Busca SQL grosseira (`date IS NULL OR date <= D`), filtro final por `Task::occursOn(D)` e ordenação por `time`.
- Inclui `daily`, `weekly` e `monthly` iniciadas em D ou antes.
- Inclui `none` com `date == D` e `none` sem data no dia de hoje.
- `category_id` é validado com `exists:categories,id`.

Validação de `StoreTaskRequest` e `UpdateTaskRequest`:
- `title` obrigatório (máx. 120).
- `category_id` existente e opcional.
- `date` em `Y-m-d` e opcional. No `StoreTaskRequest`, é obrigatório apenas para `monthly`; `daily`, `weekly` e `none` aceitam `null`. No `UpdateTaskRequest`, é obrigatório apenas ao transformar uma tarefa sem data em `monthly`.
- `time` em `H:i`.
- `recurrence_type` em `none,daily,weekly,monthly`.
- `recurrence_days` obrigatório se `weekly`, com cada item entre 0 e 6.
- No update, os demais campos são opcionais (`sometimes`).

Datas e horários usam o timezone definido em `APP_TIMEZONE` (`America/Sao_Paulo` no `.env`), lido por `config/app.php`.

Ajustes únicos no Laravel:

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

A permissão de notificação deve ser pedida por um clique do usuário (`askNotificationPermission()` na tela de configurações).

Com a aba fechada não há alarme; isso exigiria Service Worker e Web Push.

## 10. Docker

```bash
docker compose up -d      # sobe backend (8000) e frontend (5173)
docker compose logs -f    # acompanha os logs
docker compose down       # derruba tudo
```

- O PostgreSQL 17 sobe com os dados persistidos em `./postgres_data`, mas o back-end roda `migrate:fresh --seed` a cada inicialização, recriando as tabelas e apagando os dados existentes.
- O back-end executa o `composer install` (se necessário), gera a `APP_KEY` e recria o schema com `migrate:fresh --seed` ao iniciar (`backend/entrypoint.sh`). O banco de testes `tasklist_test` é criado automaticamente por `docker/initdb/01-create-test-db.sql` em volumes novos; em volumes antigos, crie-o uma vez com `docker compose exec db sh -c 'createdb -U "$POSTGRES_USER" tasklist_test'`.
- O front roda `npm install` e `npm run dev` com `VITE_API_URL=http://localhost:8000`.
- Comandos pontuais: `docker compose exec backend php artisan ...` e `docker compose exec backend php artisan test` (o `phpunit.xml` força `tasklist_test`).
- O CI roda na branch `develop`: `.github/workflows/backend-tests.yml` executa a suíte Laravel em um PostgreSQL 16 efêmero e `.github/workflows/frontend-tests.yml` executa os testes Vitest e o build do front.

## 11. Ordem de implementação

1. Migrations e models (`categories`, `tasks`, `task_completions`) e seeder com as categorias padrão.
2. `CategoryController` + rotas.
3. `Task::occursOn()` + `GET /tasks`, com testes.
4. `POST/PUT/DELETE /tasks` e `toggle`.
5. Front: `TodayView` + `TaskList` + `TaskItem` com `toggle`.
6. `TaskDialog` com os pickers e `RecurrenceSelect`.
7. Categorias no `AppSidebar` e `CategoryFormDialog`.
8. `UpcomingView` e `RecurringView`.
9. `useAlarms`, `AlarmDialog` e `SettingsView`.

---

# 12. Organização do GitHub

O desenvolvimento será organizado utilizando GitHub Issues, Milestones, Branches e Pull Requests.

A branch `develop` é a branch de integração, onde as funcionalidades são integradas e testadas. A branch `main` mantém as versões estáveis.

## 12.1. Branches

Cada funcionalidade ou correção relevante deve ser desenvolvida em uma branch própria, criada a partir da `develop`.

Padrões de nomenclatura:

| Prefixo | Utilização | Exemplo |
|---|---|---|
| `feature/` | Novas funcionalidades | `feature/task-crud-api` |
| `fix/` | Correções | `fix/task-recurrence-date` |
| `chore/` | Configurações e manutenção | `chore/docker-configuration` |
| `docs/` | Documentação | `docs/update-architecture` |
| `test/` | Testes | `test/task-recurrence` |

Exemplos de branches:

```text
develop
├── feature/category-model
├── feature/task-model
├── feature/task-completions
├── feature/category-api
├── feature/recurrence-service
├── feature/task-list-api
├── feature/task-crud-api
├── feature/task-toggle-api
├── feature/frontend-api-client
├── feature/tasks-store
├── feature/today-view
├── feature/task-dialog
└── feature/use-alarms
```

Regras:

- Criar branches a partir da `develop` atualizada.
- Uma branch deve representar uma funcionalidade ou conjunto pequeno e relacionado de alterações.
- Não criar branches diretamente para cada arquivo.
- Não é obrigatório criar uma branch para issues exclusivamente documentais ou alterações triviais.
- Evitar branches de longa duração.
- Após o merge, excluir a branch utilizada.

## 12.2. Labels

As labels serão utilizadas para identificar a natureza e a prioridade das issues.

| Label | Utilização |
|---|---|
| `backend` | Desenvolvimento do Laravel |
| `frontend` | Desenvolvimento do Vue |
| `database` | Models, migrations e banco de dados |
| `testing` | Testes automatizados e manuais |
| `documentation` | Documentação |
| `infrastructure` | Docker e configurações do ambiente |
| `enhancement` | Novas funcionalidades |
| `bug` | Correções de problemas |
| `priority: high` | Alta prioridade |
| `priority: medium` | Média prioridade |
| `priority: low` | Baixa prioridade |

Uma issue pode receber mais de uma label quando necessário.

## 12.3. Fluxo de desenvolvimento

O fluxo padrão para implementar uma funcionalidade será:

1. **Criar uma Issue:** descrever o objetivo, o comportamento esperado e os critérios de aceitação.
2. **Criar uma Branch:** utilizar o padrão de nomenclatura definido anteriormente.
3. **Desenvolver:** implementar a funcionalidade e realizar os testes necessários.
4. **Abrir um Pull Request:** descrever as alterações e vincular a issue relacionada.
5. **Revisar e integrar:** verificar o código, executar os testes e fazer merge na `develop`.
6. **Finalizar:** encerrar a issue e excluir a branch após o merge.

O Pull Request deve referenciar a issue utilizando:

```text
Closes #123
```

O merge deve ocorrer somente após verificar que a implementação atende aos critérios de aceitação.

## 12.4. Templates de Issues e Pull Requests

### Issue Template

```markdown
## Objetivo

Descreva o que precisa ser implementado.

## Comportamento esperado

- [ ] Comportamento 1
- [ ] Comportamento 2

## Critérios de aceitação

- [ ] Critério 1
- [ ] Critério 2

## Dependências

Issues relacionadas ou pré-requisitos.
```

### Pull Request Template

```markdown
## Descrição

O que foi implementado?

## Alterações

-
-

## Testes

- [ ] Testado localmente
- [ ] Testes automatizados executados

## Issue relacionada

Closes #
```

Os templates podem ser adicionados ao repositório em:

```text
.github/
├── ISSUE_TEMPLATE/
│   └── feature.md
└── PULL_REQUEST_TEMPLATE.md
```

## 12.5. Issues

As funcionalidades serão divididas em issues menores, cada uma representando uma entrega identificável.

As issues devem:

- Ter títulos objetivos, preferencialmente seguindo Conventional Commits.
- Descrever o objetivo da implementação.
- Definir critérios de aceitação verificáveis.
- Receber as labels correspondentes.
- Ser associadas ao milestone adequado.
- Indicar dependências de outras issues quando existirem.

## 12.6. Milestones

Os milestones representam as grandes etapas de desenvolvimento. Cada issue deve ser associada ao milestone correspondente.

A ordem de execução será:

| Ordem | Milestone | Objetivo |
|---|---|---|
| 1 | M0 — Project Setup | Estrutura inicial e ambiente Docker |
| 2 | M1 — Backend Foundation | Banco de dados, models e categorias |
| 3 | M2 — Tasks API | Tarefas, recorrências e conclusões |
| 4 | M3 — Frontend Foundation | Estrutura Vue, stores e navegação |
| 5 | M4 — Task Management UI | Interface de tarefas e categorias |
| 6 | M5 — Advanced Features | Próximas tarefas, recorrências e alarmes |

A conclusão de um milestone indica que suas issues foram implementadas e integradas à `develop`.

O desenvolvimento deve priorizar entregas funcionais e incrementais. Sempre que possível, integrar funcionalidades do backend e frontend progressivamente, evitando manter as duas camadas isoladas por longos períodos.

---

**Regra geral:** este documento é a referência central da arquitetura e organização do projeto. Alterações nas decisões técnicas ou no planejamento devem ser refletidas aqui antes de serem implementadas.
