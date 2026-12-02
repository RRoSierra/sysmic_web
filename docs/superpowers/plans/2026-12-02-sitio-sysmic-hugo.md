# Sitio Sysmic Robotics en Hugo — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convertir este repo (HTML puro) en un sitio Hugo con tema propio que une presentación a auspiciadores, blog de noticias y explode 3D del robot SSL.

**Architecture:** Hugo sin tema externo: layouts propios en `layouts/`, CSS y JS planos en `static/` (sin Hugo Pipes ni SCSS), contenido editable en `content/` (Markdown) y `data/` (YAML). Los assets actuales (`assets/img`, `assets/models`, `assets/papers`) se mueven a `static/assets/` conservando sus rutas. Todo enlace pasa por `relURL` para funcionar bajo subruta de GitHub Pages.

**Tech Stack:** Hugo 0.153.1 (estándar, no extended), three.js 0.170.0 + urdf-loader 0.13.1 + anime.js 3.2.2 por CDN, KaTeX 0.16.11 por CDN, GitHub Actions → GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-02-sitio-sysmic-hugo-design.md`

## Global Constraints

- Idioma del sitio: español (`languageCode = 'es-cl'`).
- Correo de contacto en todo el sitio: `sysmic.robotics@usm.cl`. Nunca correos/teléfonos personales.
- Redes (footer de todas las páginas): Instagram `https://www.instagram.com/sysmic.robotics`, LinkedIn `https://www.linkedin.com/company/sysmic-robotics`, YouTube `https://www.youtube.com/@sysmic.robotics`, TikTok `https://www.tiktok.com/@sysmicrobotics`.
- Ninguna cifra de dinero (`$`, `CLP`, "monto") en ninguna página.
- Instituciones (Caleuche, DI, IRE, Electrónica USM, UTFSM) nunca se listan bajo un nivel de auspicio.
- Paleta: fondo `#050608`, superficie `#0e1116`, acento azul cielo `#7cc4f2` (ajustar muestreando `logo_sysmic.png`), texto `#e8eaed`, atenuado `#9aa3ad`. Se elimina `#22d3ee`.
- Tipografía: Space Grotesk (display) + Inter (texto), Google Fonts.
- Todo enlace, imagen y fetch interno pasa por `relURL`/`absURL`; ninguna ruta interna empieza con `/` en el HTML generado salvo que ya incluya el subpath.
- `prefers-reduced-motion` respetado en toda animación; foco de teclado visible; sin scroll horizontal a 375 px.
- Sin bundler, sin npm.

## Review Focus

1. **Subruta de GitHub Pages** (`/sysmic_web/`): los posts migrados usan rutas absolutas (`/post1.jpg`, `featured_image: "/robocup.jpeg"`) y el explode carga `robot.urdf` + 30 STL; todo debe resolver bajo la subruta. → Test en Task 1 (build con baseURL con subruta) y Tasks 3 y 5.
2. **Imágenes con espacios en el nombre** (`robocup image.jpg`, `sysmic logo.png`, `equipo en el centro de eventos.jpg`): deben cargar. → Task 3 las renombra a kebab-case y el check verifica que no queden espacios en `static/`.
3. **Sin WebGL / reduced-motion**: la página Robot debe seguir mostrando las 6 tarjetas legibles y una foto. → Task 5.
4. **Noticia sin `featured_image`** o con `math` ausente: la tarjeta muestra imagen por defecto y no se carga KaTeX. → Task 3.
5. **Listas vacías** (auspiciadores sin entradas en ningún nivel): la página muestra "Tu marca aquí" y no secciones vacías rotas. → Task 4.

---

## File Structure

