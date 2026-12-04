import JSZip from 'jszip';
import { db, loadBoard, markProfilesExported } from '../../db';
import type { Id, Profile } from '../../types';
import { flushBoardSaves } from '../board/saveRegistry';
import { dateStamp, downloadBlob, safeFileName } from './download';
import {
  APP_ID,
  BOARD_FILE,
  COVER_BASENAME,
  FORMAT_VERSION,
  IMAGES_DIR,
  MANIFEST_FILE,
  MIME_EXTENSIONS,
} from './format';
import type { Board, Manifest } from './schemas';

export type ExportProgress = (percent: number) => void;

export type ExportSummary = {
  fileName: string;
  profiles: number;
  nodes: number;
  images: number;
};

/**
 * Escribe en `zip` (la raíz, o una carpeta de perfil) board.json e images/.
 * Solo se incluyen las imágenes que usa algún elemento.
 */
async function addProfileFiles(zip: JSZip, profile: Profile) {
  const [board, imageRecords] = await Promise.all([
    loadBoard(profile.id),
    db.images.where('profileId').equals(profile.id).toArray(),
  ]);
  const imagesById = new Map(imageRecords.map((i) => [i.id, i]));

  // Elementos de imagen cuya imagen no existe (datos dañados): se omiten, y
  // con ellos sus flechas, para que el ZIP sea siempre válido.
  const nodes = board.nodes.filter((n) => n.type !== 'image' || imagesById.has(n.data.imageId));
  const keptIds = new Set(nodes.map((n) => n.id));
  const edges = board.edges.filter((e) => keptIds.has(e.source) && keptIds.has(e.target));

  const usedImageIds = new Set(
    nodes.flatMap((n) => (n.type === 'image' ? [n.data.imageId] : [])),
  );
  const images = [...usedImageIds].map((id) => imagesById.get(id)!);

  const coverInfo = profile.cover
    ? {
        mimeType: profile.cover.type,
        file: `${COVER_BASENAME}.${MIME_EXTENSIONS[profile.cover.type] ?? 'webp'}`,
      }
    : null;

  const boardJson: Board = {
    // profileId se omite: pertenece a este perfil y al importar se genera otro.
    nodes: nodes.map((n) => ({
      id: n.id,
      type: n.type,
      position: n.position,
      size: n.size,
      data: n.data,
    })) as Board['nodes'],
    edges: edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: e.sourceHandle,
      targetHandle: e.targetHandle,
    })),
    view: board.view ? { x: board.view.x, y: board.view.y, zoom: board.view.zoom } : null,
    images: images.map((i) => ({
      id: i.id,
      mimeType: i.mimeType,
      originalWidth: i.originalWidth,
      originalHeight: i.originalHeight,
      file: `${IMAGES_DIR}${i.id}.${MIME_EXTENSIONS[i.mimeType] ?? 'png'}`,
    })),
    cover: coverInfo,
  };

  zip.file(BOARD_FILE, JSON.stringify(boardJson, null, 2));
  for (const info of boardJson.images) {
    const record = imagesById.get(info.id)!;
    // Las imágenes ya vienen comprimidas (WebP/JPG/PNG): no se recomprimen.
    zip.file(info.file, record.blob, { binary: true, compression: 'STORE' });
  }

  if (profile.cover && coverInfo) {
    zip.file(coverInfo.file, profile.cover, { binary: true, compression: 'STORE' });
  }

  return { nodes: boardJson.nodes.length, images: boardJson.images.length };
}

async function finish(
  zip: JSZip,
  fileName: string,
  profileIds: Id[],
  onProgress: ExportProgress | undefined,
) {
  const blob = await zip.generateAsync(
    { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } },
    (meta) => onProgress?.(Math.round(meta.percent)),
  );
  downloadBlob(blob, fileName);
  await markProfilesExported(profileIds);
}

/** Exporta UN perfil: manifest.json, board.json e images/ en un ZIP. */
export async function exportProfile(
  profileId: Id,
  onProgress?: ExportProgress,
): Promise<ExportSummary> {
  // Lo que se esté escribiendo en el tablero debe estar ya en la base de datos.
  await flushBoardSaves();

  const profile = await db.profiles.get(profileId);
  if (!profile) throw new Error('El tablero ya no existe.');

  const zip = new JSZip();
  const manifest: Manifest = {
    app: APP_ID,
    kind: 'profile',
    formatVersion: FORMAT_VERSION,
    exportedAt: Date.now(),
    profile: { name: profile.name },
  };
  zip.file(MANIFEST_FILE, JSON.stringify(manifest, null, 2));
  const counts = await addProfileFiles(zip, profile);

  const fileName = `tablero-${safeFileName(profile.name)}-${dateStamp()}.zip`;
  await finish(zip, fileName, [profile.id], onProgress);
  return { fileName, profiles: 1, ...counts };
}

/** Exporta TODOS los perfiles en un solo ZIP, con una carpeta por perfil. */
export async function exportAllProfiles(onProgress?: ExportProgress): Promise<ExportSummary> {
  await flushBoardSaves();

  const profiles = await db.profiles.orderBy('name').toArray();
  if (profiles.length === 0) throw new Error('No hay tableros que exportar.');

  const zip = new JSZip();
  const used = new Set<string>();
  const entries: { folder: string; name: string }[] = [];
  let nodes = 0;
  let images = 0;

  for (const profile of profiles) {
    // Carpeta única por perfil, aunque dos se llamen casi igual.
    const base = safeFileName(profile.name);
    let folder = base;
    for (let n = 2; used.has(folder.toLowerCase()); n++) folder = `${base} (${n})`;
    used.add(folder.toLowerCase());
    entries.push({ folder, name: profile.name });

    const counts = await addProfileFiles(zip.folder(folder)!, profile);
    nodes += counts.nodes;
    images += counts.images;
  }

  const manifest: Manifest = {
    app: APP_ID,
    kind: 'collection',
    formatVersion: FORMAT_VERSION,
    exportedAt: Date.now(),
    profiles: entries,
  };
  zip.file(MANIFEST_FILE, JSON.stringify(manifest, null, 2));

  const fileName = `tablero-todos-${dateStamp()}.zip`;
  await finish(zip, fileName, profiles.map((p) => p.id), onProgress);
  return { fileName, profiles: profiles.length, nodes, images };
}
