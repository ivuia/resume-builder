import { FileCode2 } from 'lucide-react';
import { PAGE_SIZES } from '../engine/theme';
import { downloadBlob, safeFilename } from '../persistence/projectFile';
import { cloneWithInlineImages, collectInlineCss, renderOffscreen } from './snapshot';
import type { DocumentExporter } from './types';

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/**
 * A single self-contained .html file: open it in any browser, publish it as a
 * web page or print it to PDF. Fonts and photos are embedded.
 */
export const htmlExporter: DocumentExporter = {
  id: 'html',
  label: 'Página HTML',
  description: 'Arquivo único para abrir no navegador ou publicar como site.',
  icon: FileCode2,
  group: 'document',
  async export(doc) {
    const rendered = await renderOffscreen(doc);
    try {
      const css = await collectInlineCss();
      const documentEl = rendered.host.querySelector<HTMLElement>('.rb-document')!;
      const clone = await cloneWithInlineImages(documentEl);
      const size = PAGE_SIZES[doc.page.format];
      const html = `<!DOCTYPE html>
<html lang="${escapeHtml(doc.locale)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="Resume Builder">
<title>${escapeHtml(doc.name)}</title>
<style>
${css}
@page { size: ${size.width}mm ${size.height}mm; margin: 0; }
html, body { margin: 0; }
@media screen {
  body { background: #e8e8e4; padding: 32px 12px; }
  .rb-mode-print .rb-document, .rb-document.rb-mode-print { gap: 32px; }
  .rb-mode-print .rb-page { box-shadow: 0 10px 36px rgb(0 0 0 / 0.12); }
}
</style>
</head>
<body>
${clone.outerHTML}
</body>
</html>
`;
      downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), `${safeFilename(doc.name)}.html`);
    } finally {
      rendered.dispose();
    }
  },
};
