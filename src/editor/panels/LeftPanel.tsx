import { LayoutTemplate, ListTree, Palette, Shapes, X } from 'lucide-react';
import { useEditor, type LeftTab } from '../store';
import { LibraryPanel } from './LibraryPanel';
import { OutlinePanel } from './OutlinePanel';
import { TemplatesPanel } from './TemplatesPanel';
import { ThemePanel } from './ThemePanel';

const TOOLS: { id: LeftTab; label: string; title: string; hint: string; icon: typeof Shapes }[] = [
  { id: 'library', label: 'Adicionar', title: 'Componentes', hint: 'Clique para adicionar ou arraste para a página.', icon: Shapes },
  { id: 'outline', label: 'Estrutura', title: 'Estrutura', hint: 'Todas as páginas, áreas e componentes.', icon: ListTree },
  { id: 'templates', label: 'Templates', title: 'Templates', hint: 'Troque o layout sem perder o conteúdo.', icon: LayoutTemplate },
  { id: 'theme', label: 'Estilo', title: 'Estilo', hint: 'Cores, tipografia e espaçamento.', icon: Palette },
];

/** Narrow tool rail; each tool's panel opens next to it only when asked for. */
export function LeftPanel() {
  const tab = useEditor((s) => s.leftTab);
  const collapsed = useEditor((s) => s.leftCollapsed);
  const toggleTool = useEditor((s) => s.toggleTool);
  const tool = TOOLS.find((t) => t.id === tab)!;

  return (
    <>
      <nav className="rail" aria-label="Ferramentas">
        {TOOLS.map((t) => {
          const active = !collapsed && t.id === tab;
          return (
            <button
              key={t.id}
              type="button"
              className={'rail-item' + (active ? ' is-active' : '')}
              aria-pressed={active}
              aria-controls="tool-panel"
              title={t.title}
              onClick={() => toggleTool(t.id)}
            >
              <t.icon size={19} strokeWidth={1.75} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>
      {!collapsed && (
        <aside className="tool-panel" id="tool-panel" aria-label={tool.title}>
          <header className="tool-panel-head">
            <div key={tab} className="t-swap-in">
              <h2 className="tool-panel-title">{tool.title}</h2>
              <p className="tool-panel-hint">{tool.hint}</p>
            </div>
            <button type="button" className="icon-btn" onClick={() => useEditor.setState({ leftCollapsed: true })} aria-label="Fechar painel" title="Fechar painel">
              <X size={16} />
            </button>
          </header>
          <div className="panel-scroll t-swap-in" key={tab}>
            {tab === 'library' && <LibraryPanel />}
            {tab === 'outline' && <OutlinePanel />}
            {tab === 'templates' && <TemplatesPanel />}
            {tab === 'theme' && <ThemePanel />}
          </div>
        </aside>
      )}
    </>
  );
}
