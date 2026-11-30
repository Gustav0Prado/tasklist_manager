# Tarefas

Aplicativo web monousuário para acompanhar tarefas em formato de checklist, com categorias, horários, alarmes e tarefas recorrentes. Projeto pessoal de portfólio, feito com Vue.js no front-end e Laravel no back-end.

## Funcionalidades

- Checklist de tarefas organizadas por categorias (Trabalho, Estudo, Lazer etc.), com possibilidade de criar novas categorias
- Data e horário opcionais em cada tarefa, escolhidos em um calendário de dias e em um dial de horário
- Notificações do navegador e popup de alarme quando chega a hora da tarefa
- Tarefas recorrentes por dia, por horário ou por ambos
- Uso individual: não há contas, login nem separação de usuários

## Tecnologias

| Camada | Tecnologias |
|---|---|
| Front-end | Vue 3, TypeScript, Vite, Vue Router, Pinia, Vuetify, Tailwind CSS, Axios, date-fns |
| Back-end | Laravel (API REST), PostgreSQL |

## Estrutura

```
tarefas-app/
├─ backend/     # API em Laravel
└─ frontend/    # Aplicação Vue
```

No back-end, as rotas ficam em `routes/api.php`, os controllers em `app/Http/Controllers/Api` e a lógica de recorrência em `app/Services`. No front-end, as telas ficam em `src/views`, os componentes em `src/components`, o estado em `src/stores` e as chamadas à API em `src/api`.

## Como rodar

Requisitos: PHP, Composer, Node.js e npm.

### Back-end

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate
php artisan serve
```

A API fica disponível em `http://localhost:8000/api`.

### Front-end

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

O arquivo `frontend/.env` define o endereço da API:

```
VITE_API_URL=http://localhost:8000/api
```

A aplicação abre em `http://localhost:5173`. O back-end precisa liberar essa origem no CORS (`config/cors.php`).

## API

| Método | Rota | Descrição |
|---|---|---|
| GET, POST | `/api/categories` | Lista e cria categorias |
| PUT, DELETE | `/api/categories/{id}` | Edita e remove uma categoria |
| GET | `/api/tasks` | Lista tarefas (filtros `date` e `category_id`) |
| GET | `/api/tasks/upcoming` | Próximas tarefas |
| GET | `/api/tasks/recurring` | Tarefas recorrentes |
| POST | `/api/tasks` | Cria uma tarefa |
| GET, PUT, DELETE | `/api/tasks/{id}` | Detalha, edita e remove uma tarefa |
| POST | `/api/tasks/{id}/toggle` | Marca ou desmarca a tarefa em uma data |

## Como funcionam as recorrências

Cada tarefa guarda a regra de repetição (nenhuma, diária, semanal ou mensal). A conclusão de uma tarefa recorrente é registrada por data em uma tabela própria, então marcar a tarefa como feita hoje não afeta os outros dias.

## Como funcionam os alarmes

Com a aba aberta, o front-end agenda os horários das tarefas do dia e, na hora marcada, dispara uma notificação do navegador e um popup de alarme. É necessário permitir as notificações quando o navegador pedir.
