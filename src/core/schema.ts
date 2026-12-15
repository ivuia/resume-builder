/**
 * Document schema — the single source of truth shared by the editor, the
 * renderer, persistence and export.
 *
 * Content (profile + blocks) is independent from presentation (template +
 * theme). Pages only reference blocks by id and place them into the regions
 * the active template exposes, so switching templates never touches content.
 *
 * Bump SCHEMA_VERSION and add a step to `migrations.ts` whenever the shape of
 * persisted documents changes.
 */

import type { Locale } from '../i18n/document';

export const SCHEMA_VERSION = 2;

export type ID = string;

export interface ResumeDocument {
  schemaVersion: number;
  id: ID;
  name: string;
  createdAt: number;
  updatedAt: number;
  /** Id of a template registered in `templates/registry.ts`. */
  templateId: string;
  /** Language of the resume (section titles, level labels…). Added in v2. */
  locale: Locale;
  profile: Profile;
  /** All blocks of the document, keyed by id. */
  blocks: Record<ID, Block>;
  /** Ordered pages; each one distributes block ids into template regions. */
  pages: Page[];
  theme: Theme;
  page: PageSettings;
}

/* ------------------------------------------------------------------ */
/* Content                                                             */
/* ------------------------------------------------------------------ */

export interface Profile {
  name: string;
  title: string;
  summary: string;
  /** Id of an image stored in the assets store (IndexedDB). */
  photoAssetId: ID | null;
  email: string;
  phone: string;
  location: string;
  website: string;
  links: SocialLink[];
}

export type SocialNetwork =
  | 'linkedin'
  | 'github'
  | 'gitlab'
  | 'twitter'
  | 'instagram'
  | 'youtube'
  | 'behance'
  | 'dribbble'
  | 'portfolio'
  | 'other';

export interface SocialLink {
  id: ID;
  network: SocialNetwork;
  label: string;
  url: string;
}

/**
 * A block is an instance of a component from the component library.
 * `data` holds user content, `props` holds presentation options. Their
 * concrete shapes are declared by each block definition (see `blocks/`).
 */
export interface Block<D = unknown, P = unknown> {
  id: ID;
  type: string;
  data: D;
  props: P;
  /** Library item the block was created from (e.g. "education"). Added in v2. */
  preset?: string;
  /** Free fine-tuning applied on top of the template's layout. Added in v2. */
  layout?: BlockLayout;
}

/** Per-block adjustments. All lengths in millimetres; all fields optional. */
export interface BlockLayout {
  marginTop?: number;
  marginBottom?: number;
  indentLeft?: number;
  indentRight?: number;
  /** Visual nudge that does not affect the flow of other blocks. */
  offsetX?: number;
  offsetY?: number;
  /** Text size multiplier for this block only. */
  fontScale?: number;
  /** Kept in the document but not rendered or exported. */
  hidden?: boolean;
}

/** Generic dated entry, used by experience, education, projects, etc. */
export interface Entry {
  id: ID;
  title: string;
  subtitle: string;
  location: string;
  start: string;
  end: string;
  description: string;
  bullets: string[];
  url: string;
}

export interface SkillItem {
  id: ID;
  name: string;
  /** 0–5 */
  level: number;
  note: string;
}

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */

export interface Page {
  id: ID;
  /** regionId -> ordered block ids. Region ids come from the template. */
  regions: Record<string, ID[]>;
}

export type PageFormat = 'A4' | 'Letter';

export interface PageSettings {
  format: PageFormat;
}

/* ------------------------------------------------------------------ */
/* Theme                                                               */
/* ------------------------------------------------------------------ */

export interface ThemeColors {
  /** Page background. */
  page: string;
  /** Main text color. */
  text: string;
  /** Secondary text color. */
  muted: string;
  /** Highlight color (markers, bars, icons). */
  accent: string;
  /** Background of the emphasized region (e.g. the sidebar). */
  panel: string;
  /** Text color on top of `panel`. */
  panelText: string;
  /** Lines and dividers. */
  rule: string;
}

export interface Theme {
  colors: ThemeColors;
  fonts: {
    heading: string;
    body: string;
  };
  /** Multiplier applied to the template's base font size. */
  fontScale: number;
  /** Multiplier applied to the template's spacing unit. */
  spacing: number;
  /** Multiplier applied to line height. */
  lineHeight: number;
}
