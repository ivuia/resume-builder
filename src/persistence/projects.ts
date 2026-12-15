import { createId } from '../core/ids';
import { migrateDocument } from '../core/migrations';
import type { ResumeDocument } from '../core/schema';
import { collectGarbage } from './assets';
import { STORE_PROJECTS, idbDelete, idbGet, idbGetAll, idbPut } from './db';

/** All projects, most recently edited first. Unreadable entries are skipped. */
export async function loadAllProjects(): Promise<ResumeDocument[]> {
  const all = await idbGetAll<unknown>(STORE_PROJECTS);
  const docs: ResumeDocument[] = [];
  for (const raw of all) {
    try {
      docs.push(migrateDocument(raw));
    } catch (err) {
      console.warn('Projeto ignorado:', err);
    }
  }
  return docs.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function loadProject(id: string): Promise<ResumeDocument | null> {
  const raw = await idbGet<unknown>(STORE_PROJECTS, id);
  return raw ? migrateDocument(raw) : null;
}

export async function saveProject(doc: ResumeDocument): Promise<void> {
  await idbPut(STORE_PROJECTS, doc);
}

export async function duplicateProject(id: string): Promise<ResumeDocument | null> {
  const doc = await loadProject(id);
  if (!doc) return null;
  const now = Date.now();
  // Assets are shared by reference; garbage collection keeps them while used.
  const copy: ResumeDocument = { ...structuredClone(doc), id: createId(), name: `${doc.name} (cópia)`, createdAt: now, updatedAt: now };
  await saveProject(copy);
  return copy;
}

export async function renameProject(id: string, name: string): Promise<void> {
  const doc = await loadProject(id);
  if (!doc) return;
  await saveProject({ ...doc, name, updatedAt: Date.now() });
}

export async function deleteProject(id: string): Promise<void> {
  await idbDelete(STORE_PROJECTS, id);
  const remaining = await idbGetAll<ResumeDocument>(STORE_PROJECTS);
  await collectGarbage(remaining);
}
