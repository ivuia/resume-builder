import { blockRole } from '../blocks/registry';
import { createId } from '../core/ids';
import type { ID, Page, ResumeDocument } from '../core/schema';
import type { TemplateDefinition } from '../templates/types';

export function emptyRegions(template: TemplateDefinition): Record<string, ID[]> {
  return Object.fromEntries(template.regions.map((r) => [r.id, []]));
}

export function createPage(template: TemplateDefinition): Page {
  return { id: createId(), regions: emptyRegions(template) };
}

/**
 * Re-distributes every page's blocks into the regions of `template`, by the
 * role of each block. Region ids are not reused across templates: the same id
 * ("main") can mean a different place in another layout. Each block stays on
 * its page and blocks keep their relative order.
 */
export function remapPages(doc: ResumeDocument, template: TemplateDefinition): Page[] {
  return doc.pages.map((page) => {
    const regions = emptyRegions(template);
    for (const ids of Object.values(page.regions)) {
      for (const id of ids) {
        const block = doc.blocks[id];
        if (!block) continue;
        (regions[template.regionForRole(blockRole(block))] ??= []).push(id);
      }
    }
    // Blocks merged from different old regions: photo and identity (name,
    // title) lead their region; everything else keeps its order (stable sort).
    for (const ids of Object.values(regions)) {
      ids.sort((a, b) => leadRank(doc, a) - leadRank(doc, b));
    }
    return { id: page.id, regions };
  });
}

function leadRank(doc: ResumeDocument, id: ID): number {
  const role = blockRole(doc.blocks[id]!);
  return role === 'photo' ? 0 : role === 'identity' ? 1 : 2;
}

/**
 * Applies a template's per-type presets to existing blocks (used when the
 * user switches templates). Library-item presets are creation-only.
 */
export function applyTemplatePresets(doc: ResumeDocument, template: TemplateDefinition) {
  const presets = template.blockPresets ?? {};
  for (const block of Object.values(doc.blocks)) {
    const preset = presets[block.type];
    if (preset) block.props = { ...(block.props as object), ...structuredClone(preset) };
  }
}

export function findBlockLocation(doc: ResumeDocument, blockId: ID): { pageIndex: number; regionId: string; index: number } | null {
  for (let p = 0; p < doc.pages.length; p++) {
    for (const [regionId, ids] of Object.entries(doc.pages[p]!.regions)) {
      const index = ids.indexOf(blockId);
      if (index >= 0) return { pageIndex: p, regionId, index };
    }
  }
  return null;
}