```
hugo.toml                         config, menú, params (correo, redes)
.github/workflows/deploy.yml      build + deploy Pages (copiado del repo GitHub, sin Sass/Node)
scripts/check-site.sh             build a dir temporal con baseURL con subruta + aserciones grep
archetypes/noticias.md            plantilla de nuevo post
content/_index.md                 inicio (solo front matter)
content/noticias/_index.md        + 7 posts migrados
content/robot.md · auspicia.md · equipo.md · contacto.md
data/auspicio.yaml                logros, fechas, fases, niveles, auspiciadores, instituciones
data/robot.yaml                   pasos del explode (id, título, texto, etiqueta)
data/cifras.yaml                  cifras del inicio
layouts/_default/baseof.html      shell: head, nav, main, footer
layouts/partials/{head,nav,footer,colaboradores,tarjeta-noticia,katex}.html
layouts/_default/_markup/render-image.html   relURL para imágenes del Markdown
layouts/index.html                inicio
layouts/noticias/{list,single}.html
layouts/page/{robot,auspicia,equipo,contacto}.html   (vía `layout:` en front matter)
static/css/{base,home,robot,noticias,auspicia}.css
static/js/{nav,robot-viewer,countdown}.js
static/img/circuito.svg           ornamento de trazos de circuito
static/assets/{img,models,papers} movidos desde assets/
```

`scripts/check-site.sh` es la "suite de tests": cada task agrega sus aserciones. Interfaz:

```bash
# scripts/check-site.sh — uso: scripts/check-site.sh   (sale ≠0 si falla algo)
OUT=$(mktemp -d); hugo --gc --quiet --baseURL "https://example.org/sysmic_web/" -d "$OUT" || exit 1
expect()   { grep -q -- "$2" "$OUT/$1" || { echo "FALTA en $1: $2"; FAIL=1; }; }
reject()   { grep -q -- "$2" "$OUT/$1" && { echo "SOBRA en $1: $2"; FAIL=1; }; }
exists()   { [ -e "$OUT/$1" ] || { echo "NO EXISTE: $1"; FAIL=1; }; }
# ... aserciones por task ...
exit ${FAIL:-0}
```

---

### Task 1: Esqueleto Hugo, assets y deploy

**Files:**
- Create: `hugo.toml`, `scripts/check-site.sh`, `.github/workflows/deploy.yml`, `content/_index.md`, `layouts/index.html` (provisional: `<h1>Sysmic Robotics</h1>`)
- Move: `assets/` → `static/assets/` (`git mv`)
- Modify: `.gitignore` (`/docs/` → `/docs/*.pdf` y `/docs/AIS*`, para versionar `docs/superpowers/`; añadir `/public/`, `/resources/`, `.hugo_build.lock`)
- Delete: `.gitlab-ci.yml`

**Interfaces:**
- Produces: `site.Params.email`, `site.Params.social` (lista de `{name, url}`), `site.Menus.main` con Inicio `/`, Robot `/robot/`, Noticias `/noticias/`, Auspícianos `/auspicia/`, Equipo `/equipo/`, Contacto `/contacto/`; helpers `expect/reject/exists` en el check.

- [ ] **Step 1: Instalar Hugo 0.153.1** en `~/.local/bin` desde el release oficial `github.com/gohugoio/hugo/releases` (`hugo_0.153.1_linux-amd64.tar.gz`). Pedir permiso al usuario antes de descargar. Verificar: `hugo version` muestra `v0.153.1`.
- [ ] **Step 2: Escribir `scripts/check-site.sh`** con las aserciones: `exists index.html`, `exists assets/models/robot.urdf`, `exists assets/img/logo_sysmic.png`, `reject index.html 'href="/css'`.
- [ ] **Step 3: Correrlo → FAIL** (no hay `hugo.toml`).
- [ ] **Step 4: Crear `hugo.toml`, mover assets, layout provisional, workflow.** Workflow: copiar el de `Sysmic-Robotics/sysmic-web` quitando los pasos de Go, Node, Dart Sass y `extended: true`; conservar `--baseURL "${{ steps.pages.outputs.base_url }}/"`.
- [ ] **Step 5: Correr check → PASS.**
- [ ] **Step 6: Commit** `chore: scaffold Hugo site and move assets to static`.

