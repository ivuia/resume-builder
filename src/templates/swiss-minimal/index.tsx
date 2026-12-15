import type { TemplateDefinition } from '../types';
import './swiss-minimal.css';

/**
 * Swiss Minimal — strict grid, generous white space, a full-width header and
 * an asymmetric two-column body. Typography carries the hierarchy.
 */
export const swissMinimal: TemplateDefinition = {
  id: 'swiss-minimal',
  name: 'Swiss Minimal',
  description: 'Grade rígida, tipografia forte e um único acento de cor.',
  className: 'tpl-swiss',
  regions: [
    { id: 'header', label: 'Cabeçalho', tone: 'default' },
    { id: 'main', label: 'Coluna principal', tone: 'default' },
    { id: 'side', label: 'Coluna lateral', tone: 'default' },
  ],
  defaultTheme: {
    colors: {
      page: '#ffffff',
      text: '#111111',
      muted: '#6b6b6b',
      accent: '#e2231a',
      panel: '#f2f2f2',
      panelText: '#111111',
      rule: '#111111',
    },
    fonts: { heading: 'helvetica', body: 'helvetica' },
    fontScale: 1,
    spacing: 1,
    lineHeight: 1,
  },
  regionForRole: (role) => {
    if (role === 'photo' || role === 'identity' || role === 'contact') return 'header';
    if (role === 'secondary') return 'side';
    return 'main';
  },
  blockPresets: {
    'profile-picture': { size: 38, shape: 'circle', ring: false },
    name: { size: 'l', align: 'left', uppercase: true, splitLines: true },
    headline: { align: 'left', uppercase: true },
    entries: { datePosition: 'left', marker: 'hollow', rail: 'continuous' },
  },
  PageLayout: ({ regions, pageIndex }) => (
    <div className="sw-layout">
      {/* The header only takes room when it has content (usually page 1). */}
      <header className="sw-header" data-first={pageIndex === 0 || undefined}>
        {regions.header}
      </header>
      <div className="sw-body">
        <div className="sw-main">{regions.main}</div>
        <div className="sw-side">{regions.side}</div>
      </div>
    </div>
  ),
};
