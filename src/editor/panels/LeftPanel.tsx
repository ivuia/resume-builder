import { LayoutTemplate, ListTree, Palette, Shapes } from 'lucide-react';
import { useEditor, type LeftTab } from '../store';
import { LibraryPanel } from './LibraryPanel';
import { OutlinePanel } from './OutlinePanel';
import { TemplatesPanel } from './TemplatesPanel';
import { ThemePanel } from './ThemePanel';

const TABS: { id: LeftTab; label: string; icon: typeof Shapes }[] = [
  { id: 'library', label: 'Componentes', icon: Shapes },
  { id: 'outline', label: 'Estrutura', icon: ListTree },
  { id: 'templates', label: 'Templates', icon: LayoutTemplate },
  { id: 'theme', label: 'Estilo', icon: Palette },
];

export function LeftPanel() {
  const tab = useEditor((s) => s.leftTab);
  const setTab = useEditor((s) => s.setLeftTab);
  return (
    <aside className="panel panel-left">
      <nav className="tabs" role="tablist" aria-label="Painéis">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={'tab' + (tab === t.id ? ' is-active' : '')}
            onClick={() => setTab(t.id)}
          >
            <t.icon size={16} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
      <div className="panel-scroll" role="tabpanel">
        {tab === 'library' && <LibraryPanel />}
        {tab === 'outline' && <OutlinePanel />}
        {tab === 'templates' && <TemplatesPanel />}
        {tab === 'theme' && <ThemePanel />}
      </div>
    </aside>
  );
}
