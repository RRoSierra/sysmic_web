# Sysmic Robotics — sitio web

Sitio de Sysmic Robotics (USM, RoboCup SSL División B) hecho con [Hugo](https://gohugo.io) y un tema propio. Se publica en GitHub Pages con cada push a `main` (`.github/workflows/deploy.yml`).

## Correr en local

Requiere Hugo **0.153.1** (versión estándar, no hace falta la "extended").

```bash
hugo server
```

Abre <http://localhost:1313/>. Para probar el sitio bajo una subruta, como en GitHub Pages:

```bash
hugo server --baseURL http://localhost:1313/sysmic_web/
```

Antes de hacer push, corre las comprobaciones:

```bash
scripts/check-site.sh
```

## Publicar una noticia

```bash
hugo new noticias/mi-noticia.md
```

1. Edita `content/noticias/mi-noticia.md`: título, descripción, categoría y autor.
2. Pon la foto de portada en `static/img/noticias/` (nombre sin espacios) y escribe su ruta en `featured_image`, por ejemplo `img/noticias/mi-foto.jpg`.
3. Las imágenes dentro del texto usan la misma ruta: `![descripción](img/noticias/otra-foto.jpg)`.
4. ¿Ecuaciones? Pon `math: true` y escribe LaTeX con `$...$` (en línea) o `$$...$$` (en bloque).
5. Cambia `draft: true` a `draft: false` y haz push.

## Dónde editar el contenido

| Qué | Archivo |
|---|---|
| Correo y redes | `hugo.toml` (`[params]`) |
| Página Auspícianos: logros, fechas, niveles, auspiciadores, instituciones | `data/auspicio.yaml` |
| Textos del robot 3D y nombres de las piezas | `data/robot.yaml` |
| Cifras del inicio | `data/cifras.yaml` |
| Áreas, categorías y papers | `data/equipo.yaml` |
| Dossier PDF descargable | `static/dossier-sysmic.pdf` (el botón aparece solo si el archivo existe) |

Para agregar un auspiciador, añade una entrada en `auspiciadores` de `data/auspicio.yaml` con `nombre`, `nivel` (`estrategico`, `colaborador` o `exalumno`), `logo` y `url`.

## Estructura

- `layouts/`: plantillas (`baseof`, parciales, una por página).
- `static/css/`, `static/js/`: estilos y scripts sin compilación. `robot-viewer.js` carga `static/assets/models/robot.urdf` con three.js.
- `static/assets/`: imágenes, modelo 3D (STL) y papers.
