import JSZip from 'jszip';
import type { ZodType } from 'zod';
import { db } from '../../db';
import type {
  ImageRecord,
  Profile,
  StoredEdge,
  StoredNode,
  BoardView,
} from '../../types';
import { MAX_IMAGE_BYTES } from '../../utils/importImage';
import { MAX_PROFILE_NAME_LENGTH } from '../../utils/profileName';
import {
  BOARD_FILE,
  FORMAT_VERSION,
  MANIFEST_FILE,
  MAX_ZIP_BYTES,
} from './format';
import {
  BoardSchema,
  ManifestSchema,
  describeZodError,
  type Board,
} from './schemas';

/** Error con un mensaje listo para mostrar al usuario. */
export class BackupError extends Error {}

const INVALID = 'El archivo no es una copia válida';
const MAX_JSON_CHARS = 60_000_000;

export type ImportSummary = {
  profiles: { name: string; nodes: number; edges: number; images: number }[];
};

type Unit = { prefix: string; name: string };

/** Lo ya validado de un perfil, listo para guardar (todavía sin tocar la BD). */
type Prepared = {
  profile: Profile;
  nodes: StoredNode[];
  edges: StoredEdge[];
  images: ImageRecord[];
  view: BoardView | null;
};

async function readJson<T>(zip: JSZip, path: string, schema: ZodType<T>): Promise<T> {
  const entry = zip.file(path);
  if (!entry) throw new BackupError(`${INVALID}: falta ${path}.`);
  const text = await entry.async('string');
  if (text.length > MAX_JSON_CHARS) throw new BackupError(`${INVALID}: ${path} es demasiado grande.`);
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new BackupError(`${INVALID}: ${path} está dañado (no es JSON válido).`);
  }
  const result = schema.safeParse(json);
  if (!result.success) {
    throw new BackupError(`${INVALID}: ${path} no tiene el formato esperado (${describeZodError(result.error)}).`);
  }
  return result.data;
}

/** Nombre "X (importado)", sin pasarse de la longitud máxima ni repetir otro. */
function importedName(rawName: string, taken: Set<string>): string {
  // Si ya era una importación, no apilar sufijos: "X (importado 2)" -> "X".
  const base = rawName.replace(/ \(importado(?: \d+)?\)$/, '').trim() || rawName;
  const fit = (suffix: string) =>
    base.slice(0, MAX_PROFILE_NAME_LENGTH - suffix.length).trimEnd() + suffix;
  let name = fit(' (importado)');
  for (let n = 2; taken.has(name.toLocaleLowerCase('es')); n++) name = fit(` (importado ${n})`);
  taken.add(name.toLocaleLowerCase('es'));
  return name;
}

/** Comprobaciones entre datos (los tipos sueltos ya están validados por Zod). */
function checkReferences(board: Board, where: string) {
  const fail = (what: string): never => {
    throw new BackupError(`${INVALID}: ${what}${where ? ` (en «${where}»)` : ''}.`);
  };
  const nodeIds = new Set<string>();
  for (const n of board.nodes) {
    if (nodeIds.has(n.id)) fail(`el elemento «${n.id}» está repetido`);
    nodeIds.add(n.id);
  }
  const edgeIds = new Set<string>();
  for (const e of board.edges) {
    if (edgeIds.has(e.id)) fail(`la flecha «${e.id}» está repetida`);
    edgeIds.add(e.id);
    if (!nodeIds.has(e.source) || !nodeIds.has(e.target)) {
      fail(`una flecha apunta a un elemento que no existe`);
    }
  }
  const imageIds = new Set<string>();
  for (const i of board.images) {
    if (imageIds.has(i.id)) fail(`la imagen «${i.id}» está repetida`);
    imageIds.add(i.id);
  }
  for (const n of board.nodes) {
    if (n.type === 'image' && !imageIds.has(n.data.imageId)) {
      fail(`un elemento usa una imagen que no está descrita`);
    }
  }
}

/** Lee del ZIP el archivo de una imagen y comprueba que es una imagen real. */
async function readImage(zip: JSZip, path: string, mimeType: string): Promise<Blob> {
  const entry = zip.file(path);
  if (!entry) throw new BackupError(`${INVALID}: falta la imagen ${path}.`);
  const blob = new Blob([await entry.async('arraybuffer')], { type: mimeType });
  if (blob.size === 0 || blob.size > MAX_IMAGE_BYTES) {
    throw new BackupError(`${INVALID}: la imagen ${path} tiene un tamaño no válido.`);
  }
  try {
    (await createImageBitmap(blob)).close(); // ¿se puede decodificar de verdad?
  } catch {
    throw new BackupError(`${INVALID}: la imagen ${path} está dañada.`);
  }
  return blob;
}

