import { z } from 'zod';
import { normalizeUrl } from '../../utils/url';
import {
  APP_ID,
  MAX_EDGES,
  MAX_IMAGES,
  MAX_NODES,
  MAX_PROFILES,
  MIME_EXTENSIONS,
} from './format';

// Mensajes de error de Zod en español.
z.config(z.locales.es());

/**
 * Validación en tiempo de ejecución de lo que viene en el ZIP. Los tipos de
 * TypeScript no comprueban nada al leer un JSON: un archivo manipulado o de
 * otra versión podría traer cualquier cosa. Aquí se rechaza todo lo que no
 * tenga exactamente la forma esperada, ANTES de tocar la base de datos.
 */

const id = z.string().min(1).max(100);
const coordinate = z.number().min(-1e7).max(1e7);

/** Solo http(s): una URL "javascript:" importada se ejecutaría al hacer clic. */
const webUrl = z
  .string()
  .max(4000)
  .refine((value) => {
    const url = normalizeUrl(value);
    return url !== null && /^https?:\/\//i.test(value.trim());
  }, 'debe ser una dirección http o https');

const position = z.object({ x: coordinate, y: coordinate });
const size = z.object({
  width: z.number().min(0).max(1e5),
  height: z.number().min(0).max(1e5),
});

const node = z.discriminatedUnion('type', [
  z.object({
    id,
    type: z.literal('note'),
    position,
    size,
    data: z.object({ text: z.string().max(200_000) }),
  }),
  z.object({
    id,
    type: z.literal('link'),
    position,
    size,
    data: z.object({ url: z.union([z.literal(''), webUrl]), title: z.string().max(500).optional() }),
  }),
  z.object({
    id,
    type: z.literal('image'),
    position,
    size,
    data: z.object({ imageId: id, aspectRatio: z.number().positive().max(1000) }),
  }),
  z.object({
    id,
    type: z.literal('todo'),
    position,
    size,
    data: z.object({
      title: z.string().max(200),
      items: z
        .array(z.object({ id, text: z.string().max(500), done: z.boolean() }))
        .max(500)
        .refine((items) => new Set(items.map((i) => i.id)).size === items.length, 'hay tareas repetidas'),
    }),
  }),
  z.object({
    id,
    type: z.literal('video'),
    position,
    size,
    data: z.object({ videoId: z.string().regex(/^[A-Za-z0-9_-]{11}$/, 'debe ser un identificador de YouTube de 11 caracteres'), url: webUrl }),
  }),
]);

const edge = z.object({
  id,
  source: id,
  target: id,
  sourceHandle: z.string().max(20).nullable(),
  targetHandle: z.string().max(20).nullable(),
});

const view = z.object({
  x: z.number().min(-1e8).max(1e8),
  y: z.number().min(-1e8).max(1e8),
  zoom: z.number().positive().max(100),
});

const imageInfo = z.object({
  id,
  mimeType: z.enum(Object.keys(MIME_EXTENSIONS) as [string, ...string[]]),
  originalWidth: z.number().int().positive().max(1e6),
  originalHeight: z.number().int().positive().max(1e6),
  /** Ruta dentro de la carpeta del perfil: images/<archivo>. */
  file: z
    .string()
    .regex(/^images\/[A-Za-z0-9._-]+$/, 'ruta de imagen no válida')
    .refine((f) => !f.includes('..'), 'ruta de imagen no válida'),
});

/** Portada del perfil (opcional): archivo cover.<ext> en la carpeta del perfil. */
const coverInfo = z.object({
  mimeType: z.enum(Object.keys(MIME_EXTENSIONS) as [string, ...string[]]),
  file: z.string().regex(/^cover\.[a-z0-9]{2,5}$/, 'ruta de portada no válida'),
});

export const BoardSchema = z.object({
  nodes: z.array(node).max(MAX_NODES),
  edges: z.array(edge).max(MAX_EDGES),
  view: view.nullable(),
  images: z.array(imageInfo).max(MAX_IMAGES),
  cover: coverInfo.nullable().optional(),
});

const profileName = z.string().trim().min(1).max(200);

const manifestBase = { app: z.literal(APP_ID), formatVersion: z.number().int().positive(), exportedAt: z.number() };

export const ManifestSchema = z.discriminatedUnion('kind', [
  z.object({
    ...manifestBase,
    kind: z.literal('profile'),
    profile: z.object({ name: profileName }),
  }),
  z.object({
    ...manifestBase,
    kind: z.literal('collection'),
    profiles: z
      .array(
        z.object({
          /** Carpeta del ZIP que contiene este perfil. */
          folder: z
            .string()
            .regex(/^[^\\/:*?"<>|]+$/, 'nombre de carpeta no válido')
            .max(100)
            .refine((f) => f !== '.' && f !== '..', 'nombre de carpeta no válido'),
          name: profileName,
        }),
      )
      .min(1)
      .max(MAX_PROFILES),
  }),
]);

export type Board = z.infer<typeof BoardSchema>;
export type Manifest = z.infer<typeof ManifestSchema>;
export type ImageInfo = Board['images'][number];

/** Resume un error de Zod en una frase corta: "nodes[3].data.url: …". */
export function describeZodError(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return 'los datos no tienen el formato esperado';
  const path = issue.path.map((p) => (typeof p === 'number' ? `[${p}]` : `.${String(p)}`)).join('').replace(/^\./, '');
  return path ? `${path}: ${issue.message}` : issue.message;
}
