import { useState } from 'react';
import { Search } from 'lucide-react';
import { LIBRARY, LIBRARY_CATEGORIES } from '../../blocks/library';
import { getTemplate } from '../../templates/registry';
import { actions, useEditor } from '../store';

export function LibraryPanel() {
  const [query, setQuery] = useState('');
  const doc = useEditor((s) => s.doc)!;
  const activeRegion = useEditor((s) => s.activeRegion);
  const template = getTemplate(doc.templateId);
  const target = activeRegion && template.regions.find((r) => r.id === activeRegion.regionId)?.label;
  const q = query.trim().toLowerCase();
  const items = q ? LIBRARY.filter((i) => (i.label + ' ' + i.description).toLowerCase().includes(q)) : LIBRARY;

  return (
    <div className="library">
      <label className="search">
        <Search size={14} />
        <input placeholder="Buscar componente" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Buscar componente" />
      </label>
      <p className="library-target">
        {target ? (
          <>
            Adicionando em <strong>{target}</strong>
          </>
        ) : (
          'Cada componente vai para a área indicada pelo template. Clique em uma área da página para escolher outra.'
        )}
      </p>
      {LIBRARY_CATEGORIES.map((cat) => {
        const list = items.filter((i) => i.category === cat.id);
        if (!list.length) return null;
        return (
          <section key={cat.id} className="library-group">
            <h4 className="library-group-title">{cat.label}</h4>
            <div className="library-grid">
              {list.map((item) => (
                <button key={item.id} type="button" className="library-item" onClick={() => actions.addFromLibrary(item)} title={item.description}>
                  <item.icon size={18} strokeWidth={1.6} />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
