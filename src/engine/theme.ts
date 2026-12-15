import type { CSSProperties } from 'react';
import { fontStack } from '../core/fonts';
import type { PageFormat, Theme } from '../core/schema';

export const PAGE_SIZES: Record<PageFormat, { width: number; height: number; label: string }> = {
  A4: { width: 210, height: 297, label: 'A4 (210 × 297 mm)' },
  Letter: { width: 215.9, height: 279.4, label: 'Carta (216 × 279 mm)' },
};

/** Base sizes; templates scale everything from these variables. */
const BASE_FONT_PT = 9.5;
const BASE_LINE_HEIGHT = 1.45;

export function themeVars(theme: Theme, format: PageFormat): CSSProperties {
  const size = PAGE_SIZES[format];
  const c = theme.colors;
  return {
    '--rb-page-w': `${size.width}mm`,
    '--rb-page-h': `${size.height}mm`,
    '--rb-page': c.page,
    '--rb-text': c.text,
    '--rb-muted': c.muted,
    '--rb-accent': c.accent,
    '--rb-panel': c.panel,
    '--rb-panel-text': c.panelText,
    '--rb-rule': c.rule,
    '--rb-font-heading': fontStack(theme.fonts.heading),
    '--rb-font-body': fontStack(theme.fonts.body),
    '--rb-fs': `${(BASE_FONT_PT * theme.fontScale).toFixed(2)}pt`,
    '--rb-space': String(theme.spacing),
    '--rb-lh': String((BASE_LINE_HEIGHT * theme.lineHeight).toFixed(3)),
  } as CSSProperties;
}
