import { editorialTimeline } from './editorial-timeline';
import { swissMinimal } from './swiss-minimal';
import type { TemplateDefinition } from './types';

/**
 * Template registry. Planned: Classic Professional, Modern Minimal, Academic
 * and Developer Portfolio — each is a new folder + one line here.
 */
export const TEMPLATES: TemplateDefinition[] = [editorialTimeline, swissMinimal];

export const DEFAULT_TEMPLATE_ID = editorialTimeline.id;

export function getTemplate(id: string): TemplateDefinition {
  return TEMPLATES.find((t) => t.id === id) ?? editorialTimeline;
}
