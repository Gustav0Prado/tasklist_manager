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

- Sem contas ou login: cada navegador recebe um usuário convidado (`users.guest_id`, UUID). O front gera/guarda o UUID em `localStorage` (`tasklist:guest-id`) e o envia no header `X-Guest-Id`; o back-end também mantém `session('guest_id')`. Outro navegador/dispositivo (ou dados do site limpos) gera outro `guest_id` e outro usuário.
- Categorias e tarefas pertencem ao usuário (`user_id`) e só podem ser lidas ou alteradas por ele. No primeiro request de um novo usuário, `IdentifyGuest` cria as cinco categorias padrão protegidas.
- O cookie de sessão é enviado em todas as chamadas do front (`withCredentials: true` no axios e CORS com `supports_credentials => true`). O header `X-Guest-Id` tem prioridade sobre a sessão; se o cookie for bloqueado no contexto cross-site, o UUID do `localStorage` mantém a identidade estável. O backend também gera um UUID se nenhum dos dois existir.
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
│  ├─ app/Http/Middleware/IdentifyGuest.php
│  ├─ app/Http/Resources/TaskResource.php
│  ├─ app/Models/{Category,Task,TaskCompletion,User}.php
│  ├─ config/app.php
│  ├─ database/{migrations,seeders,factories}/
│  ├─ routes/api.php
│  ├─ tests/Feature/{CategoryTest,TaskTest,GuestSessionTest}.php
│  └─ phpunit.xml
└─ frontend/src/
   ├─ App.vue
   ├─ api/                    # http.ts, tasks.ts, categories.ts
   ├─ components/             # TaskList, TaskItem, AppSidebar, AppFAB, links e diálogos
   ├─ composable/             # useAlarms.ts, useRail.ts
   ├─ router/index.ts
   ├─ stores/                 # ui.ts, tasks.ts, categories.ts
   ├─ styles/                 # layers.css, tailwind.css
   ├─ types/index.ts
   ├─ utils/                  # themeStorage.ts, guestStorage.ts
   └─ views/                  # TodayView, AllView, CategoriesView, CategoryView, UpcomingView, RecurringView, SettingsView
```

## 3. Modelo de dados

**users**

Usuário convidado criado automaticamente pelo middleware `IdentifyGuest` na primeira requisição de uma sessão.

| Coluna   | Tipo        | Observação                                                                      |
| -------- | ----------- | ------------------------------------------------------------------------------- |
| id       | bigint      |                                                                                 |
| guest_id | uuid, null  | único; identifica o navegador/sessão                                            |
| name     | string      | `Convidado`                                                                     |
| email    | string      | único; `guest-<guest_id>@tasklist.local`                                        |
| password | string      | hash de uma senha aleatória (não há login)                                      |

**categories**

| Coluna       | Tipo            | Observação                                                                                                                    |
| ------------ | --------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| id           | bigint          |                                                                                                                               |
| user_id      | FK, null        | `user_id` dono da categoria; `cascadeOnDelete`. Fica `null` apenas em dados legados anteriores às sessões                      |
| name         | string(40)      | único junto com `user_id` (`unique(user_id, name)`), então usuários diferentes podem ter categorias com o mesmo nome           |
| color        | string(7)       | hex, ex.: `#4b5bd6`                                                                                                           |
| is_protected | boolean         | se `true`, a categoria não pode ser excluída pela API (pode ser editada). As cinco categorias padrão de cada usuário são protegidas; as criadas pelo usuário não |

**tasks**

| Coluna          | Tipo            | Observação                                            |
| --------------- | --------------- | ----------------------------------------------------- |
| id              | bigint          |                                                       |
| user_id         | FK, null        | `user_id` dono da tarefa; `cascadeOnDelete`. `null` só em dados legados |
| title           | string(120)     | obrigatório                                           |
| notes           | text, null      |                                                       |
| category_id     | FK, null        | `nullOnDelete`: apagar a categoria não apaga a tarefa |
| date            | date, null      | data da tarefa, ou data de início se for recorrente   |
| time            | string(5), null | `HH:mm`                                               |
| recurrence_type | string          | `none`, `daily`, `weekly`, `monthly`                  |
| recurrence_days | json, null      | lista de 0 (domingo) a 6 (sábado), só em `weekly`     |
| is_done         | boolean         | usado só quando `recurrence_type = none`              |

**task_completions**

Conclusão de tarefas recorrentes, uma linha por dia.

| Coluna  | Tipo   | Observação                               |
| ------- | ------ | ---------------------------------------- |
| id      | bigint |                                          |
| task_id | FK     | `cascadeOnDelete`                        |
| date    | date   | dia concluído; único junto com `task_id` |

## 4. Regra de recorrência (`Task::occursOn`)

A regra fica no model `Task`, em `occursOn(string $date)`. Uma tarefa aparece no dia **D** quando:

