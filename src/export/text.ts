import { FileText, FileType } from 'lucide-react';
import { blockRole, getBlockDefinition, withDefaults } from '../blocks/registry';
import type { BlockRole } from '../blocks/types';
import type { Block, ResumeDocument } from '../core/schema';
import { docStrings } from '../i18n/document';
import { downloadBlob, safeFilename } from '../persistence/projectFile';
import { getTemplate } from '../templates/registry';
import type { DocumentExporter } from './types';

const ROLE_ORDER: Record<BlockRole, number> = {
  identity: 0,
  photo: 1,
  contact: 2,
  summary: 3,
  primary: 4,
  secondary: 5,
  decor: 6,
};

/**
 * Visible blocks in reading order: page by page, then by role (name, contact,
 * summary, main sections, side sections), keeping the order chosen by the user
 * inside each group. This is the order recruiters and ATS parsers expect,
 * independent of the visual layout (sidebar, columns).
 */
export function blocksInReadingOrder(doc: ResumeDocument): Block[] {
  const template = getTemplate(doc.templateId);
  const out: Block[] = [];
  for (const page of doc.pages) {
    const pageBlocks: Block[] = [];
    for (const region of template.regions) {
      for (const id of page.regions[region.id] ?? []) {
        const b = doc.blocks[id];
        if (b && !b.layout?.hidden) pageBlocks.push(b);
      }
    }
    pageBlocks.sort((a, b) => ROLE_ORDER[blockRole(a)] - ROLE_ORDER[blockRole(b)]);
    out.push(...pageBlocks);
  }
  return out;
}

export function documentToMarkdown(doc: ResumeDocument): string {
  const strings = docStrings(doc.locale);
  const parts: string[] = [];
  for (const block of blocksInReadingOrder(doc)) {
    const def = getBlockDefinition(block.type);
    const md = def?.toMarkdown?.(withDefaults(block) as never, doc, strings)?.trim();
    if (md) parts.push(md);
  }
  return parts.join('\n\n') + '\n';
}

/** Plain text for ATS forms and e-mails: no markup, uppercase section names. */
export function markdownToPlainText(md: string): string {
  return md
    .split('\n')
    .map((line) => {
      let l = line
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, text: string, url: string) => (text === url ? url : `${text} (${url})`))
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/(^|\s)_([^_]+)_/g, '$1$2')
        .replace(/(^|\s)\*([^*\s][^*]*)\*/g, '$1$2');
      if (/^# /.test(l)) l = l.slice(2).toUpperCase();
      else if (/^## /.test(l)) l = `\n${l.slice(3).toUpperCase()}\n${'-'.repeat(Math.min(40, l.length - 3))}`;
      else if (/^### /.test(l)) l = l.slice(4);
      else if (/^\s*[-*] /.test(l)) l = l.replace(/^(\s*)[-*] /, '$1• ');
      return l;
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim() + '\n';
}

export const markdownExporter: DocumentExporter = {
  id: 'markdown',
  label: 'Markdown',
  description: 'Texto formatado (.md) para GitHub, Notion e afins.',
  icon: FileType,
  group: 'text',
  async export(doc) {
    const md = documentToMarkdown(doc);
    downloadBlob(new Blob([md], { type: 'text/markdown;charset=utf-8' }), `${safeFilename(doc.name)}.md`);
  },
};

export const plainTextExporter: DocumentExporter = {
  id: 'text',
  label: 'Texto simples (ATS)',
  description: 'Somente texto, na ordem de leitura. Ideal para formulários e sistemas de triagem.',
  icon: FileText,
  group: 'text',
  async export(doc) {
    const txt = markdownToPlainText(documentToMarkdown(doc));
    downloadBlob(new Blob([txt], { type: 'text/plain;charset=utf-8' }), `${safeFilename(doc.name)}.txt`);
  },
};
