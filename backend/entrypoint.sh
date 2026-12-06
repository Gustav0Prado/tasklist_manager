#!/bin/sh
set -e

cd /var/www/html

# Instala dependências PHP, caso necessário
if [ ! -f vendor/autoload.php ]; then
    composer install --no-interaction
fi

# Gera APP_KEY se ainda não existir
if [ -z "$APP_KEY" ]; then
    php artisan key:generate --force
fi

# Executa migrations
php artisan migrate:fresh --force --seed

# Executa o comando principal do container
exec "$@"
