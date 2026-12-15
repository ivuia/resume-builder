import type { ComponentType, ReactNode } from 'react';
import type { BlockRole } from '../blocks/types';
import type { Page, ResumeDocument, Theme } from '../core/schema';

export interface RegionDefinition {
  id: string;
  label: string;
  /** "panel" regions use theme.colors.panel / panelText (e.g. a dark sidebar). */
  tone: 'default' | 'panel';
}

export interface PageLayoutProps {
  doc: ResumeDocument;
  page: Page;
  pageIndex: number;
  /** Rendered content for each region declared by the template. */
  regions: Record<string, ReactNode>;
}

/**
 * A template is pure presentation: it declares regions, a default theme, how
 * block roles map to regions and a page layout component. It never owns
 * content, so documents can switch templates freely.
 *
 * To add a template: create a folder in `src/templates/`, export a
 * TemplateDefinition and register it in `templates/registry.ts`.
 */
export interface TemplateDefinition {
  id: string;
  name: string;
  description: string;
  /** Root class applied to each page; scope all template CSS under it. */
  className: string;
  regions: RegionDefinition[];
  defaultTheme: Theme;
  /** Region that receives blocks of a given role. */
  regionForRole: (role: BlockRole) => string;
  /**
   * Component style presets, keyed by block type (e.g. "entries") or by
   * library item id (e.g. "languages").
   *  - On creation (sample documents, library) both kinds apply.
   *  - When switching to this template, block-type presets are applied to
   *    existing blocks. Keep them to style keys (date position, marker…),
   *    not to keys that change what a block is (e.g. "display").
   */
  blockPresets?: Record<string, Record<string, unknown>>;
  PageLayout: ComponentType<PageLayoutProps>;
}
