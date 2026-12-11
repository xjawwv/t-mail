#!/usr/bin/env bash
set -Eeuo pipefail
cd "$(dirname "$(realpath "$0")")"
if [[ ${EUID} -ne 0 ]]; then echo 'Jalankan: sudo ./add-domain.sh <domain-email>' >&2; exit 1; fi
[[ $# -eq 1 ]] || { echo 'Penggunaan: sudo ./add-domain.sh <domain-email>' >&2; exit 1; }
domain=${1,,}
[[ $domain =~ ^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$ ]] || { echo "Domain tidak valid: $domain" >&2; exit 1; }
[[ -f .env ]] || { echo 'Jalankan setup.sh terlebih dahulu.' >&2; exit 1; }
if ! grep -q '^EMAIL_DOMAINS=' .env; then echo 'EMAIL_DOMAINS belum ada di .env.' >&2; exit 1; fi
current=$(sed -n 's/^EMAIL_DOMAINS=//p' .env | tail -n 1)
case ",${current,,}," in *,"$domain",*) echo "$domain sudah terdaftar."; exit 0;; esac
tmp=$(mktemp .env.XXXXXX); trap 'rm -f "$tmp"' EXIT
awk -v add="$domain" '/^EMAIL_DOMAINS=/ { print $0 "," add; next } { print }' .env > "$tmp"
chmod 600 "$tmp"; mv "$tmp" .env; trap - EXIT
docker compose up -d --build app
echo "Domain $domain ditambahkan ke pilihan alamat email."
echo 'Arahkan record MX domain ke mail server SMTP; script ini tidak memasang layanan SMTP.'
