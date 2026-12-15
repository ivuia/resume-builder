import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import type { ResumeDocument } from '../core/schema';
import { DocumentRenderer } from '../engine/DocumentRenderer';
import { blobToDataUrl, preloadAssets } from '../persistence/assets';

/**
 * Helpers shared by exporters that need a self-contained copy of the rendered
 * document (PNG images, standalone HTML): the same renderer used everywhere
 * else, plus every stylesheet, font and image inlined as data URLs.
 */

export interface RenderedDocument {
  host: HTMLElement;
  pages: HTMLElement[];
  dispose: () => void;
}

/** Renders the document offscreen in print mode and waits for images and fonts. */
export async function renderOffscreen(doc: ResumeDocument): Promise<RenderedDocument> {
  await preloadAssets(doc);
  const host = document.createElement('div');
  host.className = 'rb-export-root';
  document.body.appendChild(host);
  const root = createRoot(host);
  flushSync(() => root.render(<DocumentRenderer doc={doc} mode="print" />));
  await waitForImages(host);
  await document.fonts?.ready;
  await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
  return {
    host,
    pages: Array.from(host.querySelectorAll<HTMLElement>('.rb-page')),
    dispose: () => {
      root.unmount();
      host.remove();
    },
  };
}

export async function waitForImages(root: HTMLElement) {
  const images = Array.from(root.querySelectorAll('img'));
  await Promise.all(
    images.map((img) =>
      img.complete
        ? img.decode().catch(() => undefined)
        : new Promise((r) => {
            img.addEventListener('load', r, { once: true });
            img.addEventListener('error', r, { once: true });
          }),
    ),
  );
}

const dataUrlCache = new Map<string, Promise<string>>();

async function toDataUrl(url: string): Promise<string> {
  if (url.startsWith('data:')) return url;
  let p = dataUrlCache.get(url);
  if (!p) {
    // Only same-origin files (bundled fonts) and blob: URLs (local photos) are read.
    p = fetch(url)
      .then((r) => r.blob())
      .then(blobToDataUrl);
    dataUrlCache.set(url, p);
  }
  return p;
}

/**
 * All CSS the page uses, with url() references (fonts) inlined. Editor-only
 * rules are harmless: the exported markup only uses document classes.
 */
export async function collectInlineCss(): Promise<string> {
  const chunks: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue; // cross-origin sheet (none in this app)
    }
    for (const rule of Array.from(rules)) chunks.push(rule.cssText);
  }
  let css = chunks.join('\n');
  const urls = new Set<string>();
  for (const m of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
    const u = m[1]!;
    if (!u.startsWith('data:') && !u.startsWith('#')) urls.add(u);
  }
  for (const u of urls) {
    try {
      const abs = new URL(u, document.baseURI).href;
      const data = await toDataUrl(abs);
      css = css.split(u).join(data);
    } catch {
      /* leave the reference as is */
    }
  }
  return css;
}

/** Deep-clones an element and replaces image sources with data URLs. */
export async function cloneWithInlineImages(el: HTMLElement): Promise<HTMLElement> {
  const clone = el.cloneNode(true) as HTMLElement;
  const images = Array.from(clone.querySelectorAll('img'));
  await Promise.all(
    images.map(async (img) => {
      const src = img.getAttribute('src');
      if (!src) return;
      try {
        img.setAttribute('src', await toDataUrl(new URL(src, document.baseURI).href));
      } catch {
        img.removeAttribute('src');
      }
      img.removeAttribute('srcset');
      img.removeAttribute('loading');
    }),
  );
  return clone;
}