| Tipo      | Aparece quando                                                               |
| --------- | ---------------------------------------------------------------------------- |
| `none`    | `date == D`, ou `date` é nulo e D é hoje (aparece em Hoje, concluída ou não) |
| `daily`   | `D >= date` (ou `date` nulo: todo dia)                                       |
| `weekly`  | `D >= date` e o dia da semana de D está em `recurrence_days`                 |
| `monthly` | `D >= date` e `dia(D) == min(dia(date), diasNoMês(D))`                       |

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
   "category": {
      "id": 2,
      "name": "Trabalho",
      "color": "#4b5bd6"
   },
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
- Em `GET /tasks/recurring`, `occurrence_date` é `null`: essa lista mostra a regra de repetição, não ocorrências, e não tem checkbox.
- Em `GET /api/tasks/all` e em `GET /api/categories/{id}/tasks`, `occurrence_date` é `null` e `done` vem de `is_done`: essas listas mostram as definições das tarefas, não ocorrências.

| Método | Rota                     | Corpo / query                   | Resposta                                                                         |
| ------ | ------------------------ | ------------------------------- | -------------------------------------------------------------------------------- |
| GET    | `/api/categories`        |                                 | `Category[]`                                                                     |
| POST   | `/api/categories`        | `{ name, color }`               | `201 { message, category }`                                                      |
| GET    | `/api/categories/{id}`   |                                 | `Category`                                                                       |
| GET    | `/api/categories/{id}/tasks` |                             | `Task[]` com todas as tarefas da categoria, inclusive concluídas; recorrentes uma vez |
| PUT    | `/api/categories/{id}`   | `{ name?, color? }`             | `{ message, category }`                                                          |
| DELETE | `/api/categories/{id}`   |                                 | `204`, ou `403` se `is_protected`                                                |
| GET    | `/api/tasks`             | `?date=YYYY-MM-DD&category_id=` | `Task[]` das ocorrências do dia (padrão: hoje), ordenadas por hora               |
| GET    | `/api/tasks/upcoming`    |                                 | `Task[]` das ocorrências de hoje até hoje + 6, com `occurrence_date` de cada dia |
| GET    | `/api/tasks/recurring`   |                                 | `Task[]` com `recurrence_type != none`                                           |
| GET    | `/api/tasks/all`         |                                 | `Task[]` com todas as tarefas (qualquer data, inclusive sem categoria e concluídas); recorrentes uma vez |
| POST   | `/api/tasks`             | `TaskPayload`                   | `201 { message, task }`                                                          |
| GET    | `/api/tasks/{id}`        |                                 | `Task`                                                                           |
| PUT    | `/api/tasks/{id}`        | `Partial<TaskPayload>`          | `{ message, task }`                                                              |
| DELETE | `/api/tasks/{id}`        |                                 | `204` sem corpo                                                                  |
| POST   | `/api/tasks/{id}/toggle` | `{ date }`                      | `Task` da ocorrência, com `done` invertido                                       |

`GET /api/categories` continua leve: devolve as categorias com `id`, `name`, `color` e `is_protected`, sem `tasks`. É o formato usado pela sidebar.

`GET /api/tasks/all` devolve todas as tarefas, sem filtro de data e sem filtro de categoria: inclui tarefas sem categoria, concluídas e cada recorrente uma única vez. A ordem é `date` ascendente (nulos por último), depois `time` e `id`.

`GET /api/categories/{id}/tasks` não aplica `Task::occursOn()` nem filtro por `date`: devolve as tarefas `none` de qualquer data (inclusive sem data e concluídas) e cada recorrente uma única vez, como definição. Categoria inexistente retorna `404` pelo route model binding.

A tela `/categorias` reutiliza `GET /api/tasks/all` e filtra/agrupa no frontend apenas as tarefas com `category_id != null`; `/todas` usa o mesmo endpoint sem filtro. Assim, `/api/categories` permanece intocado.

Categorias com `is_protected = true` não podem ser removidas: o `DELETE` retorna `403`. O front esconde o botão de excluir dessas categorias, mas a proteção real é a do back-end. Como as cinco categorias padrão são criadas para cada usuário convidado (`User::createDefaultCategories()` chamado no `IdentifyGuest`), uma lista de categorias vazia no front significa falha de carregamento, nunca "sem categorias".

Regras de `GET /tasks`:

- Busca SQL grosseira (`date IS NULL OR date <= D`), filtro final por `Task::occursOn(D)` e ordenação por `time`.
- Inclui `daily`, `weekly` e `monthly` iniciadas em D ou antes.
- Inclui `none` com `date == D` e `none` sem data no dia de hoje.
- `category_id` é validado com `Rule::exists('categories', 'id')->where('user_id', usuário da sessão)`.

Validação de `StoreTaskRequest` e `UpdateTaskRequest`:

- `title` obrigatório (máx. 120).
- `category_id` existente, pertencente ao mesmo usuário e opcional.
- `date` em `Y-m-d` e opcional. No `StoreTaskRequest`, é obrigatório apenas para `monthly`; `daily`, `weekly` e `none` aceitam `null`. No `UpdateTaskRequest`, é obrigatório apenas ao transformar uma tarefa sem data em `monthly`.
- `time` em `H:i`.
- `recurrence_type` em `none,daily,weekly,monthly`.
- `recurrence_days` obrigatório se `weekly`, com cada item entre 0 e 6.
- No update, os demais campos são opcionais (`sometimes`).

Datas e horários usam o timezone definido em `APP_TIMEZONE` (`America/Sao_Paulo` no `.env`), lido por `config/app.php`.

Ajustes únicos no Laravel:

