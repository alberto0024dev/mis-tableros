# Mis tableros

Aplicación web de tableros visuales, al estilo Milanote: un lienzo infinito donde colocas **notas, enlaces, imágenes, vídeos de YouTube y listas de tareas**, y los unes con **flechas**. Funciona sin servidor ni cuentas: todo se guarda en tu propio navegador (IndexedDB) y también existe como programa de escritorio para Windows (Electron).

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
| Escritorio | Electron y electron-builder |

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
electron/             ventana de escritorio (main.cjs)
```

Ideas de diseño que conviene conocer:

- Los componentes de elemento **no** hablan con la base de datos: editan el estado de React Flow y un único hook (`useBoardPersistence`) apunta *qué* ha cambiado y lo guarda con `saveBoardChanges`, en una transacción.
- Las imágenes se guardan aparte (tabla `images`); el elemento solo guarda su `imageId`.
- Importar valida todo antes de tocar la base de datos y crea siempre tableros nuevos con ids nuevos: o entra completo o no entra nada.

## Copias de seguridad

**Exportar** genera un ZIP con `manifest.json`, `board.json` (por tablero), `images/` y, si existe, `cover.<ext>`. **Importar** comprueba formato, límites (ZIP de hasta 500 MB), referencias entre datos e imágenes decodificables. Un tablero exportado se puede importar en otro navegador o en la versión de escritorio.

## Versión de escritorio (Electron)

La misma app en una ventana propia, sin servidor.

```bash
npm run electron        # compila y abre la app en una ventana (para probar)
npm run electron:pack   # genera los instaladores en release/
npm run electron:dir    # solo la carpeta sin instalar (release/win-unpacked)
npm run icon            # regenera build/icon.png a partir de build/icon.svg
```

`electron:pack` crea en `release/`:

- `Mis-tableros-instalador-<versión>.exe`: instalador de Windows (elige carpeta, acceso directo).
- `Mis-tableros-portable-<versión>.exe`: un solo archivo, sin instalar.

A tener en cuenta:

- **Los datos no viajan con el programa.** Cada instalación guarda sus tableros en `%APPDATA%\Mis tableros`, separado de Chrome. Para pasar tableros, usa Exportar e Importar.
- **Desinstalar no borra los tableros**; borra esa carpeta si lo quieres.
- **Windows puede avisar (SmartScreen)** porque los ejecutables no están firmados: *Más información > Ejecutar de todas formas*.
- La app se sirve con el protocolo `app://tablero/`; no lo cambies (ver `electron/main.cjs`), porque los datos quedan ligados a ese origen.
- Si `npm install` no descarga el binario de Electron (`node_modules/electron/dist` vacío), ejecuta `node node_modules/electron/install.js`.
- Para pruebas: `TABLERO_USER_DATA=<carpeta>` usa otra carpeta de datos y `TABLERO_DOWNLOAD_DIR=<carpeta>` guarda las descargas sin diálogo.

## Límites conocidos

- Pensada para escritorio y Chrome; no está optimizada para móvil.
- Copiar y pegar elementos solo funciona dentro del mismo tablero.
- Exportar tableros muy grandes consume mucha memoria (varias veces el peso del tablero) y la importación rechaza ZIP de más de 500 MB.
- No hay deshacer/rehacer ni sincronización entre dispositivos.