### Task 2: Shell visual (layout, nav, footer, tokens)

**Files:**
- Create: `layouts/_default/baseof.html`, `layouts/partials/{head,nav,footer}.html`, `static/css/base.css` (reescrito desde `css/base.css` con la paleta nueva), `static/js/nav.js` (movido sin cambios), `static/img/circuito.svg`

**Interfaces:**
- Consumes: params y menú de Task 1.
- Produces: bloques `{{ block "main" . }}` y `{{ block "head-extra" . }}` en `baseof`; clases utilitarias `.container`, `.section`, `.btn` (esquinas biseladas con `clip-path: polygon(...)`), `.btn--primary`, `.titulo-cromo` (degradado plateado con `background-clip: text`), `.circuito-bg`; tokens CSS `--bg --surface --text --muted --accent`.

- [ ] **Step 1: Aserciones:** `expect index.html 'sysmic.robotics@usm.cl'`, `expect index.html 'instagram.com/sysmic.robotics'`, `expect index.html 'tiktok.com/@sysmicrobotics'`, `expect index.html '/sysmic_web/css/base.css'`, `expect index.html 'aria-current="page"'`, `expect css/base.css '#7cc4f2'`, `reject css/base.css '#22d3ee'`, `expect index.html 'class="skip-link"'`.
- [ ] **Step 2: Check → FAIL.**
- [ ] **Step 3: Implementar.** Nav: logo + menú desde `site.Menus.main`, `aria-current` con `$.IsMenuCurrent`. Footer: correo, redes con `rel="noopener"`, logo USM (`assets/img/usm_horizontal.png`). Conservar skip-link, foco visible y hamburguesa de `nav.js`.
- [ ] **Step 4: Check → PASS.** `hugo server` y revisar en el navegador a 375 px y 1280 px: sin scroll horizontal, menú hamburguesa operable con teclado.
- [ ] **Step 5: Commit** `feat: site shell with logo-derived palette`.

### Task 3: Noticias

**Files:**
- Create: `content/noticias/_index.md`, 7 posts en `content/noticias/`, `layouts/noticias/{list,single}.html`, `layouts/partials/{tarjeta-noticia,katex}.html`, `layouts/_default/_markup/render-image.html`, `archetypes/noticias.md`, `static/css/noticias.css`
- Copy: imágenes de `gh-sysmic-web/static/` → `static/img/noticias/` (renombradas a kebab-case, sin espacios)
- Modify: `hugo.toml` (taxonomías `categories`, `tags`; `[markup.goldmark.extensions.passthrough]` con delimitadores `$`/`$$` y `\(`/`\[`)

**Interfaces:**
- Produces: `partial "tarjeta-noticia.html" .` (recibe una página; renderiza foto, fecha `2 de enero de 2006` en español, título); front matter `title, date, description, featured_image, categories, tags, author, math`; `featured_image` es ruta relativa a `static/` sin `/` inicial (ej. `img/noticias/post1.jpg`); imagen por defecto `assets/img/robot-ssl.jpg`.

Migración de archivos (desde el clon de `Sysmic-Robotics/sysmic-web/content/post/`):
`ejemplo-post.md` → `robocup-2025-salvador-cuartos-de-final.md`; `ejemplo-anto.md` → `estudiante-uai-competencia-robots.md`; los otros 5 conservan nombre. Cada uno lleva `aliases: ["/post/<nombre-original>/"]`. Se actualizan las rutas de imagen al nuevo directorio. Se quita el comentario `# o cualquier otra imagen`.