```php
// bootstrap/app.php: sessão e usuário convidado antes do route model binding
$middleware->prependToGroup('api', [StartSession::class, IdentifyGuest::class]);

// config/cors.php (depois de php artisan config:publish cors)
'paths' => ['api/*'],
'allowed_origins' => ['http://localhost:5173', 'https://tasklist-manager-dusky.vercel.app'],
'supports_credentials' => true,
'exposed_headers' => ['X-Guest-Id'],
```

Todas as consultas de `/api/categories*` e `/api/tasks*` são escopadas ao usuário da sessão. O `resolveRouteBinding` de `Category` e `Task` filtra por `user_id`, então IDs de outro usuário retornam `404`; `category_id` de outro usuário falha na validação (`422`).

No front, `frontend/src/api/http.ts` usa interceptors para gerar/ler o `guest_id` em `localStorage` (`tasklist:guest-id`) e enviar `X-Guest-Id` em todas as requisições, além de salvar o `X-Guest-Id` devolvido pelo back-end. `IdentifyGuest` dá prioridade ao header sobre `session('guest_id')`; se requisições paralelas tentarem criar o mesmo convidado, a violação de unicidade é capturada e o usuário vencedor é reutilizado, sem duplicar categorias.

## 6. Telas e rotas do front

### Layout

- **Aviso inicial:** ao abrir o site, o `ExperimentalNoticeDialog` é exibido em modal persistente (não fecha por clique fora ou Esc) com o aviso de que o aplicativo é experimental, que os dados pertencem ao navegador/sessão atual e que a lentidão na primeira abertura é normal por causa dos planos gratuitos de hospedagem e banco de dados. Para fechar, o usuário precisa segurar o botão "Segure para continuar (5s)" por 5 segundos; o botão mostra a contagem regressiva e uma barra de progresso, e soltar antes do tempo zera o progresso. Ao completar 5 segundos o modal fecha automaticamente e reaparece a cada carregamento da página.
- **Sidebar:** links de navegação (Todas, Hoje, Próximas, Recorrentes, Configurações) e a lista de categorias, com a cor de cada uma.
   - O link **"Todas"** da navegação fixa (`TaskLinks`) aponta para `/todas` (lista plana de todas as tarefas) e fica ativo quando `route.path === "/todas"`.
   - A lista de categorias é montada a partir de `categories.navItems`, que começa com o item virtual **"Todas"**. Esse item não é uma categoria do banco: tem `id: null`/`is_all: true`, é o único acesso a `/categorias` (visão agrupada) e fica ativo quando `route.path === "/categorias"`. Não mostra menu de três pontos.
   - O título **"Categorias"** é apenas um rótulo da seção, não é um link.
   - O botão "Nova categoria" fica apenas na sidebar e abre o `CategoryFormDialog`.
   - O menu de três pontos à direita de cada categoria real abre as opções editar (mesmo diálogo, com `ui.editingCategory`) e excluir (com `ConfirmDialog`). Excluir fica oculto quando `is_protected` for `true`.
   - Clicar no nome da categoria navega para `/categorias/:id`.
   - A sidebar alterna entre o modo expandido e o rail. No rail, os links viram ícones e as categorias usam um marcador colorido; o conteúdo textual só aparece com a sidebar aberta.
- **Telas de listagem** (Hoje, Todas, Categorias, Categoria, Próximas, Recorrentes): sidebar + main; o cabeçalho da tela mostra apenas o título. A criação de tarefa fica em um **FAB** fixo no canto inferior direito, presente em todas as views com tarefas; Configurações não tem FAB.
- **FAB por tela:** o `App.vue` deriva a configuração da rota atual e chama `ui.openTask(undefined, defaults)`; o `AppFAB` apenas renderiza o botão e emite o clique (ou o retry quando `tasks.hasFailed`):
   - `/hoje` → `date` = dia selecionado (por padrão, hoje);
   - `/recorrentes` → `recurrence_type = "daily"` (todo dia);
   - `/categorias/:id` → `category_id = id`;
   - `/todas`, `/categorias` e `/proximas` → sem configuração padrão, a pessoa escolhe no diálogo.
- **`/todas`**: cabeçalho "Todas"; FAB sem configuração padrão; lista plana de todas as tarefas, inclusive sem categoria; a meta mostra data/hora e a categoria (ou "Sem categoria").
- **`/categorias`**: cabeçalho "Categorias"; FAB sem configuração padrão; uma seção por categoria, apenas com tarefas que têm categoria; tarefas sem categoria não aparecem. Cada seção mostra a cor e o nome da categoria, e categorias sem tarefas exibem uma mensagem de vazio.
- **`/categorias/:id`**: cabeçalho com a cor e o nome da categoria; FAB com `category_id = id`; lista plana das tarefas da categoria. A meta mostra data/hora e a categoria não se repete no item.
- **`/proximas`**: cabeçalho "Próximas"; FAB sem configuração padrão; lista agrupada por `occurrence_date`, com o dia da ocorrência (`occurrence_date`, `DD/MM`) antes da hora na meta de cada tarefa.
- **`/recorrentes`**: cabeçalho "Recorrentes"; FAB com `recurrence_type = "daily"`; cada tarefa aparece uma vez, sem checkbox, com a data da regra (`date`, `DD/MM`) quando houver, hora, categoria e o chip de recorrência. `occurrence_date` é `null` nessa lista: são definições, não ocorrências.
- **Recorrentes:** nas três telas (`/todas`, `/categorias` e `/categorias/:id`), cada tarefa recorrente aparece uma vez, com o chip de recorrência e **sem checkbox**; a conclusão de ocorrências continua em Hoje/Próximas.
- Criar e editar tarefas e categorias não tem rota: são diálogos globais abertos pela store `ui`.

