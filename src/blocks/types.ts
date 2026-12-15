import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';
import type { Block, Profile, ResumeDocument } from '../core/schema';
import type { DocStrings } from '../i18n/document';

/**
 * Semantic role of a block. Templates use it to decide which region a block
 * goes to when a document is created or switched to that template, so no
 * template ever needs to know about concrete block types.
 */
export type BlockRole =
  | 'photo' // profile picture
  | 'identity' // name, professional title
  | 'contact' // contact info, social links
  | 'summary' // personal description
  | 'primary' // experience, education, projects…
  | 'secondary' // skills, languages, badges…
  | 'decor'; // dividers, labels, icons, spacers

export type RenderMode = 'edit' | 'print' | 'preview';

export interface RenderContext {
  doc: ResumeDocument;
  mode: RenderMode;
  /** Region tone given by the template, e.g. "panel" for a dark sidebar. */
  tone: 'default' | 'panel';
  /** Texts in the document's language. */
  strings: DocStrings;
}

export interface BlockRenderProps<D, P> {
  block: Block<D, P>;
  ctx: RenderContext;
}

export interface BlockEditorProps<D, P> {
  block: Block<D, P>;
  doc: ResumeDocument;
  /** `key` groups consecutive edits into a single undo step. */
  setData: (patch: Partial<D>, key?: string) => void;
  setProps: (patch: Partial<P>, key?: string) => void;
  setProfile: (patch: Partial<Profile>, key?: string) => void;
}

export interface BlockDefinition<D = any, P = any> {
  type: string;
  label: string;
  icon: LucideIcon;
  role: BlockRole | ((block: Block<D, P>) => BlockRole);
  createData: () => D;
  defaultProps: P;
  Render: ComponentType<BlockRenderProps<D, P>>;
  /**
   * Inspector, "Content" tab: what the block says. Order fields from the most
   * to the least important: section title, main content, details.
   */
  Content?: ComponentType<BlockEditorProps<D, P>>;
  /** Inspector, "Style" tab: how the block looks. */
  Style?: ComponentType<BlockEditorProps<D, P>>;
  /** Short human description used in the outline panel. */
  describe?: (block: Block<D, P>, doc: ResumeDocument) => string;
  /** Plain-content representation, used by text/Markdown/ATS exports. */
  toMarkdown?: (block: Block<D, P>, doc: ResumeDocument, strings: DocStrings) => string;
}

/** Shared presentation props for blocks that render a section header. */
export interface SectionProps {
  showTitle: boolean;
  showIcon: boolean;
  icon: string;
}

export type Align = 'left' | 'center' | 'right';
