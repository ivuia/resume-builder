import { createId } from '../core/ids';
import type { Block } from '../core/schema';
import { contactBlock, socialLinksBlock } from './contact';
import { entriesBlock } from './entries';
import { headlineBlock, nameBlock, profilePicture, summaryBlock } from './identity';
import { skillsBlock } from './skills';
import type { BlockDefinition, BlockRole } from './types';
import { badgesBlock, dividerBlock, iconBlock, labelBlock, spacerBlock, textBlock } from './visual';

/**
 * Component registry. To add a new component, create a BlockDefinition and
 * list it here; to expose variations of it in the sidebar, add presets to
 * `library.ts`. Nothing in the editor or the renderer needs to change.
 */
const DEFINITIONS: BlockDefinition[] = [
  profilePicture,
  nameBlock,
  headlineBlock,
  summaryBlock,
  contactBlock,
  socialLinksBlock,
  entriesBlock,
  skillsBlock,
  textBlock,
  badgesBlock,
  labelBlock,
  dividerBlock,
  iconBlock,
  spacerBlock,
];

const BY_TYPE = new Map(DEFINITIONS.map((d) => [d.type, d]));

export function getBlockDefinition(type: string): BlockDefinition | undefined {
  return BY_TYPE.get(type);
}

export function blockRole(block: Block): BlockRole {
  const def = BY_TYPE.get(block.type);
  if (!def) return 'primary';
  return typeof def.role === 'function' ? def.role(block) : def.role;
}

/** Props are layered: component defaults < baseProps < preset.props. */
export function createBlock<D = unknown, P = unknown>(
  type: string,
  preset: { data?: Partial<D>; props?: Partial<P> } = {},
  baseProps: Record<string, unknown> = {},
): Block<D, P> {
  const def = BY_TYPE.get(type);
  if (!def) throw new Error(`Componente desconhecido: ${type}`);
  return {
    id: createId(),
    type,
    data: { ...structuredClone(def.createData()), ...structuredClone(preset.data ?? {}) } as D,
    props: { ...structuredClone(def.defaultProps), ...structuredClone(baseProps), ...structuredClone(preset.props ?? {}) } as P,
  };
}

/** Fills props added in newer versions of a component with their defaults. */
export function withDefaults(block: Block): Block {
  const def = BY_TYPE.get(block.type);
  if (!def) return block;
  return { ...block, props: { ...def.defaultProps, ...(block.props as object) } };
}