### Rotas

| Rota             | View                     | Dados                                                                                                                         |
| ---------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `/`              | redireciona para `/hoje` |                                                                                                                               |
| `/hoje`          | `TodayView`              | `tasks.storeFetch()`: ocorrências do dia                                                                                      |
| `/todas`         | `AllView`                | `tasks.storeFetchAll()`: lista plana de todas as tarefas, inclusive sem categoria                                             |
| `/categorias`    | `CategoriesView`         | `tasks.storeFetchAll()` + `categories.items`: apenas tarefas com categoria, agrupadas por categoria                           |
| `/categorias/:id`| `CategoryView`           | `tasks.storeFetchCategory(id)`: todas as tarefas da categoria, sem filtro de data                                             |
| `/proximas`      | `UpcomingView`           | `tasks.storeFetchUpcoming()` agrupado por `occurrence_date` no frontend                                                       |
| `/recorrentes`   | `RecurringView`          | `tasks.storeFetchRecurring()`, sem checkbox                                                                                   |
| `/configuracoes` | `SettingsView`           | botão de permissão de notificação                                                                                             |
| qualquer outra   | redireciona para `/hoje` |                                                                                                                               |

## 7. Componentes

| Componente           | Responsabilidade                                                                                                                                         |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `App.vue`            | Estrutura (`v-app`), carrega categorias, deriva os defaults do FAB pela rota e monta os diálogos globais, os FABs e a snackbar |
| `AppSidebar`         | Une `TaskLinks` e `CategoriesLinks`; menu de três pontos apenas nas categorias reais (editar/excluir; excluir oculto se `is_protected`) e overlay de erro com retry |
| `TaskLinks`          | Links fixos da navegação (Todas → `/todas`, Hoje, Próximas, Recorrentes, Configurações) e botão que alterna a sidebar entre expandida e rail |
| `CategoriesLinks`    | Lista de categorias da sidebar a partir de `categories.navItems`; o título "Categorias" é um rótulo (sem link), o item "Todas" navega para `/categorias` e as categorias reais para `/categorias/:id`; mantém o botão "+ Nova categoria" apenas na sidebar |
| `LinksText` / `LinksIcon` | Variantes de renderização dos links: texto na sidebar expandida e ícone no rail, incluindo `tonal`, `dimInactive`, cor da categoria e marcador quadrado no rail |
| `AppFAB`             | Botão flutuante fixo (`+`) das views com tarefas. Apenas renderiza o botão e emite o clique; a configuração padrão é derivada no `App.vue`. Em `hasFailed`, vira o botão circular de retry e chama `tasks.retry()` |
| `AllView`            | Tela `/todas`: lista plana de todas as tarefas, inclusive sem categoria; meta com data/hora e categoria ou "Sem categoria"                          |
| `CategoriesView`     | Tela `/categorias`: uma seção por categoria, apenas com tarefas que têm categoria; usa `tasks.storeFetchAll()` + `categories.items` e agrupa no frontend |
| `CategoryView`       | Tela `/categorias/:id`: todas as tarefas da categoria, sem seletor de data; categoria no cabeçalho, recorrentes uma vez e sem checkbox                |
| `TaskList`           | Recebe `tasks` e repassa `showCheckbox`, `showCategory` e `showDate` aos itens; monta os estados de lista (seção 9)                                      |
| `TaskItem`           | Checkbox condicional (`showCheckbox`), título, data/hora (`showDate`), categoria (`showCategory`), chip de recorrência, menu editar/excluir. Não altera a prop `task`: emite eventos e chama a store. Recorrentes não recebem checkbox nas três telas |
| `ConfirmDialog`      | Genérico: props de título, mensagem e textos dos botões; `v-model` de abertura; evento `confirm`. Montado uma vez por tela (ou na sidebar, para excluir categoria), não por item |
| `TaskDialog`         | Formulário de criar/editar (`TaskPayload`); usa `editingTask`, `taskDefaults` e `closeTask()` da store `ui`. Ao criar, inicializa título, data, categoria e recorrência com `taskDefaults`; ao editar, mantém os valores da tarefa; em caso de sucesso, salva pela store e chama `closeTask()` |
| `DatePickerField`    | Encapsula `v-date-picker` (só dias) e emite `YYYY-MM-DD`                                                                                                 |
| `TimePickerField`    | Encapsula o dial (`v-time-picker`) e emite `HH:mm`                                                                                                       |
| `RecurrencesSelect`  | Tipo de repetição e, se semanal, os dias da semana                                                                                                       |
| `CategoryFormDialog` | Cria e edita categoria (`CategoryPayload`: nome e cor)                                                                                                   |
| `ExperimentalNoticeDialog` | Modal persistente exibido a cada abertura do site com o aviso de aplicativo experimental, de que os dados são vinculados ao navegador/sessão e de que a lentidão é normal nos planos gratuitos; para fechar, o botão precisa ser segurado por 5 segundos (com contagem regressiva e barra de progresso) |
| `AlarmDialog`        | Abre quando `ui.alarmTask` existe; botões "Concluir" e "Adiar 10 min"                                                                                    |

