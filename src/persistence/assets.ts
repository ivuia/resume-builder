import { useEffect, useState } from 'react';
import { createId } from '../core/ids';
import { STORE_ASSETS, idbDelete, idbGet, idbGetAllKeys, idbPut } from './db';

/**
 * Binary assets (images) live in their own store and are referenced from
 * documents by id. Asset ids always start with `asset-` so references can be
 * found anywhere inside a document (see `collectAssetIds`).
 */
export interface StoredAsset {
  id: string;
  blob: Blob;
  type: string;
  createdAt: number;
}

const MAX_IMAGE_SIDE = 1200;

export async function saveImageAsset(file: Blob): Promise<string> {
  const blob = await downscaleImage(file, MAX_IMAGE_SIDE);
  const id = 'asset-' + createId();
  await idbPut<StoredAsset>(STORE_ASSETS, { id, blob, type: blob.type, createdAt: Date.now() });
  return id;
}

export async function putAsset(id: string, blob: Blob): Promise<void> {
  await idbPut<StoredAsset>(STORE_ASSETS, { id, blob, type: blob.type, createdAt: Date.now() });
}

export async function getAsset(id: string): Promise<StoredAsset | undefined> {
  return idbGet<StoredAsset>(STORE_ASSETS, id);
}

export function collectAssetIds(value: unknown): string[] {
  const json = JSON.stringify(value);
  const found = json.match(/"asset-[0-9a-zA-Z-]+"/g) ?? [];
  return [...new Set(found.map((s) => s.slice(1, -1)))];
}

/** Deletes assets that are no longer referenced by any of the given documents. */
export async function collectGarbage(allDocuments: unknown[]): Promise<void> {
  const used = new Set(allDocuments.flatMap(collectAssetIds));
  const keys = await idbGetAllKeys(STORE_ASSETS);
  await Promise.all(keys.filter((k) => !used.has(k)).map((k) => idbDelete(STORE_ASSETS, k)));
  for (const k of keys) if (!used.has(k)) revokeAssetUrl(k);
}

/* ------------------------------------------------------------------ */
/* Object URL cache                                                    */
/* ------------------------------------------------------------------ */

const urlCache = new Map<string, Promise<string | null>>();
/** Already-resolved URLs, so renders after preloading are synchronous. */
const resolvedUrls = new Map<string, string | null>();

export function loadAssetUrl(id: string): Promise<string | null> {
  let p = urlCache.get(id);
  if (!p) {
    p = getAsset(id)
      .then((a) => (a ? URL.createObjectURL(a.blob) : null))
      .catch(() => null)
      .then((url) => {
        resolvedUrls.set(id, url);
        return url;
      });
    urlCache.set(id, p);
  }
  return p;
}

/** Resolves every asset a document uses (call before printing). */
export async function preloadAssets(value: unknown): Promise<void> {
  await Promise.all(collectAssetIds(value).map(loadAssetUrl));
}

function revokeAssetUrl(id: string) {
  const p = urlCache.get(id);
  if (!p) return;
  urlCache.delete(id);
  resolvedUrls.delete(id);
  p.then((url) => url && URL.revokeObjectURL(url));
}

export function useAssetUrl(id: string | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(() => (id ? (resolvedUrls.get(id) ?? null) : null));
  useEffect(() => {
    let alive = true;
    if (!id) {
      setUrl(null);
      return;
    }
    loadAssetUrl(id).then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
  }, [id]);
  return url;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

async function downscaleImage(file: Blob, maxSide: number): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    if (scale === 1) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    return await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b ?? file), type, 0.9));
  } catch {
    return file;
  }
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}
