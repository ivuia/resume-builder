import { Braces, FolderDown } from 'lucide-react';
import type { Entry, ResumeDocument, SkillItem } from '../core/schema';
import { docStrings } from '../i18n/document';
import { downloadBlob, exportProjectFile, safeFilename } from '../persistence/projectFile';
import { blocksInReadingOrder } from './text';
import type { DocumentExporter } from './types';

/**
 * Export to the open JSON Resume format (https://jsonresume.org/schema), so
 * the content can be reused by other tools and themes. Sections are mapped by
 * the library preset each block was created from.
 */

type Obj = Record<string, unknown>;

/** Drops empty strings and arrays so the output stays clean. */
function clean<T extends Obj>(o: T): T {
  return Object.fromEntries(
    Object.entries(o).filter(([, v]) => v !== '' && v !== undefined && v !== null && !(Array.isArray(v) && v.length === 0)),
  ) as T;
}

/** Best effort ISO date (YYYY, YYYY-MM): keeps the text when it cannot be parsed. */
function isoDate(text: string): string {
  const t = text.trim();
  const m = t.match(/^(\d{1,2})[/.-](\d{4})$/);
  if (m) return `${m[2]}-${m[1]!.padStart(2, '0')}`;
  const y = t.match(/^(\d{4})(?:[/.-](\d{1,2}))?$/);
  if (y) return y[2] ? `${y[1]}-${y[2].padStart(2, '0')}` : y[1]!;
  return t;
}

export function toJsonResume(doc: ResumeDocument): Obj {
  const strings = docStrings(doc.locale);
  const isPresent = (s: string) => strings.present.some((w) => w.toLowerCase() === s.trim().toLowerCase());
  const p = doc.profile;
  const out: Obj = {
    $schema: 'https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json',
    basics: clean({
      name: p.name,
      label: p.title,
      email: p.email,
      phone: p.phone,
      url: p.website,
      summary: p.summary,
      location: p.location ? { address: p.location } : undefined,
      profiles: p.links.filter((l) => l.url).map((l) => clean({ network: l.label || l.network, url: l.url })),
    }),
  };
  const push = (key: string, value: Obj) => ((out[key] ??= []) as Obj[]).push(clean(value));
  const dates = (e: Entry) => ({ startDate: isoDate(e.start), endDate: e.end && !isPresent(e.end) ? isoDate(e.end) : undefined });

  for (const block of blocksInReadingOrder(doc)) {
    const preset = block.preset ?? block.type;
    if (block.type === 'entries') {
      const items = (block.data as { items: Entry[] }).items;
      for (const e of items) {
        if (preset === 'education') {
          push('education', { institution: e.subtitle, area: e.title, location: e.location, url: e.url, ...dates(e), courses: e.bullets });
        } else if (preset === 'projects') {
          push('projects', { name: e.title, description: e.description, keywords: e.subtitle ? e.subtitle.split(/\s*[,·]\s*/) : [], url: e.url, highlights: e.bullets, ...dates(e) });
        } else if (preset === 'certifications') {
          push('certificates', { name: e.title, issuer: e.subtitle, date: isoDate(e.end || e.start), url: e.url });
        } else if (preset === 'achievements') {
          push('awards', { title: e.title, awarder: e.subtitle, date: isoDate(e.end || e.start), summary: e.description });
        } else {
          push('work', { name: e.subtitle, position: e.title, location: e.location, url: e.url, summary: e.description, highlights: e.bullets, ...dates(e) });
        }
      }
    } else if (block.type === 'skills') {
      const items = (block.data as { items: SkillItem[] }).items;
      for (const s of items) {
        if (!s.name.trim()) continue;
        if (preset === 'languages') push('languages', { language: s.name, fluency: s.note || strings.levels[s.level] });
        else push('skills', { name: s.name, level: strings.levels[s.level], keywords: s.note ? [s.note] : [] });
      }
    }
  }
  out.meta = { version: 'v1.0.0', lastModified: new Date(doc.updatedAt).toISOString(), generator: 'Resume Builder' };
  return out;
}

export const jsonResumeExporter: DocumentExporter = {
  id: 'json-resume',
  label: 'JSON Resume',
  description: 'Formato aberto jsonresume.org, compatível com outras ferramentas.',
  icon: Braces,
  group: 'data',
  async export(doc) {
    const json = JSON.stringify(toJsonResume(doc), null, 2);
    downloadBlob(new Blob([json], { type: 'application/json' }), `${safeFilename(doc.name)}.resume.json`);
  },
};

export const projectExporter: DocumentExporter = {
  id: 'project',
  label: 'Arquivo de projeto',
  description: 'Backup completo e editável (.json), com fotos. Importe na tela inicial.',
  icon: FolderDown,
  group: 'data',
  async export(doc) {
    downloadBlob(await exportProjectFile(doc), `${safeFilename(doc.name)}.json`);
  },
};