- [ ] **Step 1: Aserciones:** `exists noticias/index.xml`, `exists noticias/robocup-2025-salvador-cuartos-de-final/index.html`, `exists post/ejemplo-post/index.html` (alias), `expect noticias/robocup-2025-salvador-cuartos-de-final/index.html '/sysmic_web/img/noticias/'`, `reject noticias/robocup-2025-salvador-cuartos-de-final/index.html 'src="/IMG'`, `reject noticias/robocup-2025-salvador-cuartos-de-final/index.html 'katex'`, `expect noticias/robocup-2025-salvador-cuartos-de-final/index.html 'auspicia/'` (CTA), y un post de prueba con `math: true` y `$$a^2+b^2=c^2$$` en `content/noticias/_prueba-math.md` con `draft: true`, construido con `--buildDrafts` en un segundo hugo dentro del check: `expect noticias/_prueba-math/index.html 'katex.min.css'`. Además: `[ -z "$(find static -name '* *')" ] || { echo 'espacios en static'; FAIL=1; }`.
- [ ] **Step 2: Check → FAIL.**
- [ ] **Step 3: Implementar.** `render-image.html`: si el destino empieza con `/` o no es URL absoluta, aplicar `relURL` (quitando el `/` inicial). Lista: destacada (más reciente) + filtros como enlaces a `/categories/<x>/` + grilla. Single: portada, meta, cuerpo en columna de `68ch`, CTA a `/auspicia/`, 3 relacionadas (`.Site.RegularPages.Related`). `katex.html`: CSS + JS + auto-render de KaTeX 0.16.11 por jsDelivr, incluido solo si `.Params.math`.
- [ ] **Step 4: Check → PASS.** Ver en navegador la lista, un post y el post de prueba con la ecuación renderizada.
- [ ] **Step 5: Commit** `feat: news section with migrated posts and KaTeX`.

### Task 4: Auspícianos + colaboradores

**Files:**
- Create: `data/auspicio.yaml`, `content/auspicia.md` (`layout: auspicia`), `layouts/page/auspicia.html`, `layouts/partials/colaboradores.html`, `static/css/auspicia.css`, `static/js/countdown.js`

**Interfaces:**
- Produces: `partial "colaboradores.html" (dict "compacto" true|false)`; esquema `data/auspicio.yaml`:

```yaml
competencia: { nombre: "RoboCup 2027", lugar: "Alemania", inicio: "2027-06-17" }
logros: [ { anio: 2023, evento: "RoboCup · Burdeos, Francia", detalle: "..." }, ... ]   # 4 entradas del kit
hitos: [ { fecha: "2027-01-26", texto: "Entrega oficial de TDP y video" }, { fecha: "2027-04-06", texto: "..." }, { fecha: "2027-06-17", texto: "Competencia RoboCup 2027 (17–20 jun)" } ]
fases: [ { nombre: "Fase 1: Construcción y hardware SSL", estado: "En curso", uso: "..." }, { nombre: "Fase 2: Despliegue a Alemania", estado: "Etapa posterior", uso: "..." } ]
niveles: [ { id: estrategico, nombre: "Aliado Estratégico", beneficios: [...] }, { id: colaborador, ... }, { id: exalumno, nombre: "Impulso Exalumno", ... } ]
auspiciadores: []            # { nombre, nivel: <id de nivel>, logo, url }
instituciones: [ { nombre: "Caleuche", logo: "assets/img/colaborador-caleuche.png" }, ... ]   # 5 entradas
respaldo: [ { texto: "Demostración en Canal 13", url: "https://youtu.be/KlXGUNyKkXU" }, ... ]   # 3 enlaces del kit
dossier: "dossier-sysmic.pdf"   # relativo a static/; si no existe, se oculta el botón
```

Textos de logros, fases y beneficios: copiar del kit (versión 1, sin montos). `countdown.js`: lee `data-fecha` de `[data-countdown]` y escribe días restantes; con JS desactivado se ve la fecha.

