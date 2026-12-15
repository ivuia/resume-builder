import type { TemplateDefinition } from '../types';
import './editorial-timeline.css';

/**
 * Editorial Timeline — two columns.
 *
 * Sidebar (dark): circular photo with a white ring, "about me", contact,
 * skills and languages, each under an icon + title header.
 * Main (light): large name and professional title, then education and
 * experience on a vertical timeline where every event has its own bar capped
 * by dots, the date heading each event.
 */
export const editorialTimeline: TemplateDefinition = {
  id: 'editorial-timeline',
  name: 'Editorial Timeline',
  description: 'Sidebar escura com foto circular; nome em destaque e linha do tempo vertical na área principal.',
  className: 'tpl-editorial',
  regions: [
    { id: 'sidebar', label: 'Barra lateral', tone: 'panel' },
    { id: 'main', label: 'Área principal', tone: 'default' },
  ],
  defaultTheme: {
    colors: {
      page: '#ffffff',
      text: '#3a3a3a',
      muted: '#6e6e6e',
      accent: '#3a3a3a',
      panel: '#2c4366',
      panelText: '#ffffff',
      rule: '#d6d9de',
    },
    fonts: { heading: 'league-spartan', body: 'questrial' },
    fontScale: 1,
    spacing: 1,
    lineHeight: 1,
  },
  regionForRole: (role) => {
    switch (role) {
      case 'photo':
      case 'summary':
      case 'contact':
      case 'secondary':
        return 'sidebar';
      default:
        return 'main';
    }
  },
  blockPresets: {
    'profile-picture': { size: 50, shape: 'circle', ring: true, align: 'center' },
    name: { size: 'xl', align: 'left', uppercase: false, splitLines: false },
    headline: { align: 'left', uppercase: false },
    entries: { datePosition: 'inline', marker: 'dot', rail: 'segmented' },
    languages: { display: 'list', bullet: true },
  },
  PageLayout: ({ regions }) => (
    <div className="et-layout">
      <aside className="et-sidebar">{regions.sidebar}</aside>
      <div className="et-main">{regions.main}</div>
    </div>
  ),
};
