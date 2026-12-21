#!/bin/sh
set -e

cd /var/www/html

# Instala dependências, caso necessário
if [ ! -f vendor/autoload.php ]; then
    composer install --no-dev --no-interaction --optimize-autoloader
fi

# Executa migrations pendentes
php artisan migrate --force --seed

# Limpa caches antigos
php artisan optimize:clear

# Inicia o servidor
exec "$@"