Tipos do front: `Category` tem `is_protected`; `AllCategoriesItem`/`CategoryNavItem` representam o item virtual "Todas"; `CategoryPayload` e `TaskPayload` são derivados com `Omit` e não incluem campos calculados pelo back-end.

## 8. Stores e composables

| Item                    | Conteúdo                                                                                                                                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `stores/ui`             | `taskDialog`, `editingTask`, `taskDefaults { title, date, categoryId, recurrenceType }` (`defaultCategoryId` é um atalho derivado de `taskDefaults.categoryId`, sem uso atual), `categoryDialog`, `editingCategory`, `alarmTask`, `snackbar { show, text, type }`, `openTask(task?, defaults?: Partial<TaskDefaults>)`, `closeTask()`, `openCategory()`, `showAlarm()`, `notify(text, type)`, `closeSnackbar()` |
| `stores/tasks`          | `tasks`, `loading` (nasce `true`), `hasFailed` (nasce `false`), `date`, `categoryId`, `mode` (`day`/`category`/`all`/`upcoming`/`recurring`), `storeFetch()`, `storeFetchCategory(id)`, `storeFetchAll()`, `storeFetchUpcoming()`, `storeFetchRecurring()`, `refresh()`, `retry()`, `save(task, id?)`, `remove(id)`, `toggle(task)`, `isToggling(task)` |
| `stores/categories`     | `items`, `navItems`, `loading` (nasce `true`), `hasFailed` (nasce `false`), `storeFetch()`, `save()`, `remove()` |
| `composable/useAlarms`  | Polling de 30 s em `/tasks?date=hoje`; dispara `Notification` e `ui.showAlarm()` uma vez por tarefa/dia/hora                                                                                           |
| `composable/useRail`    | `rail`, `compactRail`, `toggleRail()` e `onDrawerTransitionEnd()`; controla a largura da sidebar e a troca entre conteúdo textual e ícones                                                             |

Regras das stores:

- `save(task, id?)`: com `id` faz `PUT`, sem `id` faz `POST`. Devolve `Promise<boolean>` (`true` = tarefa salva). Em caso de sucesso, mostra a snackbar de sucesso e depois `await refresh()`, que recarrega o modo atual (`day`/`category`/`all`/`upcoming`/`recurring`). Se só o `refresh` falhar, o `save` continua devolvendo `true`: a tarefa foi salva e o erro da lista aparece pelo próprio `refresh`.
- `remove(id)`: espera a API confirmar e só então tira o item da lista atual (sem recarregar tudo). Se falhar, a lista não muda.
- `ui.openTask(task?, defaults?: Partial<TaskDefaults>)`: ao criar (`task` ausente), copia `defaults` sobre os valores vazios; ao editar (`task` presente), zera os defaults e mantém os valores da tarefa. `closeTask()` fecha o diálogo, limpa `editingTask` e zera `taskDefaults`. O `App.vue` deriva os defaults da rota e passa `date` em `/hoje`, `recurrenceType` em `/recorrentes` e `categoryId` em `/categorias/:id`; as demais telas chamam `openTask()` sem defaults.
- `categories` é carregada uma vez pelo `App.vue` e alimenta a `AppSidebar`; `save` e `remove` são usados pelo `CategoryFormDialog` e pelo menu de três pontos.
- `categories.items` é o espelho fiel de `GET /api/categories` (lista leve). `navItems` é uma computed que começa com `ALL_CATEGORIES` (`id: null`, `is_all: true`) e segue com `...items`; a sidebar percorre `navItems`, mas `save`/`remove`/selects usam `items`. O item "Todas" nunca é enviado ao back-end. O type guard `isAllCategoriesItem` usa `"is_all" in item` para separar o item virtual das categorias reais. Na lista de categorias, esse item "Todas" navega para `/categorias`; o link "Todas" da navegação fixa (`TaskLinks`) é que aponta para `/todas`.
- A sidebar é dividida em `TaskLinks` (navegação fixa e botão de recolher) e `CategoriesLinks` (`navItems` e "+ Nova categoria"). `useRail` mantém o conteúdo expandido até o fim da animação e só então troca para os ícones do rail.
- Não existe lista pesada de categorias: `/categorias` usa `tasks.storeFetchAll()` e agrupa no frontend apenas as tarefas com `category_id != null`, usando `categories.items` para os cabeçalhos.
- `tasks.storeFetchCategory(id)` define `mode = "category"` e carrega `categoriesApi.tasks(id)`; `tasks.storeFetchAll()` define `mode = "all"` e carrega `tasksApi.all()`; `tasks.storeFetchUpcoming()` define `mode = "upcoming"` e carrega `tasksApi.upcoming()`; `tasks.storeFetchRecurring()` define `mode = "recurring"` e carrega `tasksApi.recurring()`; `retry()`/`refresh()` respeitam o modo atual. O FAB (em modo retry) e o overlay de erro usam `retry()`.
- `toggle(task)`: recebe a própria tarefa (o objeto da lista, nunca uma cópia). A data enviada é `task.occurrence_date`, com `date` da store como reserva. Inverte `done` na hora e desfaz se a API falhar. `isToggling` usa uma chave `id:data` para ignorar cliques repetidos enquanto a primeira requisição não termina.
- Trocar `date`, `categoryId` ou o modo de busca (`day`/`category`/`all`/`upcoming`/`recurring`) limpa a lista antes do fetch, para a tela não mostrar o resultado anterior enquanto carrega.
- `useAlarms` chama a API direto, sem passar pelas stores: seus erros são ignorados em silêncio e não afetam `hasFailed`.

