# Sitio web Sysmic Robotics (Hugo) — Diseño

Fecha: 2026-12-02 · Estado: borrador para aprobación

## 1. Intención

Sysmic Robotics (iniciativa estudiantil USM, RoboCup SSL División B, también VSSS) necesita **un solo sitio** que cumpla tres propósitos:

1. **Carta de presentación para empresas y auspiciadores**, alineada al *Kit de Patrocinio RoboCup 2027* (`~/Escritorio/Kit_Patrocinio_Sysmic_Robotics_RoboCup2027_3Alternativas_v2.docx`).
2. **Blog de noticias** para que nuevos integrantes y auspiciadores sigan los avances del equipo.
3. **Explode 3D del robot SSL** estilo Apple (referencias: apple.com/cl/apple-watch-series-12, greentea-ssl.com/introduction) para entusiasmar a los nuevos y que exploren el robot.

Todas las audiencias deben encontrar el contacto en cualquier página.

Hoy existen dos intentos separados que se fusionan aquí:
- **Este repo** (`github.com/RRoSierra/sysmic_web`, con `.gitlab-ci.yml` de GitLab Pages, HTML/CSS/JS puro): diseño base y explode 3D funcional (three.js + `URDFLoader`, `assets/models/robot.urdf` + 30 STL, scroll-sync con anime.js).
- **github.com/Sysmic-Robotics/sysmic-web** (Hugo + tema Ananke, GitHub Pages): 7 posts en Markdown, redes sociales configuradas.

## 2. Metas, no-metas, anti-metas

**Metas**
- Una empresa entiende en < 1 minuto quiénes son, qué lograron y cómo contactarlos para auspiciar.
- Publicar una noticia = crear un `.md` y hacer push; nada más.
- El explode se siente fluido y "premium" en desktop y usable en móvil.
- Identidad visual coherente con el logo.

**No-metas (por ahora)**
- CMS web / panel de edición (Decap u otro). Solo publican miembros que usan Git.
- Montos de auspicio públicos (ni interruptor para mostrarlos).
- Formulario de contacto con backend; se usa `mailto:`.
- Sitio bilingüe (todo en español).
- Página de VSSS con su propio 3D.

**Anti-metas (fracaso aunque "funcione")**
- Que se vea como una plantilla genérica de blog (lo que pasa hoy con Ananke).
- Mostrar cifras de dinero en la web: el equipo quiere que el contacto sea por privado.
- Datos personales de integrantes (teléfono/correo personal) como contacto principal.
- Que el 3D bloquee la lectura: si WebGL falla o hay `prefers-reduced-motion`, la página sigue entendiéndose.

## 3. Restricciones

- **Hugo** (extended no necesario salvo que se use SCSS; preferir CSS plano). Deploy por **GitHub Actions → GitHub Pages** reutilizando el workflow de `Sysmic-Robotics/sysmic-web`. Hugo no está instalado en esta máquina: hay que instalarlo para desarrollo local.
- **Dónde vive:** se construye en este repo y se publica primero en GitHub Pages de `RRoSierra/sysmic_web`. Más adelante se muda a `Sysmic-Robotics/sysmic-web` (el repo es de otro integrante; el equipo coordina el traspaso). Sin dominio propio por ahora.
- `baseURL` lo inyecta el workflow (`--baseURL` desde `actions/configure-pages`), así el mismo código sirve en ambas subrutas (`/sysmic_web/` y `/sysmic-web/`) sin cambios: usar `relURL`/`absURL` siempre, incluso en las rutas que carga el JS del explode (URDF/STL).
- three.js por CDN con import map (como hoy, `three@0.170.0`); anime.js 3.2.2 por CDN. Sin bundler.
- Responsive mobile-first, foco de teclado visible, `prefers-reduced-motion` respetado.
- Correo oficial: `sysmic.robotics@usm.cl` (del kit). El repo de GitHub tiene `contacto@sysmicrobotics.com`, que se descarta.

## 4. Enfoques considerados

