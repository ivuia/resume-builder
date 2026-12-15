import { SCHEMA_VERSION, type ResumeDocument } from './schema';

/**
 * Each migration upgrades a raw document from version `from` to `from + 1`.
 * Add new steps here when SCHEMA_VERSION is bumped; never edit old steps.
 */
type Migration = (doc: Record<string, unknown>) => Record<string, unknown>;

const MIGRATIONS: Record<number, Migration> = {
  // v1 → v2: document language, and the library preset each block came from.
  1: (doc) => {
    const blocks = { ...(doc.blocks as Record<string, Record<string, unknown>>) };
    for (const [id, block] of Object.entries(blocks)) {
      blocks[id] = { ...block, preset: block.preset ?? inferPreset(block) };
    }
    return { ...doc, schemaVersion: 2, locale: doc.locale ?? 'pt-BR', blocks };
  },
};

/** Best guess of the library item a v1 block was created from. */
function inferPreset(block: Record<string, unknown>): string {
  const props = (block.props ?? {}) as Record<string, unknown>;
  switch (block.type) {
    case 'contact': {
      const fields = props.fields as string[] | undefined;
      return fields?.length === 1 ? fields[0]! : 'contact';
    }
    case 'social-links':
      return 'social';
    case 'entries':
      return (
        { briefcase: 'experience', 'graduation-cap': 'education', folder: 'projects', 'badge-check': 'certifications', trophy: 'achievements', calendar: 'timeline' }[
          props.icon as string
        ] ?? 'experience'
      );
    case 'skills':
      if (props.icon === 'languages') return 'languages';
      return { bars: 'skill-bars', tags: 'skill-tags', dots: 'proficiency' }[props.display as string] ?? 'skill-list';
    case 'divider':
      return props.style === 'accent' ? 'decorative-line' : 'divider';
    default:
      return String(block.type);
  }
}

export class DocumentVersionError extends Error {}

export function migrateDocument(raw: unknown): ResumeDocument {
  if (!raw || typeof raw !== 'object') {
    throw new DocumentVersionError('Documento inválido.');
  }
  let doc = { ...(raw as Record<string, unknown>) };
  let version = typeof doc.schemaVersion === 'number' ? doc.schemaVersion : 0;

  if (version > SCHEMA_VERSION) {
    throw new DocumentVersionError(
      `Este projeto foi criado em uma versão mais nova do Resume Builder (schema ${version}).`,
    );
  }
  if (version < 1) {
    throw new DocumentVersionError('Formato de documento não reconhecido.');
  }

  while (version < SCHEMA_VERSION) {
    const step = MIGRATIONS[version];
    if (!step) throw new DocumentVersionError(`Migração ausente para o schema ${version}.`);
    doc = step(doc);
    version = doc.schemaVersion as number;
  }

  const result = doc as unknown as ResumeDocument;
  validateDocument(result);
  return result;
}

function validateDocument(doc: ResumeDocument) {
  const ok =
    typeof doc.id === 'string' &&
    typeof doc.templateId === 'string' &&
    doc.profile &&
    doc.blocks &&
    typeof doc.blocks === 'object' &&
    Array.isArray(doc.pages) &&
    doc.theme;
  if (!ok) throw new DocumentVersionError('Documento incompleto ou corrompido.');

  // Drop dangling references so a damaged file can still be opened.
  for (const page of doc.pages) {
    for (const regionId of Object.keys(page.regions)) {
      page.regions[regionId] = (page.regions[regionId] ?? []).filter((id) => id in doc.blocks);
    }
  }
}
