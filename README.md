# Mis tableros

Aplicación web de tableros visuales, al estilo Milanote: un lienzo infinito donde colocas **notas, enlaces, imágenes, vídeos de YouTube y listas de tareas**, y los unes con **flechas**. Funciona sin servidor ni cuentas: todo se guarda en tu propio navegador (IndexedDB).

## Características

- **Varios tableros** con tarjetas de colores generados por id (16 tonos), título que se ajusta al tamaño y portada opcional.
- **Elementos**: notas, enlaces (solo `http`/`https`), imágenes, vídeos de YouTube y listas de tareas (con tachado y contador).
- **Flechas** entre cualquier punto de anclaje; también soltando sobre el cuerpo de un elemento (se conecta por el lado más cercano).
- **Imágenes**: selector, pegar desde el portapapeles o arrastrar desde el escritorio. Se reducen automáticamente (más de 2000 px o más de 1,5 MB, a WebP) para ahorrar memoria y espacio.
- **Menús de clic derecho**: sobre el fondo (añadir elementos donde haces clic) y sobre un elemento (duplicar / eliminar).
- **Ctrl+C / Ctrl+V** de elementos dentro del mismo tablero, con sus flechas e imágenes.
- **Guardado automático** incremental y a prueba de cierres bruscos, con indicador de estado.
- **Copias de seguridad en ZIP**: exportar un tablero o todos, e importar con validación completa.
- **Rendimiento con muchas imágenes**: solo se pintan los elementos visibles y, con zoom muy bajo, las imágenes se sustituyen por un rectángulo gris.
- Peso del tablero en la cabecera, tema claro/oscuro, minimapa navegable, foco visible con teclado y diseño adaptable.

## Tecnologías

| Área | Herramientas |
| --- | --- |
| Interfaz | React 19, TypeScript, CSS Modules |
| Lienzo | `@xyflow/react` (React Flow) 13 |
| Datos | Dexie 4 (IndexedDB) con patrón repositorio |
| Copias de seguridad | JSZip y Zod 4 (validación) |
| Imágenes | `browser-image-compression` |
| Herramientas | Vite 8, ESLint |

## Puesta en marcha

Requisitos: Node.js reciente y npm. Pensada para Chrome (escritorio).

```bash
npm install
npm run dev        # http://localhost:5173
```

Otros comandos:

```bash
npm run build      # comprueba tipos y genera dist/
npm run lint       # ESLint
npm run preview    # sirve dist/ para probarlo
```

## Estructura del código

```text
src/
  db/                 base de datos y repositorios (profiles, board, images, tamaño)
  features/
    profiles/         lista de tableros, tarjetas y diálogos
    board/            pantalla del tablero, barra, carga/guardado, menús, portapapeles
    nodes/            un componente por tipo de elemento
    backup/           exportar/importar ZIP (formato y esquemas Zod)
  components/         piezas genéricas (Button, Modal, ContextMenu, Toast, FitText...)
  utils/              funciones puras (imágenes, URLs, YouTube, tema, formatos)
  styles/             variables y estilos globales
```

Ideas de diseño que conviene conocer:

- Los componentes de elemento **no** hablan con la base de datos: editan el estado de React Flow y un único hook (`useBoardPersistence`) apunta *qué* ha cambiado y lo guarda con `saveBoardChanges`, en una transacción.
- Las imágenes se guardan aparte (tabla `images`); el elemento solo guarda su `imageId`.
- Importar valida todo antes de tocar la base de datos y crea siempre tableros nuevos con ids nuevos: o entra completo o no entra nada.

## Copias de seguridad

**Exportar** genera un ZIP con `manifest.json`, `board.json` (por tablero), `images/` y, si existe, `cover.<ext>`. **Importar** comprueba formato, límites (ZIP de hasta 500 MB), referencias entre datos e imágenes decodificables. Un tablero exportado se puede importar en otro navegador u otro equipo.

## Uso personal

Como los datos viven en el navegador, para uso diario es recomendable empaquetar la app como programa de escritorio con **Electron**: tiene su propia ventana y sus tableros quedan separados de los del navegador. Es lo que hago yo para uso personal. Esa parte no está en este repositorio, que contiene solo la aplicación web.

Uses el navegador o una versión de escritorio, haz copias con **Exportar** de vez en cuando: borrar los datos del navegador o de la aplicación puede eliminar los tableros.

## Límites conocidos

- Pensada para escritorio y Chrome; no está optimizada para móvil.
- Copiar y pegar elementos solo funciona dentro del mismo tablero.
- Exportar tableros muy grandes consume mucha memoria (varias veces el peso del tablero) y la importación rechaza ZIP de más de 500 MB.
- No hay deshacer/rehacer ni sincronización entre dispositivos.