| Enfoque | Trade-off | Decisión |
|---|---|---|
| **Todo en Hugo, tema propio**; explode como una página más | Posts en Markdown, plantillas a medida para estilo Apple; requiere Hugo instalado; deploy pasa a GitHub | **Elegido por el equipo** |
| HTML puro (este repo) + posts copiados a mano | Sin build, pero cada noticia es un HTML duplicado; no escala pasado ~10 posts | Descartado |
| Hugo con tema Ananke personalizado | Menos plantillas que escribir, pero pelear con su CSS para lograr el look Apple cuesta más que plantillas propias | Descartado (mi recomendación, sin objeción) |

## 5. Identidad visual (derivada del logo)

Logo: escudo negro con borde azul cielo, letras "SYSMIC" plateadas/cromadas, trazos de circuito.

- Fondo `#050608` (casi negro), superficies `#0e1116`.
- Acento **azul cielo** (aprox. `#7cc4f2`, muestrear del PNG) — reemplaza el cian `#22d3ee` actual.
- Títulos con degradado plateado (`linear-gradient` blanco → gris) imitando el cromo del logo.
- Ornamentos: trazos de circuito finos (SVG) en fondos de sección; esquinas biseladas tipo escudo en tarjetas/botones (`clip-path`).
- Tipografía: se mantiene Space Grotesk (display) + Inter (texto).
- Ritmo Apple: secciones de pantalla completa, frases cortas y grandes, mucho aire, aparición suave al hacer scroll.

## 6. Mapa del sitio

Menú: **Inicio · Robot · Noticias · Auspícianos · Equipo · Contacto**. Footer en todas las páginas: correo, Instagram, LinkedIn, YouTube, TikTok, logo USM.

### 6.1 Inicio `/`
```
[ Portada: logo grande + "Robótica autónoma desde la USM" ]
[ Robot 3D girando lento (modelo ensamblado) → CTA "Explorar el robot" ]
[ Cifras: +10 años · RoboCup 2023 y 2025 · cuartos de final · 100.000 espectadores ]
[ Últimas noticias: 3 tarjetas ]
[ Colaboradores: logos de instituciones (y auspiciadores cuando existan) + CTA "Auspícianos" ]
```
El efecto cover→header fijo del intento actual (`animation-timeline: scroll()` + fallback) se conserva.

### 6.2 Robot `/robot/` (explode)
- Se porta `js/ssl-explode.js` y `css/ssl.css`: lienzo sticky, el robot se desarma por grupos al hacer scroll y cada paso muestra su tarjeta de texto (chasis, ruedas, dribbler, kicker, electrónica, patrón de visión).
- Nuevo (estilo Green Tea): al pasar el cursor / tocar una pieza, etiqueta con su nombre.
- Pulido Apple: fondo con viñeta y luz de estudio, transiciones de cámara suaves entre pasos, barra de progreso de pasos.
- Textos de los pasos en un archivo de datos (`data/robot.yaml`) para que el equipo los corrija sin tocar JS.
- **Contenido a revisar por el equipo:** el texto actual dice "ruedas mecanum"; los robots SSL usan ruedas omnidireccionales.
- Fallback: sin WebGL o con `prefers-reduced-motion`, se muestran las tarjetas en lista con la foto `robot-ssl.jpg`.

### 6.3 Noticias `/noticias/`
```
[ Destacada: foto grande + título + bajada ]
[ Filtros por categoría (taxonomía `categories`) ]
[ Grilla: foto · fecha · título ]
```
Noticia individual:
```
[ Portada a ancho completo ]
[ Título · fecha · autor · etiquetas ]
[ Texto en columna angosta ]
[ CTA "¿Quieres apoyar? → Auspícianos" · noticias relacionadas ]
```
- Sección de contenido `content/noticias/`. Front matter: `title, date, description, featured_image, categories, tags, author, math`.
- **Ecuaciones LaTeX:** Goldmark passthrough (`$...$`, `$$...$$`) + KaTeX cargado solo si `math: true`.
- Migración: se traen **los 7 posts** del repo GitHub con sus imágenes de `static/`, tal cual, para poblar la visualización; el equipo los corregirá o reemplazará después. Se renombran los archivos de prueba: `ejemplo-post.md` (RoboCup 2025 Salvador, cuartos de final) y `ejemplo-anto.md` (noticia UAI). URLs antiguas `/post/...` con `aliases`.
- Plantilla de nuevo post: `archetypes/noticias.md`.
- Feed RSS (Hugo lo genera solo).