## 9. Estados da tela e tratamento de erros

### Estados de uma lista de tarefas

As listas de tarefas verificam os estados nesta ordem:

| Ordem | Estado     | Condição                | Área da lista             | Ação flutuante (FAB)                                            |
| ----- | ---------- | ----------------------- | ------------------------- | --------------------------------------------------------------- |
| 1     | Carregando | `loading` e lista vazia | `v-skeleton-loader`       | "+" desabilitado                                                |
| 2     | Falha      | `hasFailed`             | vazia, sem texto próprio  | "Tentar de novo" (ícone circular, chama `retry()`)              |
| 3     | Vazio      | lista vazia, sem erro   | mensagem "nenhuma tarefa" | "+"                                                             |
| 4     | Com itens  | lista com itens         | itens                     | "+"                                                             |

Enquanto `loading` está ligado, a troca de dia/modo/categoria e as ações de escrita (checkbox e FAB) ficam desabilitadas. Com isso, duas buscas nunca se sobrepõem e uma resposta antiga não sobrescreve a nova.

Em `/todas`, `/categorias` e `/categorias/:id`, o estado de erro usa `tasks.loading`/`tasks.hasFailed` e o FAB em modo retry chama `tasks.retry()`; a sidebar continua funcional. Em `/proximas` e `/recorrentes`, a lista e o FAB seguem os mesmos estados (`tasks.loading`, `tasks.hasFailed` e `tasks.retry()`); o agrupamento por dia de `/proximas` é feito na view. O estado vazio também é específico: `/todas` mostra "Nenhuma tarefa cadastrada", `/categorias` mostra "Nenhuma tarefa nesta categoria" em cada seção sem tarefas e `/categorias/:id` mostra a mesma mensagem na área da lista.

### Categorias na sidebar

- Enquanto `categories.loading` estiver ligado, `categories.hasFailed` for `false` e a lista estiver vazia, a sidebar mostra um `v-skeleton-loader` no lugar da lista de categorias reais; o item virtual "Todas" continua visível.
- Quando `categories.hasFailed` fica `true` depois do carregamento, o skeleton é substituído por um overlay de erro restrito à área da lista de categorias (por exemplo, `v-overlay` com `contained`). O overlay tem prioridade sobre o estado de carregamento durante o retry:
   - fundo semitransparente apenas na região da lista, sem cobrir os links de navegação nem o item "Todas";
   - ícone de alerta e a mensagem "Não foi possível carregar as categorias";
   - botão "Tentar de novo" que chama `categories.storeFetch()`;
   - o overlay só some quando a busca volta com sucesso; se falhar de novo, ele permanece e a snackbar de erro é reexibida.
- Enquanto o overlay estiver visível, "Nova categoria" fica desabilitado e o menu de três pontos não é renderizado.
- Durante o retry, o overlay permanece com o botão em `loading`, para não voltar ao skeleton e evitar piscar a interface.
- Em sucesso, o overlay some, `categories.items` vem das categorias do usuário convidado (as cinco padrão são criadas no primeiro request) e nunca fica vazio; "Nova categoria" e o menu de três pontos ficam disponíveis.

### Buscas da store (`storeFetch*`)

1. `loading = true`.
2. Sucesso: preenche a lista e `hasFailed = false`.
3. Falha: lista vazia, `hasFailed = true` e snackbar de erro.
4. `finally`: `loading = false`.

Só as buscas (`storeFetch`, `storeFetchCategory`, `storeFetchAll`, `storeFetchUpcoming`, `storeFetchRecurring`) ligam e desligam `hasFailed`. Erros de `save`, `remove` e `toggle` mostram apenas a snackbar (no `toggle`, a tela volta ao estado anterior; no `save`, o `TaskDialog` ou o `CategoryFormDialog` continua aberto para a pessoa tentar de novo) e não mudam o FAB.

### FAB em modo retry

- Em todas as views com tarefas, o FAB começa com "+".
- Quando `tasks.hasFailed`, o mesmo FAB vira o botão "Tentar de novo": ícone circular de recarregar (`mdi-refresh`), `v-tooltip` e `aria-label` mudando junto com o ícone.
- Fica com animação de carregamento (`loading` do botão) enquanto `tasks.retry()` roda.
- O clique chama `tasks.retry()`, que respeita o modo atual (`day`, `category` ou `all`).
- Enquanto está em retry, não há criação: a pessoa precisa recarregar antes de criar algo; quando a busca tem sucesso, o FAB volta ao "+".
- Em `/configuracoes` não há FAB.

