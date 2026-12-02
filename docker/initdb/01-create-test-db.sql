-- Executado pelo Postgres apenas quando o volume de dados está vazio.
-- Cria o banco usado por `php artisan test`.
SELECT 'CREATE DATABASE tasklist_test'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'tasklist_test')\gexec
