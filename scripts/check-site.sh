#!/usr/bin/env bash
# Construye el sitio bajo una subruta (como GitHub Pages) y verifica el HTML generado.
# Uso: scripts/check-site.sh   (sale ≠0 si falla algo)
cd "$(dirname "$0")/.."
export PATH="$HOME/.local/bin:$PATH"
OUT=$(mktemp -d)
trap 'rm -rf "$OUT"' EXIT
hugo --gc --quiet --baseURL "https://example.org/sysmic_web/" -d "$OUT" || exit 1
FAIL=0
expect() { grep -q -- "$2" "$OUT/$1" 2>/dev/null || { echo "FALTA en $1: $2"; FAIL=1; }; }
reject() { ! grep -q -- "$2" "$OUT/$1" 2>/dev/null || { echo "SOBRA en $1: $2"; FAIL=1; }; }
exists() { [ -e "$OUT/$1" ] || { echo "NO EXISTE: $1"; FAIL=1; }; }

# Task 1: esqueleto y assets
exists index.html
exists assets/models/robot.urdf
exists assets/img/logo_sysmic.png
reject index.html 'href="/css'

# Task 2: shell visual
expect index.html 'sysmic.robotics@usm.cl'
expect index.html 'instagram.com/sysmic.robotics'
expect index.html 'tiktok.com/@sysmicrobotics'
expect index.html '/sysmic_web/css/base.css'
expect index.html 'aria-current="page"'
expect index.html 'class="skip-link"'
expect css/base.css '#86c3ef'
reject css/base.css '#22d3ee'

[ $FAIL -eq 0 ] && echo "OK: todas las comprobaciones pasan"
exit $FAIL
