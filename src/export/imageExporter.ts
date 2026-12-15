import { FileImage } from 'lucide-react';
import { downloadBlob, safeFilename } from '../persistence/projectFile';
import { cloneWithInlineImages, collectInlineCss, renderOffscreen } from './snapshot';
import type { DocumentExporter } from './types';

/** Pixels per CSS pixel: 3 × 96 dpi ≈ 288 dpi, sharp enough for print and screens. */
const SCALE = 3;
const XHTML = 'http://www.w3.org/1999/xhtml';

/**
 * PNG export, one image per page. Each page is serialized into an SVG
 * <foreignObject> with every style, font and image inlined, then drawn onto a
 * canvas. The browser's own layout engine does the rendering, so the image
 * matches the preview.
 */
export const pngExporter: DocumentExporter = {
  id: 'png',
  label: 'Imagem PNG',
  description: 'Uma imagem por página, em alta resolução.',
  icon: FileImage,
  group: 'document',
  async export(doc) {
    const rendered = await renderOffscreen(doc);
    try {
      const css = await collectInlineCss();
      const base = safeFilename(doc.name);
      for (let i = 0; i < rendered.pages.length; i++) {
        const blob = await rasterizePage(rendered.pages[i]!, css);
        const suffix = rendered.pages.length > 1 ? `-pagina-${i + 1}` : '';
        downloadBlob(blob, `${base}${suffix}.png`);
      }
    } finally {
      rendered.dispose();
    }
  },
};

export async function rasterizePage(page: HTMLElement, css: string, scale = SCALE): Promise<Blob> {
  const rect = page.getBoundingClientRect();
  const width = Math.ceil(rect.width);
  const height = Math.ceil(rect.height);

  const wrapper = document.createElementNS(XHTML, 'div') as HTMLElement;
  wrapper.setAttribute('class', 'rb-document rb-mode-print');
  wrapper.setAttribute('style', `width:${width}px;height:${height}px;display:block;margin:0;`);
  const style = document.createElementNS(XHTML, 'style');
  style.textContent = css;
  wrapper.appendChild(style);
  wrapper.appendChild(await cloneWithInlineImages(page));
  const xhtml = new XMLSerializer().serializeToString(wrapper);

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<foreignObject x="0" y="0" width="100%" height="100%">${xhtml}</foreignObject></svg>`;

  const img = new Image();
  img.decoding = 'sync';
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  // Fonts embedded in an SVG image can finish loading a moment after decode.
  await new Promise((r) => setTimeout(r, 120));

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.scale(scale, scale);
  ctx.drawImage(img, 0, 0, width, height);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Não foi possível gerar a imagem.'))), 'image/png'),
  );
}
