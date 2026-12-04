import { db } from './database';
import type { Id, Profile } from '../types';

/** Crea un perfil nuevo y lo devuelve. */
export async function createProfile(name: string): Promise<Profile> {
  const now = Date.now();
  const profile: Profile = {
    id: crypto.randomUUID(),
    name: name.trim() || 'Sin nombre',
    createdAt: now,
    lastUsedAt: now,
  };
  await db.profiles.add(profile);
  return profile;
}

/** Lista los perfiles, el usado más recientemente primero. */
export function listProfiles(): Promise<Profile[]> {
  return db.profiles.orderBy('lastUsedAt').reverse().toArray();
}

export function getProfile(id: Id): Promise<Profile | undefined> {
  return db.profiles.get(id);
}

export async function renameProfile(id: Id, name: string): Promise<void> {
  const clean = name.trim();
  if (!clean) return;
  await db.profiles.update(id, { name: clean });
}

/** Pone (o quita, con null) la imagen de portada de un perfil. */
export async function setProfileCover(id: Id, cover: Blob | null): Promise<void> {
  // undefined hace que Dexie elimine el campo del registro.
  await db.profiles.update(id, { cover: cover ?? undefined });
}

/** Anota que se acaba de exportar una copia de seguridad de estos perfiles. */
export async function markProfilesExported(ids: Id[], at: number = Date.now()): Promise<void> {
  await db.transaction('rw', db.profiles, async () => {
    for (const id of ids) await db.profiles.update(id, { lastExportedAt: at });
  });
}

/** Marca el perfil como usado ahora (al abrirlo). */
export async function touchProfile(id: Id): Promise<void> {
  await db.profiles.update(id, { lastUsedAt: Date.now() });
}

/**
 * Borra un perfil y todo lo suyo (elementos, flechas, imágenes y vista)
 * en una única transacción: o se borra todo o no se borra nada.
 */
export async function deleteProfile(id: Id): Promise<void> {
  await db.transaction(
    'rw',
    [db.profiles, db.nodes, db.edges, db.images, db.views],
    async () => {
      await db.nodes.where('profileId').equals(id).delete();
      await db.edges.where('profileId').equals(id).delete();
      await db.images.where('profileId').equals(id).delete();
      await db.views.delete(id);
      await db.profiles.delete(id);
    },
  );
}
