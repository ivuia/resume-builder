import type { LibraryItem } from '../blocks/library';
import { createBlock } from '../blocks/registry';
import type { Block } from '../core/schema';
import type { TemplateDefinition } from '../templates/types';

/**
 * Creates a block from a library item for a given template. Props are layered:
 *
 *   component defaults < template preset (block type) < library item
 *   < template preset (library item id) < explicit overrides
 */
export function instantiate(
  item: LibraryItem,
  template: TemplateDefinition,
  overrides: { data?: Record<string, unknown>; props?: Record<string, unknown> } = {},
): Block {
  const presets = template.blockPresets ?? {};
  return createBlock(
    item.blockType,
    {
      data: { ...item.data?.(), ...overrides.data },
      props: { ...item.props, ...presets[item.id], ...overrides.props },
    },
    presets[item.blockType],
  );
}
