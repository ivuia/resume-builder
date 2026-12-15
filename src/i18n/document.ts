import type { Block, Entry, ResumeDocument, SkillItem } from '../core/schema';

/**
 * Language of the resume itself (not of the editor UI). It drives every text
 * the app writes into the document: default section titles, level labels,
 * "present" in date ranges, the sample content and the page `lang`
 * attribute (used for hyphenation).
 */
export type Locale = 'pt-BR' | 'en' | 'es';

export const LOCALES: { id: Locale; label: string; short: string }[] = [
  { id: 'pt-BR', label: 'Português', short: 'PT' },
  { id: 'en', label: 'English', short: 'EN' },
  { id: 'es', label: 'Español', short: 'ES' },
];

export const DEFAULT_LOCALE: Locale = 'pt-BR';

export interface DocStrings {
  /** Default section titles by library item id. First entry is the default; the rest are accepted synonyms. */
  titles: Record<string, string[]>;
  /** Labels for skill levels 0–5. */
  levels: string[];
  /** Language proficiency words, by index: native, fluent, advanced, intermediate, basic. */
  languageLevels: string[];
  /** "Present" in date ranges. */
  present: string[];
}

const STRINGS: Record<Locale, DocStrings> = {
  'pt-BR': {
    titles: {
      summary: ['Sobre mim', 'Perfil', 'Resumo'],
      contact: ['Contato'],
      email: ['E-mail'],
      phone: ['Telefone'],
      location: ['Localização'],
      website: ['Website', 'Site'],
      social: ['Links', 'Redes sociais'],
      experience: ['Experiência', 'Experiência profissional'],
      education: ['Formação', 'Formação acadêmica'],
      projects: ['Projetos'],
      certifications: ['Certificações'],
      achievements: ['Conquistas', 'Prêmios'],
      'skill-list': ['Habilidades', 'Competências'],
      'skill-bars': ['Habilidades', 'Competências'],
      'skill-tags': ['Ferramentas'],
      languages: ['Idiomas'],
      proficiency: ['Proficiência'],
      timeline: ['Linha do tempo'],
      badges: ['Interesses'],
      text: ['Seção'],
      label: ['Rótulo'],
    },
    levels: ['—', 'Básico', 'Elementar', 'Intermediário', 'Avançado', 'Fluente / Especialista'],
    languageLevels: ['Nativo', 'Fluente', 'Avançado', 'Intermediário', 'Básico'],
    present: ['Atual', 'Presente', 'O momento'],
  },
  en: {
    titles: {
      summary: ['About Me', 'Profile', 'Summary'],
      contact: ['Contact'],
      email: ['Email', 'E-mail'],
      phone: ['Phone'],
      location: ['Location'],
      website: ['Website'],
      social: ['Links', 'Social'],
      experience: ['Experience', 'Work Experience'],
      education: ['Education'],
      projects: ['Projects'],
      certifications: ['Certifications'],
      achievements: ['Achievements', 'Awards'],
      'skill-list': ['Skills'],
      'skill-bars': ['Skills'],
      'skill-tags': ['Tools'],
      languages: ['Languages'],
      proficiency: ['Proficiency'],
      timeline: ['Timeline'],
      badges: ['Interests'],
      text: ['Section'],
      label: ['Label'],
    },
    levels: ['—', 'Basic', 'Elementary', 'Intermediate', 'Advanced', 'Fluent / Expert'],
    languageLevels: ['Native', 'Fluent', 'Advanced', 'Intermediate', 'Basic'],
    present: ['Present', 'Current', 'Now'],
  },
  es: {
    titles: {
      summary: ['Sobre mí', 'Perfil', 'Resumen'],
      contact: ['Contacto'],
      email: ['Correo', 'E-mail'],
      phone: ['Teléfono'],
      location: ['Ubicación'],
      website: ['Sitio web'],
      social: ['Enlaces', 'Redes sociales'],
      experience: ['Experiencia', 'Experiencia profesional'],
      education: ['Formación', 'Educación'],
      projects: ['Proyectos'],
      certifications: ['Certificaciones'],
      achievements: ['Logros', 'Premios'],
      'skill-list': ['Habilidades', 'Competencias'],
      'skill-bars': ['Habilidades', 'Competencias'],
      'skill-tags': ['Herramientas'],
      languages: ['Idiomas'],
      proficiency: ['Competencia'],
      timeline: ['Cronología'],
      badges: ['Intereses'],
      text: ['Sección'],
      label: ['Etiqueta'],
    },
    levels: ['—', 'Básico', 'Elemental', 'Intermedio', 'Avanzado', 'Fluido / Experto'],
    languageLevels: ['Nativo', 'Fluido', 'Avanzado', 'Intermedio', 'Básico'],
    present: ['Actual', 'Presente'],
  },
};

export function docStrings(locale: Locale | undefined): DocStrings {
  return STRINGS[locale ?? DEFAULT_LOCALE] ?? STRINGS[DEFAULT_LOCALE];
}

export function defaultTitle(locale: Locale, presetId: string): string | undefined {
  return docStrings(locale).titles[presetId]?.[0];
}

const ALL = Object.values(STRINGS);
const norm = (s: string) => s.trim().toLocaleLowerCase();

/** Finds the default text in `to` for a string that is a known default in any language. */
function translateKnown(value: string, to: Locale, presetId?: string): string | null {
  const v = norm(value);
  if (!v) return null;
  const target = docStrings(to);
  const presetIds = presetId ? [presetId] : Object.keys(target.titles);
  for (const id of presetIds) {
    if (ALL.some((s) => s.titles[id]?.some((t) => norm(t) === v))) return target.titles[id]?.[0] ?? null;
  }
  return null;
}

function translateIndexed(value: string, to: Locale, pick: (s: DocStrings) => string[]): string | null {
  const v = norm(value);
  if (!v) return null;
  for (const s of ALL) {
    const i = pick(s).findIndex((x) => norm(x) === v);
    if (i >= 0) return pick(docStrings(to))[i] ?? null;
  }
  return null;
}

function translatePresent(value: string, to: Locale): string | null {
  const v = norm(value);
  return ALL.some((s) => s.present.some((p) => norm(p) === v)) ? docStrings(to).present[0]! : null;
}

/**
 * Switches the language of every text the app generated. Text the user wrote
 * is left alone: only values equal to a known default (in any language) are
 * replaced, so a custom title like "Open Source" never changes.
 */
export function translateDocument(doc: ResumeDocument, to: Locale) {
  doc.locale = to;
  for (const block of Object.values(doc.blocks) as Block<Record<string, unknown>>[]) {
    const data = block.data;
    if (!data || typeof data !== 'object') continue;
    for (const key of ['title', 'text'] as const) {
      if (typeof data[key] === 'string') {
        const next = translateKnown(data[key] as string, to, block.preset) ?? translateKnown(data[key] as string, to);
        if (next) data[key] = next;
      }
    }
    if (Array.isArray(data.items)) {
      for (const item of data.items as Partial<Entry & SkillItem>[]) {
        if (typeof item.note === 'string') {
          item.note = translateIndexed(item.note, to, (s) => s.languageLevels) ?? translateIndexed(item.note, to, (s) => s.levels) ?? item.note;
        }
        if (typeof item.end === 'string') item.end = translatePresent(item.end, to) ?? item.end;
        if (typeof item.start === 'string') item.start = translatePresent(item.start, to) ?? item.start;
      }
    }
  }
}
