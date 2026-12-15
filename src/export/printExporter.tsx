import { FileDown } from 'lucide-react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { DocumentRenderer } from '../engine/DocumentRenderer';
import { PAGE_SIZES } from '../engine/theme';
import { preloadAssets } from '../persistence/assets';
import type { DocumentExporter } from './types';

/**
 * PDF export through the browser's print dialog ("Salvar como PDF").
 *
 * The document is rendered with the same renderer used by the editor, in
 * "print" mode, inside an isolated container. Print CSS (styles/print.css)
 * hides the rest of the app, fixes each page at the exact paper size and
 * forces a page break after every page, so nothing is cut between pages.
 */
export const printExporter: DocumentExporter = {
  id: 'print',
  label: 'PDF',
  description: 'Pela janela de impressão: escolha “Salvar como PDF”. Texto selecionável.',
  icon: FileDown,
  group: 'document',
  async export(doc) {
    await preloadAssets(doc);

    const size = PAGE_SIZES[doc.page.format];
    const pageStyle = document.createElement('style');
    pageStyle.textContent = `@page { size: ${size.width}mm ${size.height}mm; margin: 0; }`;
    document.head.appendChild(pageStyle);

    const host = document.createElement('div');
    host.id = 'rb-print-root';
    document.body.appendChild(host);
    document.body.classList.add('rb-printing');

    const root = createRoot(host);
    flushSync(() => root.render(<DocumentRenderer doc={doc} mode="print" />));

    const previousTitle = document.title;
    document.title = doc.name; // used by browsers as the default PDF file name

    try {
      await waitForImages(host);
      await document.fonts?.ready;
      await nextFrame();
      await printAndWait();
    } finally {
      document.title = previousTitle;
      root.unmount();
      host.remove();
      pageStyle.remove();
      document.body.classList.remove('rb-printing');
    }
  },
};

function nextFrame() {
  return new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
}

async function waitForImages(root: HTMLElement) {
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

/**
 * Resolves when the print dialog closes. print() blocks in some browsers and
 * not in others; `afterprint` fires in both cases.
 */
function printAndWait(): Promise<void> {
  return new Promise((resolve) => {
    window.addEventListener('afterprint', () => resolve(), { once: true });
    window.print();
  });
}