- [ ] **Step 1: Aserciones:** `expect auspicia/index.html 'Aliado Estratégico'`, `expect auspicia/index.html 'Impulso Exalumno'`, `expect auspicia/index.html 'Tu marca aquí'`, `expect auspicia/index.html 'Instituciones colaboradoras'`, `expect auspicia/index.html 'Ley de Donaciones'`, `expect auspicia/index.html 'mailto:sysmic.robotics@usm.cl?subject='`, `reject auspicia/index.html 'CLP'`, `reject auspicia/index.html '\$[0-9]'`, `reject auspicia/index.html 'dossier-sysmic.pdf'` (no existe aún), `expect index.html 'Instituciones colaboradoras'` (versión compacta en inicio; agregar al layout provisional).
- [ ] **Step 2: Check → FAIL.**
- [ ] **Step 3: Implementar** según el boceto de la spec §6.4. Cada nivel sin auspiciadores muestra una tarjeta "Tu marca aquí" que enlaza al mailto. Existencia del dossier: `fileExists (printf "static/%s" .dossier)`.
- [ ] **Step 4: Check → PASS.** Ver en navegador a 375 px.
- [ ] **Step 5: Commit** `feat: sponsorship page and collaborators section`.

### Task 5: Página Robot (explode)

**Files:**
- Create: `data/robot.yaml`, `content/robot.md` (`layout: robot`), `layouts/page/robot.html`, `static/css/robot.css` (desde `css/ssl.css`)
- Move/Modify: `js/ssl-explode.js` → `static/js/robot-viewer.js`

**Interfaces:**
- Consumes: `static/assets/models/robot.urdf` y STL.
- Produces: `robot-viewer.js` exporta `initRobotViewer(canvas: HTMLCanvasElement, opts: { mode: 'explode' | 'turntable' }) : Promise<void>`; lee `canvas.dataset.urdf` (URL del URDF) y `canvas.dataset.models` (URL del directorio de STL) en vez de `MODEL_PATH` y `loader.packages` fijos. Auto-inicializa `canvas[data-robot-viewer]` con `data-mode`. Esquema `data/robot.yaml`: lista de `{ id, titulo, texto, etiqueta }` con ids `chasis, ruedas, dribbler, kicker, electronica, vision`, mismos textos que `ssl.html` salvo "Cuatro ruedas mecanum" → "Cuatro ruedas omnidireccionales" (y quitar "roldanas a 45°").

- [ ] **Step 1: Aserciones:** `expect robot/index.html 'data-urdf="/sysmic_web/assets/models/robot.urdf"'`, `expect robot/index.html 'data-models="/sysmic_web/assets/models/"'`, `expect robot/index.html 'omnidireccionales'`, `reject robot/index.html 'mecanum'`, `expect robot/index.html 'robot-ssl.jpg'` (fallback), `reject js/robot-viewer.js "MODEL_PATH = 'assets"`.
- [ ] **Step 2: Check → FAIL.**
- [ ] **Step 3: Implementar.** Pasos del HTML generados desde `data/robot.yaml`. Etiquetas al pasar el cursor/tocar: `Raycaster` sobre los meshes → grupo (`meshGroupMap`) → `etiqueta` del YAML (pasada como JSON en `data-etiquetas`), mostrada en un `<div role="status">` posicionado. Pulido: barra de progreso de pasos, viñeta radial de fondo, interpolación de cámara con anime.js. Fallback: si `!WebGLRenderingContext` o falla la carga o `prefers-reduced-motion`, agregar clase `.robot--estatico` que oculta el canvas, muestra la foto y deja las tarjetas en lista.
- [ ] **Step 4: Check → PASS.** En navegador, con `hugo server --baseURL http://localhost:1313/sysmic_web/`: el robot carga (consola sin 404 de STL), se desarma con scroll, la etiqueta aparece al pasar sobre una rueda; emular reduced-motion → vista estática.
- [ ] **Step 5: Commit** `feat: robot exploded-view page with part labels`.

### Task 6: Inicio

**Files:**
- Modify: `layouts/index.html` (reemplaza el provisional)
- Create: `data/cifras.yaml`, `static/css/home.css` (desde `css/home.css`, conservando `animation-timeline: scroll()` y sus fallbacks `@supports not` / reduced-motion)