### 6.4 Auspícianos `/auspicia/`
```
[ "Rumbo a RoboCup 2027 · Alemania" + cuenta regresiva al 17 jun 2027 ]
[ Logros: Burdeos 2023 · Salvador 2025 (cuartos) · LARC 2026 (3.º VSSS) · Canal 13 ]
[ Línea de tiempo: 26 ene TDP → 6 abr resultados → 17–20 jun competencia ]
[ Destino del aporte: Fase 1 hardware · Fase 2 viaje ]
[ 3 niveles SIN montos: Aliado Estratégico · Auspiciador Colaborador · Impulso Exalumno ]
[ Ley de Donaciones USM: certificado tributario ]
[ CTAs: "Descargar dossier (PDF)" · "Escríbenos" (mailto con asunto prellenado) ]
[ Auspiciadores por nivel: hoy vacíos → espacio "Tu marca aquí" que lleva a Escríbenos ]
[ Instituciones colaboradoras: Caleuche · DI · IRE · Electrónica USM · UTFSM ]
```
- Todo el contenido en `data/auspicio.yaml` (logros, fechas, fases, niveles con beneficios, auspiciadores con nivel y logo — lista vacía al inicio — e instituciones colaboradoras en lista aparte, sin nivel).
- Los logos actuales son **instituciones colaboradoras**, no auspiciadores: nunca se muestran bajo un nivel.
- Enlaces de respaldo del kit: video Canal 13, noticias USM.
- Dossier PDF: el equipo lo provee (`static/dossier-sysmic.pdf`); si no existe, el botón no se muestra.

### 6.5 Equipo `/equipo/`
Historia (+10 años), áreas (electrónica, mecánica, visión, estrategia/IA), categorías SSL y VSSS, sección "Únete" para nuevos, y Team Description Papers descargables (`assets/papers/*.pdf` del intento actual).

### 6.6 Contacto `/contacto/`
Correo, redes, ubicación (USM, Av. España 1680, Valparaíso), dos caminos: "Quiero auspiciar" y "Quiero unirme" (mailto con asunto distinto).

## 7. Lo que se descarta del intento actual
- `vsss.html` y `tdp.html` como páginas propias → se absorben en Equipo.
- `.gitlab-ci.yml` → se reemplaza por el workflow de GitHub Actions.
- `prompt-opencode-sysmic.md`, `docs/` duplicado de `assets/papers/` → no se migran.

## 8. Decidido por el equipo
- Hugo como base; deploy en GitHub Pages.
- Auspicio sin montos públicos; contacto por privado.
- Solo miembros con Git publican; sin CMS por ahora.
- Ecuaciones LaTeX en las noticias.
- Publicar primero en el GitHub personal y luego mudar a la organización.
- Migrar los 7 posts tal cual (son relleno temporal hasta tener noticias propias).
- Logos actuales = instituciones colaboradoras; niveles de auspicio con espacios vacíos.

## 9. Mis decisiones (corregibles)
- Tema propio en vez de Ananke.
- Paleta azul cielo/plateado del logo en vez del cian actual.
- Correo oficial `sysmic.robotics@usm.cl`.
- Menú y nombres de rutas (`/robot/`, `/noticias/`, `/auspicia/`, `/equipo/`).
- KaTeX en vez de MathJax (más liviano).
- Textos del explode y del auspicio en archivos de datos.

## 10. Queda a criterio del constructor
- Estructura interna de partials/layouts y nombres de clases CSS.
- Valores exactos de animación, cámara y offsets del explode.
- Optimización de imágenes (Hugo image processing) y de los STL.
