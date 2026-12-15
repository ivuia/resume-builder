import type { LibraryItem } from '../blocks/library';
import { createBlock } from '../blocks/registry';
import type { Block } from '../core/schema';
import { defaultTitle, type Locale } from '../i18n/document';
import type { TemplateDefinition } from '../templates/types';

/**
 * Creates a block from a library item for a given template and language.
 * Props are layered:
 *
 *   component defaults < template preset (block type) < library item
 *   < template preset (library item id) < explicit overrides
 *
 * The section title (or label text) comes from the document's language.
 */
export function instantiate(
  item: LibraryItem,
  template: TemplateDefinition,
  locale: Locale,
  overrides: { data?: Record<string, unknown>; props?: Record<string, unknown> } = {},
): Block {
  const presets = template.blockPresets ?? {};
  const base = item.data?.() ?? {};
  const title = defaultTitle(locale, item.id);
  const localized: Record<string, unknown> = {};
  if (title !== undefined) localized[item.blockType === 'label' ? 'text' : 'title'] = title;

  const block = createBlock(
    item.blockType,
    {
      data: { ...base, ...localized, ...overrides.data },
      props: { ...item.props, ...presets[item.id], ...overrides.props },
    },
    presets[item.blockType],
  );
  block.preset = item.id;
  return block;
}
