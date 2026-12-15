import { Copy, MousePointerClick, Trash2, X } from 'lucide-react';
import { getBlockDefinition } from '../blocks/registry';
import { withDefaults } from '../blocks/registry';
import type { PageFormat } from '../core/schema';
import { PAGE_SIZES } from '../engine/theme';
import { getTemplate } from '../templates/registry';
import { FieldGroup, Select, TextArea, TextInput } from './fields';
import { actions, useEditor } from './store';

export function Inspector() {
  const doc = useEditor((s) => s.doc)!;
  const selectedId = useEditor((s) => s.selectedBlockId);
  const block = selectedId ? doc.blocks[selectedId] : undefined;

  if (!block) return <DocumentInspector />;

  const def = getBlockDefinition(block.type);
  const Editor = def?.Inspector;
  const Icon = def?.icon;

  return (
    <aside className="panel panel-right" aria-label="Propriedades">
      <div className="panel-head">
        <h3 className="panel-title">
          {Icon && <Icon size={16} />} {def?.label ?? block.type}
        </h3>
        <div className="panel-head-actions">
          <button type="button" className="icon-btn" onClick={() => actions.duplicateBlock(block.id)} title="Duplicar" aria-label="Duplicar">
            <Copy size={15} />
          </button>
          <button type="button" className="icon-btn danger" onClick={() => actions.removeBlock(block.id)} title="Remover" aria-label="Remover">
            <Trash2 size={15} />
          </button>
          <button type="button" className="icon-btn" onClick={() => useEditor.getState().select(null)} title="Fechar" aria-label="Fechar">
            <X size={15} />
          </button>
        </div>
      </div>
      <div className="panel-scroll" key={block.id}>
        {Editor ? (
          <Editor
            block={withDefaults(block)}
            doc={doc}
            setData={(patch, key) => actions.updateBlockData(block.id, patch, key)}
            setProps={(patch, key) => actions.updateBlockProps(block.id, patch, key)}
            setProfile={(patch, key) => actions.updateProfile(patch, key)}
          />
        ) : (
          <p className="muted">Este componente não possui propriedades editáveis.</p>
        )}
      </div>
    </aside>
  );
}

function DocumentInspector() {
  const doc = useEditor((s) => s.doc)!;
  const activeRegion = useEditor((s) => s.activeRegion);
  const template = getTemplate(doc.templateId);
  const p = doc.profile;
  const regionLabel = activeRegion && template.regions.find((r) => r.id === activeRegion.regionId)?.label;
  const pageNumber = activeRegion && doc.pages.findIndex((pg) => pg.id === activeRegion.pageId) + 1;

  return (
    <aside className="panel panel-right" aria-label="Propriedades do documento">
      <div className="panel-head">
        <h3 className="panel-title">Documento</h3>
      </div>
      <div className="panel-scroll">
        <div className="hint-card">
          <MousePointerClick size={16} />
          {regionLabel ? (
            <span>
              Novos componentes serão adicionados em <strong>{regionLabel}</strong> (página {pageNumber}).
            </span>
          ) : (
            <span>Clique em um componente na página para editá-lo, ou em uma área vazia para escolher onde adicionar.</span>
          )}
        </div>

        <FieldGroup title="Informações pessoais">
          <TextInput label="Nome" value={p.name} onChange={(v) => actions.updateProfile({ name: v }, 'profile.name')} />
          <TextInput label="Título profissional" value={p.title} onChange={(v) => actions.updateProfile({ title: v }, 'profile.title')} />
          <TextArea label="Descrição pessoal" rows={5} value={p.summary} onChange={(v) => actions.updateProfile({ summary: v }, 'profile.summary')} />
        </FieldGroup>

        <FieldGroup title="Contato">
          <TextInput label="E-mail" type="email" value={p.email} onChange={(v) => actions.updateProfile({ email: v }, 'profile.email')} />
          <TextInput label="Telefone" value={p.phone} onChange={(v) => actions.updateProfile({ phone: v }, 'profile.phone')} />
          <TextInput label="Localização" value={p.location} onChange={(v) => actions.updateProfile({ location: v }, 'profile.location')} />
          <TextInput label="Website" value={p.website} onChange={(v) => actions.updateProfile({ website: v }, 'profile.website')} />
        </FieldGroup>

        <FieldGroup title="Página">
          <Select<PageFormat>
            label="Formato do papel"
            value={doc.page.format}
            onChange={(v) => actions.setPageFormat(v)}
            options={(Object.keys(PAGE_SIZES) as PageFormat[]).map((f) => ({ value: f, label: PAGE_SIZES[f].label }))}
          />
        </FieldGroup>
      </div>
    </aside>
  );
}