### Troca de tela

Navegar é uma nova tentativa. A cada troca de rota:

- `tasks.hasFailed` volta a `false` e a snackbar de erro fecha.
- A tela de destino busca as tarefas. Categorias são carregadas uma vez pelo `App.vue` e recarregadas pela sidebar quando necessário.
- A rota `/configuracoes` não busca nada.

### Snackbar

- Uma só, no `App.vue`, centralizada embaixo da tela.
- `notify(text, type)` com `type` em `success | error | warning | info`; o `type` vira a cor.
- Quem renderiza decide o tempo: `error` não fecha sozinha (`timeout` desativado); os demais fecham em 3 s.
- Ícone de fechar no canto superior direito (X). Um `notify` novo substitui o atual.
- Fecha automaticamente quando `hasFailed` volta a `false` (por um `watch`), desde que nenhum `storeFetch` esteja rodando e o tipo atual seja `error`. Esse filtro por tipo impede que o watch feche uma mensagem de sucesso recém-aberta.
- Erros de `save` aparecem na snackbar mesmo com o diálogo aberto; confirme em teste que ela fica visível acima do diálogo.

## 10. Fluxo do alarme

1. `App.vue` chama `useAlarms()` ao montar.
2. A cada 30 s, busca as tarefas de hoje e procura as não concluídas cuja hora está dentro de uma janela de 2 minutos.
3. Para cada uma ainda não disparada: cria a `Notification` (se a permissão foi concedida) e define `ui.alarmTask`.
4. `AlarmDialog` abre.
   - "Concluir": chama `toggle(task)` e depois `storeFetch()`, porque a tarefa do alarme não é o objeto da lista na tela.
   - "Adiar 10 min": fecha o diálogo e guarda em memória o horário do novo disparo. Recarregar a página perde o adiamento.

A permissão de notificação deve ser pedida por um clique do usuário (`askNotificationPermission()` na tela de configurações).

Com a aba fechada não há alarme; isso exigiria Service Worker e Web Push.

## 11. Docker

```bash
docker compose up -d      # sobe backend (8000) e frontend (5173)
docker compose logs -f    # acompanha os logs
docker compose down       # derruba tudo
```

- O PostgreSQL 17 sobe com os dados e as sessões persistidos em `./postgres_data`. O back-end roda `php artisan migrate --force --seed` ao iniciar (`backend/entrypoint.sh`), aplicando apenas migrations pendentes sem apagar dados; o `DatabaseSeeder` está vazio e as categorias padrão nascem por usuário no primeiro request.
- O back-end executa o `composer install` (se necessário), aplica as migrations pendentes, limpa os caches e sobe o servidor. O banco de testes `tasklist_test` é criado automaticamente por `docker/initdb/01-create-test-db.sql` em volumes novos; em volumes antigos, crie-o uma vez com `docker compose exec db sh -c 'createdb -U "$POSTGRES_USER" tasklist_test'`.
- O front roda `npm install` e `npm run dev` com `VITE_API_URL=http://localhost:8000`.
- Comandos pontuais: `docker compose exec backend php artisan ...` e `docker compose exec backend php artisan test` (o `phpunit.xml` força `tasklist_test`).
- O CI roda na branch `develop`: `.github/workflows/backend-tests.yml` executa a suíte Laravel em um PostgreSQL 16 efêmero e `.github/workflows/frontend-tests.yml` executa os testes Vitest e o build do front.

### Hospedagem em planos gratuitos

Em produção com Render (back-end) e Neon (PostgreSQL), o serviço do Render pode hibernar e o Neon pode ter cold start; por isso a primeira abertura e algumas ações podem demorar mais que o normal. O cookie de sessão cross-site exige HTTPS, `SESSION_SAME_SITE=none` e `SESSION_SECURE_COOKIE=true`, e o `X-Guest-Id` guardado no `localStorage` mantém a identidade estável mesmo se o cookie não for enviado. Como o Render gratuito não tem shell/CLI, a limpeza do banco pode ser feita pelo SQL Editor do Neon (`TRUNCATE ... RESTART IDENTITY CASCADE`) ou rodando `php artisan migrate:fresh --force --seed` localmente contra o Neon; os comandos estão no `README.md`.

## 12. Ordem de implementação

A ordem geral do projeto segue os milestones da seção 13.6. A entrega de `/todas` e das telas de categorias foi dividida nas issues 01–10, todas no milestone `M3.5 - General fixes` (com `M4 — Task Management UI` como milestone sugerido):