**Interfaces:**
- Consumes: `tarjeta-noticia.html`, `colaboradores.html (dict "compacto" true)`, `initRobotViewer` en modo `turntable`.
- Produces: `data/cifras.yaml`: lista `{ valor, texto }` = `+10 / años de trayectoria`, `2 / RoboCup consecutivas (2023 · 2025)`, `Cuartos / de final en RoboCup 2025`, `100.000 / espectadores en sede mundialista`.

- [ ] **Step 1: Aserciones:** `expect index.html 'Robótica autónoma desde la USM'`, `expect index.html 'data-mode="turntable"'`, `expect index.html 'Cuartos'`, conteo de tarjetas de noticias = 3 (`[ "$(grep -o 'class="tarjeta-noticia' $OUT/index.html | wc -l)" -eq 3 ]`), `expect index.html 'auspicia/'`, `expect css/home.css 'animation-timeline'`.
- [ ] **Step 2: Check → FAIL.**
- [ ] **Step 3: Implementar** según boceto spec §6.1: portada (logo + lema) que pasa a header fijo, robot girando con CTA "Explorar el robot", cifras con aparición al scroll, 3 últimas noticias, colaboradores + CTA. Fondo `.circuito-bg` en secciones alternas.
- [ ] **Step 4: Check → PASS.** Navegador a 375 y 1280 px; en Firefox el header aparece fijo sin animación.
- [ ] **Step 5: Commit** `feat: home page`.

### Task 7: Equipo y Contacto

**Files:**
- Create: `content/equipo.md`, `content/contacto.md`, `layouts/page/{equipo,contacto}.html`
- Source de textos: `quienes-somos.html`, `vsss.html`, `tdp.html`, `contacto.html` actuales + "Quiénes somos" del kit.

**Interfaces:**
- Consumes: shell de Task 2.

- [ ] **Step 1: Aserciones:** `expect equipo/index.html 'Very Small Size'`, `expect equipo/index.html 'assets/papers/2019-tdp-sysmic-robotics.pdf'` (5 PDFs), `expect equipo/index.html 'Únete'`, `expect contacto/index.html 'Av. España 1680'`, `expect contacto/index.html 'Quiero auspiciar'`, `expect contacto/index.html 'Quiero unirme'`, `reject contacto/index.html 'sysmicrobotics.com'`.
- [ ] **Step 2: Check → FAIL.**
- [ ] **Step 3: Implementar.** Equipo: historia, 4 áreas, SSL y VSSS (foto + texto de `vsss.html`), "Únete", TDP descargables. Contacto: dos tarjetas con `mailto:` y asuntos `Auspicio Sysmic Robotics` / `Quiero unirme a Sysmic Robotics`, redes, ubicación.
- [ ] **Step 4: Check → PASS.**
- [ ] **Step 5: Commit** `feat: team and contact pages`.

### Task 8: Limpieza y verificación final

**Files:**
- Delete: `index.html`, `quienes-somos.html`, `ssl.html`, `vsss.html`, `tdp.html`, `contacto.html`, `css/`, `js/`, `prompt-opencode-sysmic.md`
- Modify: `README.md` (crear): cómo correr `hugo server`, cómo publicar una noticia (`hugo new noticias/mi-noticia.md`, `math: true` para LaTeX), dónde editar `data/*.yaml`.

- [ ] **Step 1: Aserción global:** `! grep -rl --include='*.html' -E '(src|href)="/(css|js|assets|img)/' "$OUT"` (ninguna ruta interna sin subruta) y `! grep -rl --include='*.html' -E '\$[0-9]|CLP' "$OUT"`.
- [ ] **Step 2: Borrar archivos viejos; check → PASS.**
- [ ] **Step 3: Recorrido en navegador** de las 6 páginas a 375 px y 1280 px, con teclado (Tab) y sin errores en consola.
- [ ] **Step 4: Commit** `chore: remove legacy static pages, add README`.
- [ ] **Step 5: Publicar** (con confirmación del usuario): push a `RRoSierra/sysmic_web`, activar Pages con fuente "GitHub Actions" y verificar la URL publicada.
