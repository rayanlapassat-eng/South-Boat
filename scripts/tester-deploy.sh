#!/bin/bash
# Sert le dossier deploy/ avec un vrai Apache (celui du Mac) et le .htaccess de
# production, pour tester AVANT de téléverser : codes 200 / 301 / 404, pages
# pré-rendues, rendu dans le navigateur.
#
#   npm run deploy            (fabrique deploy/)
#   bash scripts/tester-deploy.sh   puis ouvrir http://127.0.0.1:8099
#
# Seule différence avec Hostinger : les redirections vers https://south-boat.com
# (HTTPS, www, .fr) sont retirées de la copie de test, sinon tout partirait vers
# le vrai site. Le reste du .htaccess est celui qui sera mis en ligne.
set -euo pipefail
RACINE="$(cd "$(dirname "$0")/.." && pwd)"
PORT="${PORT:-8099}"
TEST="${TMPDIR:-/tmp}/south-boat-test-deploy"
[ -d "$RACINE/deploy" ] || { echo "deploy/ absent : lancer d'abord npm run deploy"; exit 1; }

rm -rf "$TEST"; mkdir -p "$TEST/www" "$TEST/logs"
for f in "$RACINE"/deploy/* ; do ln -s "$f" "$TEST/www/$(basename "$f")"; done
sed -e '/^RewriteCond %{HTTPS} !=on$/{N;d;}' -e '/^RewriteCond %{HTTP_HOST}/{N;d;}' "$RACINE/deploy/.htaccess" > "$TEST/www/.htaccess"

M=/usr/libexec/apache2
cat > "$TEST/httpd.conf" <<EOF
ServerRoot "/usr"
Listen 127.0.0.1:$PORT
LoadModule mpm_prefork_module $M/mod_mpm_prefork.so
LoadModule unixd_module $M/mod_unixd.so
LoadModule authz_core_module $M/mod_authz_core.so
LoadModule mime_module $M/mod_mime.so
LoadModule dir_module $M/mod_dir.so
LoadModule rewrite_module $M/mod_rewrite.so
LoadModule headers_module $M/mod_headers.so
LoadModule expires_module $M/mod_expires.so
LoadModule log_config_module $M/mod_log_config.so
PidFile "$TEST/logs/httpd.pid"
ErrorLog "$TEST/logs/error.log"
TypesConfig /private/etc/apache2/mime.types
ServerName localhost
DocumentRoot "$TEST/www"
DirectoryIndex index.html
<Directory "$TEST/www">
  Options FollowSymLinks
  AllowOverride All
  Require all granted
</Directory>
EOF
echo "deploy/ servi sur http://127.0.0.1:$PORT (Ctrl+C pour arrêter)"
exec httpd -f "$TEST/httpd.conf" -DFOREGROUND
