#!/usr/bin/env bash
set -Eeuo pipefail
cd "$(dirname "$(realpath "$0")")"
if [[ ${EUID} -ne 0 ]]; then echo 'Jalankan: sudo ./setup.sh <domain-web> [domain-email]' >&2; exit 1; fi
if [[ $# -lt 1 || $# -gt 2 ]]; then echo 'Penggunaan: sudo ./setup.sh <domain-web> [domain-email]' >&2; exit 1; fi
WEB_DOMAIN=${1,,}; EMAIL_DOMAIN=${2:-$WEB_DOMAIN}; EMAIL_DOMAIN=${EMAIL_DOMAIN,,}
for domain in "$WEB_DOMAIN" "$EMAIL_DOMAIN"; do
  [[ $domain =~ ^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$ ]] || { echo "Domain tidak valid: $domain" >&2; exit 1; }
done
command -v docker >/dev/null || { echo 'Install Docker Engine + Docker Compose plugin terlebih dahulu.' >&2; exit 1; }
docker compose version >/dev/null
if [[ -e .env ]]; then echo '.env sudah ada; tidak ditimpa. Edit nilainya lalu jalankan: docker compose up -d --build' >&2; exit 1; fi
secret() { od -An -N32 -tx1 /dev/urandom | tr -d ' \n'; }
umask 077
cat > .env <<EOF
WEB_DOMAIN=$WEB_DOMAIN
NUXT_ENV=production
EMAIL_DOMAINS=$EMAIL_DOMAIN
MYSQL_PASSWORD=$(secret)
MYSQL_ROOT_PASSWORD=$(secret)
EOF
chmod 600 .env
docker compose up -d --build
echo "T-mail berjalan. Pastikan DNS A/AAAA $WEB_DOMAIN mengarah ke IP VPS dan port 80/443 terbuka."
echo "Untuk email, arahkan MX $EMAIL_DOMAIN ke hostname VPS dan buka port 25 TCP (firewall/provider)."
