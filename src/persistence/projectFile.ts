import { createId } from '../core/ids';
import { migrateDocument } from '../core/migrations';
import type { ResumeDocument } from '../core/schema';
import { blobToDataUrl, collectAssetIds, dataUrlToBlob, getAsset, putAsset } from './assets';
import { loadProject, saveProject } from './projects';

/**
 * Portable project file (.json). Images are embedded as data URLs so a single
 * file fully restores a project on another machine.
 */
export const PROJECT_FILE_FORMAT = 'resume-builder-project';
export const PROJECT_FILE_VERSION = 1;

export interface ProjectFile {
  format: typeof PROJECT_FILE_FORMAT;
  version: number;
  exportedAt: string;
  document: ResumeDocument;
  assets: Record<string, string>;
}

export async function exportProjectFile(doc: ResumeDocument): Promise<Blob> {
  const assets: Record<string, string> = {};
  for (const id of collectAssetIds(doc)) {
    const asset = await getAsset(id);
    if (asset) assets[id] = await blobToDataUrl(asset.blob);
  }
  const file: ProjectFile = {
    format: PROJECT_FILE_FORMAT,
    version: PROJECT_FILE_VERSION,
    exportedAt: new Date().toISOString(),
    document: doc,
    assets,
  };
  return new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
}

export async function importProjectFile(file: File): Promise<ResumeDocument> {
  let parsed: Partial<ProjectFile>;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    throw new Error('O arquivo não é um JSON válido.');
  }
  if (parsed.format !== PROJECT_FILE_FORMAT || !parsed.document) {
    throw new Error('Este arquivo não é um projeto do Resume Builder.');
  }
  const doc = migrateDocument(parsed.document);

  for (const [id, dataUrl] of Object.entries(parsed.assets ?? {})) {
    if (!id.startsWith('asset-') || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) continue;
    if (!(await getAsset(id))) await putAsset(id, await dataUrlToBlob(dataUrl));
  }

  // Never overwrite an existing local project on import.
  if (await loadProject(doc.id)) {
    doc.id = createId();
    doc.name = `${doc.name} (importado)`;
  }
  doc.updatedAt = Date.now();
  await saveProject(doc);
  return doc;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function safeFilename(name: string): string {
  return (
    name
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-zA-Z0-9-_ ]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .toLowerCase() || 'curriculo'
  );
}
