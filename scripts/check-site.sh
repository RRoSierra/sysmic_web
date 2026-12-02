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

# Task 3: noticias
N=noticias/robocup-2025-salvador-cuartos-de-final/index.html
exists noticias/index.xml
exists "$N"
exists post/ejemplo-post/index.html
expect "$N" '/sysmic_web/img/noticias/'
reject "$N" 'src="/IMG'
reject "$N" 'katex'
expect "$N" 'auspicia/'
expect noticias/index.html 'class="tarjeta-noticia'
[ -z "$(find static -name '* *')" ] || { echo "Archivos con espacios en static/"; FAIL=1; }
# Post con ecuaciones (borrador de prueba): KaTeX solo donde math: true
OUT2=$(mktemp -d)
hugo --quiet --buildDrafts --baseURL "https://example.org/sysmic_web/" -d "$OUT2" || FAIL=1
grep -q 'katex.min.css' "$OUT2/noticias/prueba-math/index.html" 2>/dev/null || { echo "FALTA KaTeX en post con math: true"; FAIL=1; }
# featured_image con "/" inicial también debe respetar la subruta
grep -q 'src="/sysmic_web/img/noticias/vssl.jpg"' "$OUT2/noticias/prueba-math/index.html" 2>/dev/null || { echo "featured_image con / inicial rompe la subruta"; FAIL=1; }
rm -rf "$OUT2"

# Task 4: auspicio
A=auspicia/index.html
expect $A 'Aliado Estratégico'
expect $A 'Impulso Exalumno'
expect $A 'Tu marca aquí'
expect $A 'Instituciones colaboradoras'
expect $A 'Ley de Donaciones'
expect $A 'mailto:sysmic.robotics@usm.cl?subject='
expect $A 'data-countdown'
reject $A 'CLP'
reject $A '\$[0-9]'
reject $A 'dossier-sysmic.pdf'
expect index.html 'Instituciones colaboradoras'

# Task 5: robot
R=robot/index.html
expect $R 'data-urdf="/sysmic_web/assets/models/robot.urdf"'
expect $R 'data-models="/sysmic_web/assets/models/"'
expect $R 'omnidireccionales'
reject $R 'mecanum'
expect $R 'robot-ssl.jpg'
expect $R 'data-etiquetas='
exists js/robot-viewer.js
reject js/robot-viewer.js "MODEL_PATH = 'assets"
expect $R 'class="robot-traza"'
expect $R 'data-grupo="ruedas"'
expect $R '360°'
expect $R '02 / 06'

# Task 6: inicio
expect index.html 'Robótica autónoma desde la USM'
expect index.html 'data-mode="turntable"'
expect index.html 'Cuartos'
[ "$(grep -o 'class="tarjeta-noticia tarjeta"' "$OUT/index.html" | wc -l)" -eq 3 ] || { echo "Inicio no muestra 3 noticias"; FAIL=1; }
expect index.html 'auspicia/'
expect css/home.css 'animation-timeline'
expect css/home.css 'prefers-reduced-motion'

# Task 7: equipo y contacto
expect equipo/index.html 'Very Small Size'
for pdf in 2014-tdp-irss-deluxe 2018-tdp-ais 2019-tdp-sysmic-robotics ais-artificial-intelligent-soccer batch-reinforcement-learning-keepaway-2018; do
  expect equipo/index.html "/sysmic_web/assets/papers/$pdf.pdf"
done
expect equipo/index.html 'id="unete"'
expect contacto/index.html 'Av. España 1680'
expect contacto/index.html 'Quiero auspiciar'
expect contacto/index.html 'Quiero unirme'
reject contacto/index.html 'sysmicrobotics.com'

# Task 8: globales — ninguna ruta interna sin subruta, ningún monto
if grep -rlE --include='*.html' '(src|href)="/(css|js|assets|img)/' "$OUT" >/dev/null; then echo "Rutas internas sin subruta"; FAIL=1; fi
if grep -rlE --include='*.html' '\$[0-9]|CLP' "$OUT" >/dev/null; then echo "Montos en el sitio"; FAIL=1; fi
[ ! -e index.html ] || { echo "Quedan páginas HTML antiguas en la raíz"; FAIL=1; }

# Revisión final
if grep -rl --include='*.html' 'href="/"' "$OUT" >/dev/null; then echo "Enlace al inicio sin subruta (href=\"/\")"; FAIL=1; fi
expect css/robot.css 'html:not(.js)'
expect robot/index.html '__robotViewer'

[ $FAIL -eq 0 ] && echo "OK: todas las comprobaciones pasan"
exit $FAIL