/** Valida un perfil del ZIP y lo prepara con identificadores NUEVOS. */
async function prepareProfile(zip: JSZip, unit: Unit, name: string): Promise<Prepared> {
  const board = await readJson(zip, `${unit.prefix}${BOARD_FILE}`, BoardSchema);
  checkReferences(board, unit.prefix.replace(/\/$/, ''));

  const now = Date.now();
  const profileId = crypto.randomUUID();
  const imageInfo = new Map(board.images.map((i) => [i.id, i]));
  const nodeIds = new Map(board.nodes.map((n) => [n.id, crypto.randomUUID()]));

  const images: ImageRecord[] = [];
  const nodes: StoredNode[] = [];
  for (const n of board.nodes) {
    let data = n.data;
    if (n.type === 'image') {
      // Cada elemento recibe su PROPIA imagen (nuevo id): borrar un elemento
      // borra su imagen y nunca debe afectar a otro.
      const info = imageInfo.get(n.data.imageId)!;
      const blob = await readImage(zip, `${unit.prefix}${info.file}`, info.mimeType);
      const newImageId = crypto.randomUUID();
      images.push({
        id: newImageId,
        profileId,
        blob,
        mimeType: info.mimeType,
        originalWidth: info.originalWidth,
        originalHeight: info.originalHeight,
      });
      data = { imageId: newImageId, aspectRatio: n.data.aspectRatio };
    }
    nodes.push({
      id: nodeIds.get(n.id)!,
      profileId,
      type: n.type,
      position: n.position,
      size: n.size,
      data,
    } as StoredNode);
  }

  // Portada (opcional): se valida igual que las imágenes.
  const cover = board.cover
    ? await readImage(zip, `${unit.prefix}${board.cover.file}`, board.cover.mimeType)
    : undefined;

  const edges: StoredEdge[] = board.edges.map((e) => ({
    id: crypto.randomUUID(),
    profileId,
    source: nodeIds.get(e.source)!,
    target: nodeIds.get(e.target)!,
    sourceHandle: e.sourceHandle,
    targetHandle: e.targetHandle,
  }));

  return {
    profile: { id: profileId, name, createdAt: now, lastUsedAt: now, ...(cover && { cover }) },
    nodes,
    edges,
    images,
    view: board.view ? { profileId, ...board.view } : null,
  };
}

/**
 * Importa una copia de seguridad (ZIP de un perfil o de "Exportar todo").
 * 1. Lee y VALIDA todo (sin tocar la base de datos).
 * 2. Crea siempre perfiles NUEVOS, con identificadores nuevos.
 * 3. Lo guarda todo en una sola transacción: o entra entero o no entra nada.
 */
export async function importBackup(file: File): Promise<ImportSummary> {
  if (file.size > MAX_ZIP_BYTES) {
    throw new BackupError(
      `El archivo pesa ${Math.round(file.size / 1048576)} MB; el máximo es ${MAX_ZIP_BYTES / 1048576} MB.`,
    );
  }

  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(file);
  } catch {
    throw new BackupError(`${INVALID}: no es un archivo ZIP legible.`);
  }

  const manifest = await readJson(zip, MANIFEST_FILE, ManifestSchema);
  if (manifest.formatVersion > FORMAT_VERSION) {
    throw new BackupError(
      `Esta copia se creó con una versión más nueva de la aplicación (formato ${manifest.formatVersion}). Actualiza la aplicación para poder importarla.`,
    );
  }
  // formatVersion < FORMAT_VERSION: aquí irían las migraciones. Hoy solo existe la 1.

  const units: Unit[] =
    manifest.kind === 'profile'
      ? [{ prefix: '', name: manifest.profile.name }]
      : manifest.profiles.map((p) => ({ prefix: `${p.folder}/`, name: p.name }));

  const taken = new Set(
    (await db.profiles.toArray()).map((p) => p.name.trim().toLocaleLowerCase('es')),
  );

  // Todo se valida y se lee ANTES de abrir la transacción (las lecturas del ZIP
  // no son de Dexie y romperían la transacción).
  const prepared: Prepared[] = [];
  for (const unit of units) {
    prepared.push(await prepareProfile(zip, unit, importedName(unit.name, taken)));
  }

  try {
    await db.transaction(
      'rw',
      [db.profiles, db.nodes, db.edges, db.images, db.views],
      async () => {
        for (const p of prepared) {
          await db.profiles.add(p.profile);
          await db.nodes.bulkAdd(p.nodes);
          await db.edges.bulkAdd(p.edges);
          await db.images.bulkAdd(p.images);
          if (p.view) await db.views.add(p.view);
        }
      },
    );
  } catch (error) {
    const quota = error instanceof DOMException && error.name === 'QuotaExceededError';
    throw new BackupError(
      quota
        ? 'No hay espacio suficiente en el navegador para importar esta copia.'
        : 'No se pudo guardar la copia importada. No se ha creado ningún tablero.',
    );
  }

  return {
    profiles: prepared.map((p) => ({
      name: p.profile.name,
      nodes: p.nodes.length,
      edges: p.edges.length,
      images: p.images.length,
    })),
  };
}
