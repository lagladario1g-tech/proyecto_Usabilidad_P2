# AulaFind · Buscador de aulas (ESPE)

Aplicación web estática: no necesita servidor ni instalación.

## Estructura
- `index.html` — página principal (estudiante y administrador).
- `css/styles.css` — estilos (paleta verde, modo claro/oscuro, diseño adaptable a celular, tablet y computador).
- `js/app.js` — croquis, rutas (Dijkstra), escáner QR y panel de administración.
- `data/aulafind.json` — (opcional) plano publicado que ven los estudiantes.

## Uso
- Estudiante: abre `index.html`. Administrador: `index.html#admin`.
- Cada QR enlaza a `index.html#punto-<id>` (se generan en Admin → Códigos QR).

## Administración
- **Mapas:** varios croquis (bloque + piso). Se pueden añadir, mover y redimensionar aulas, pasillos y escaleras,
  cambiar el tamaño del plano y calcar sobre una imagen de fondo. Las rutas se calculan solas sobre los pasillos dibujados.
- **Códigos QR → Imprimir:** abre una hoja A4 con el QR grande y debajo «PISO x - BLOQUE y» y el nombre del punto.

## Publicar
La cámara solo funciona con HTTPS (GitHub Pages, Netlify o Vercel). Genera los QR desde la URL publicada.

## Compartir cambios con los estudiantes
Los cambios del administrador se guardan en su navegador (localStorage). Para que todos los vean:
Admin → Mapas → **Exportar plano**, guarda el archivo como `data/aulafind.json` y vuelve a publicar la carpeta.
(Una base de datos real, IEX-002, sería la mejora siguiente.) Las librerías jsQR y qrcodejs se cargan desde cdnjs.