| Ordem | Issue | Entrega | Depende de |
| ----- | ----- | ------- | ---------- |
| 1 | 07 (#79) | `GET /api/tasks/all` | — |
| 2 | 01 (#73) | `GET /api/categories/{id}/tasks` | — |
| 3 | 02 (#74) | `tasksApi.all()` e `categoriesApi.tasks(id)` | 01, 07 |
| 4 | 03 (#75) | modos `day`/`category`/`all`, `refresh()` e `retry()` na store `tasks` | 02 |
| 5 | 08 (#80) | item virtual "Todas" (`ALL_CATEGORIES`) e `navItems` na store `categories` | — |
| 6 | 05 (#77) | `taskDefaults` e `closeTask()` na store `ui` | `TaskDialog` (M4) |
| 7 | 04 (#76) | `AllView` e rota `/todas` | 03, 07, `TaskList`/`TaskItem`/`TaskDialog` (M4) |
| 8 | 09 (#81) | `CategoriesView` (`/categorias`) e `CategoryView` (`/categorias/:id`) | 01, 03, 05, `TaskList`/`TaskItem` (M4) |
| 9 | 10 (#82) | navegação da sidebar para `/todas`, `/categorias` e `/categorias/:id` | 04, 08, 09 |
| 10 | 06 (#78) | revisão final de `ARCHITECTURE.md` e `README.md` | 01–05, 07–10 |

A ordem acima segue as dependências reais, não a numeração das issues. O FAB descrito na seção 6 é a única ação de criação de tarefa nas views com tarefas; além da categoria padrão da issue 05, ele define data em Hoje e recorrência em Recorrentes, defaults aplicados pelo `TaskDialog`. Fora dessa entrega, a ordem geral continua: migrations/models/seeder → `CategoryController` → `Task::occursOn()` e `GET /tasks` → CRUD e `toggle` → `TaskList`/`TaskItem`/`TaskDialog` e pickers → estados e snackbar → `UpcomingView`/`RecurringView` → `useAlarms`, `AlarmDialog` e `SettingsView`.

---

# 13. Organização do GitHub

O desenvolvimento será organizado utilizando GitHub Issues, Milestones, Branches e Pull Requests.

A branch `develop` é a branch de integração, onde as funcionalidades são integradas e testadas. A branch `main` mantém as versões estáveis.

## 13.1. Branches

Cada funcionalidade ou correção relevante deve ser desenvolvida em uma branch própria, criada a partir da `develop`.

Padrões de nomenclatura:

| Prefixo    | Utilização                 | Exemplo                      |
| ---------- | -------------------------- | ---------------------------- |
| `feature/` | Novas funcionalidades      | `feature/task-crud-api`      |
| `fix/`     | Correções                  | `fix/task-recurrence-date`   |
| `chore/`   | Configurações e manutenção | `chore/docker-configuration` |
| `docs/`    | Documentação               | `docs/update-architecture`   |
| `test/`    | Testes                     | `test/task-recurrence`       |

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

## 13.2. Labels

As labels serão utilizadas para identificar a natureza e a prioridade das issues.

| Label              | Utilização                          |
| ------------------ | ----------------------------------- |
| `backend`          | Desenvolvimento do Laravel          |
| `frontend`         | Desenvolvimento do Vue              |
| `database`         | Models, migrations e banco de dados |
| `testing`          | Testes automatizados e manuais      |
| `documentation`    | Documentação                        |
| `infrastructure`   | Docker e configurações do ambiente  |
| `enhancement`      | Novas funcionalidades               |
| `bug`              | Correções de problemas              |
| `priority: High`   | Alta prioridade                     |
| `priority: Medium` | Média prioridade                    |
| `priority: Low`    | Baixa prioridade                    |

Uma issue pode receber mais de uma label quando necessário.

## 13.3. Fluxo de desenvolvimento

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

## 13.4. Templates de Issues e Pull Requests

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

## 13.5. Issues

As funcionalidades serão divididas em issues menores, cada uma representando uma entrega identificável.

As issues devem:

- Ter títulos objetivos, preferencialmente seguindo Conventional Commits.
- Descrever o objetivo da implementação.
- Definir critérios de aceitação verificáveis.
- Receber as labels correspondentes.
- Ser associadas ao milestone adequado.
- Indicar dependências de outras issues quando existirem.

As issues 01–10 desta entrega (`/todas`, `/categorias`, `/categorias/:id` e itens da sidebar) estão detalhadas na seção 12. Todas usam o milestone `M3.5 - General fixes` e as labels `backend`, `frontend`, `documentation` e/ou `enhancement`, conforme a camada afetada.

## 13.6. Milestones

Os milestones representam as grandes etapas de desenvolvimento. Cada issue deve ser associada ao milestone correspondente.

A ordem de execução será:

| Ordem | Milestone                | Objetivo                                 |
| ----- | ------------------------ | ---------------------------------------- |
| 1     | M0 — Project Setup       | Estrutura inicial e ambiente Docker      |
| 2     | M1 — Backend Foundation  | Banco de dados, models e categorias      |
| 3     | M2 — Tasks API           | Tarefas, recorrências e conclusões       |
| 4     | M3 — Frontend Foundation | Estrutura Vue, stores e navegação        |
| 5     | M3.5 - General fixes     | Correções e ajustes pontuais entre a fundação e a interface |
| 6     | M4 — Task Management UI  | Interface de tarefas e categorias        |
| 7     | M5 — Advanced Features   | Próximas tarefas, recorrências e alarmes |

A conclusão de um milestone indica que suas issues foram implementadas e integradas à `develop`.

O desenvolvimento deve priorizar entregas funcionais e incrementais. Sempre que possível, integrar funcionalidades do backend e frontend progressivamente, evitando manter as duas camadas isoladas por longos períodos.

---

**Regra geral:** este documento é a referência central da arquitetura e organização do projeto. Alterações nas decisões técnicas ou no planejamento devem ser refletidas aqui antes de serem implementadas.
