import { useState } from 'react';
import { EyeOff, FileText, MousePointerClick, RotateCcw, X } from 'lucide-react';
import { SlidingPill } from '../ui/motion';
import { blockDisplay } from '../blocks/library';
import { getBlockDefinition, withDefaults } from '../blocks/registry';
import type { BlockEditorProps } from '../blocks/types';
import type { Block, BlockLayout, PageFormat } from '../core/schema';
import { findBlockLocation } from '../engine/layout';
import { PAGE_SIZES } from '../engine/theme';
import { LOCALES, type Locale } from '../i18n/document';
import { getTemplate } from '../templates/registry';
import { FieldGroup, Range, Select, TextArea, TextInput, Toggle } from './fields';
import { actions, useEditor } from './store';

type Tab = 'content' | 'style' | 'layout';

const TABS: { id: Tab; label: string }[] = [
  { id: 'content', label: 'Conteúdo' },
  { id: 'style', label: 'Estilo' },
  { id: 'layout', label: 'Layout' },
];

export function Inspector() {
  const doc = useEditor((s) => s.doc)!;
  const selectedId = useEditor((s) => s.selectedBlockId);
  const collapsed = useEditor((s) => s.rightCollapsed);
  const [tab, setTab] = useState<Tab>('content');
  const block = selectedId ? doc.blocks[selectedId] : undefined;

  if (collapsed) return null;
  if (!block) return <DocumentInspector />;

  const def = getBlockDefinition(block.type);
  const { label, icon: Icon } = blockDisplay(block);
  const available = TABS.filter((t) => (t.id === 'content' ? !!def?.Content : t.id === 'style' ? !!def?.Style : true));
  // Keep the user's tab across selections when the new block has it.
  const current = available.some((t) => t.id === tab) ? tab : available[0]!.id;

  const editorProps: BlockEditorProps<any, any> = {
    block: withDefaults(block),
    doc,
    setData: (patch, key) => actions.updateBlockData(block.id, patch, key),
    setProps: (patch, key) => actions.updateBlockProps(block.id, patch, key),
    setProfile: (patch, key) => actions.updateProfile(patch, key),
  };
  const Content = def?.Content;
  const Style = def?.Style;
  const loc = findBlockLocation(doc, block.id);
  const where = loc
    ? `${getTemplate(doc.templateId).regions.find((r) => r.id === loc.regionId)?.label ?? loc.regionId} · Página\u00a0${loc.pageIndex + 1}`
    : '';

  return (
    <aside className="panel panel-right" aria-label="Propriedades">
      <div className="inspector-head">
        <span className="inspector-icon" aria-hidden="true">
          {Icon && <Icon size={17} />}
        </span>
        <div className="inspector-heading t-swap-in" key={block.id}>
          <h3 className="inspector-title">{label}</h3>
          {where && <p className="inspector-sub">{where}</p>}
        </div>
        <div className="panel-head-actions">
          <button type="button" className="icon-btn" onClick={() => useEditor.getState().select(null)} title="Fechar (Esc)" aria-label="Fechar">
            <X size={16} />
          </button>
        </div>
      </div>
      <nav className="subtabs segmented-tabs" role="tablist" aria-label="Seções do inspector">
        <SlidingPill />
        {available.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={current === t.id}
            className={'subtab' + (current === t.id ? ' is-active' : '')}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>
      <div className="panel-scroll t-swap-in" key={block.id + current}>
        {block.layout?.hidden && (
          <div className="hint-card hint-card--warning">
            <EyeOff size={16} /> Este componente está oculto: não aparece no currículo nem nas exportações.
          </div>
        )}
        {current === 'content' && Content && (
          <div className="field-stack">
            <Content {...editorProps} />
          </div>
        )}
        {current === 'style' && Style && <Style {...editorProps} />}
        {current === 'layout' && <LayoutEditor block={block} />}
      </div>
    </aside>
  );
}

/** Free per-block adjustments, the same for every component. */
function LayoutEditor({ block }: { block: Block }) {
  const l = block.layout ?? {};
  const set = (patch: Partial<BlockLayout>, key?: string) => actions.updateBlockLayout(block.id, patch, key);
  const mm = (v: number) => `${v > 0 ? '+' : ''}${v} mm`;
  return (
    <>
      <FieldGroup title="Espaçamento">
        <Range label="Espaço acima" value={l.marginTop ?? 0} min={-15} max={40} step={0.5} format={mm} onChange={(v) => set({ marginTop: v }, 'marginTop')} />
        <Range label="Espaço abaixo" value={l.marginBottom ?? 0} min={-15} max={40} step={0.5} format={mm} onChange={(v) => set({ marginBottom: v }, 'marginBottom')} />
        <Range label="Recuo à esquerda" value={l.indentLeft ?? 0} min={0} max={50} step={0.5} format={(v) => `${v} mm`} onChange={(v) => set({ indentLeft: v }, 'indentLeft')} />
        <Range label="Recuo à direita" value={l.indentRight ?? 0} min={0} max={50} step={0.5} format={(v) => `${v} mm`} onChange={(v) => set({ indentRight: v }, 'indentRight')} />
      </FieldGroup>
      <FieldGroup title="Posição livre">
        <Range label="Deslocar na horizontal" value={l.offsetX ?? 0} min={-40} max={40} step={0.5} format={mm} onChange={(v) => set({ offsetX: v }, 'offsetX')} />
        <Range label="Deslocar na vertical" value={l.offsetY ?? 0} min={-40} max={40} step={0.5} format={mm} onChange={(v) => set({ offsetY: v }, 'offsetY')} />
        <p className="field-hint">Atalho: Shift + setas move o componente selecionado 0,5 mm (Ctrl + Shift: 2 mm). O deslocamento não empurra os outros componentes.</p>
      </FieldGroup>
      <FieldGroup title="Tamanho do texto" defaultOpen={false}>
        <Range
          label="Escala"
          value={l.fontScale ?? 1}
          min={0.6}
          max={1.8}
          step={0.01}
          format={(v) => `${Math.round(v * 100)}%`}
          onChange={(v) => set({ fontScale: v }, 'fontScale')}
        />
      </FieldGroup>
      <FieldGroup title="Visibilidade" defaultOpen={false}>
        <Toggle label="Ocultar do currículo (mantém o conteúdo)" checked={!!l.hidden} onChange={(v) => set({ hidden: v })} />
      </FieldGroup>
      <button type="button" className="btn btn-ghost btn-block" disabled={!block.layout} onClick={() => actions.resetBlockLayout(block.id)}>
        <RotateCcw size={14} /> Restaurar layout padrão
      </button>
    </>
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
      <div className="inspector-head">
        <span className="inspector-icon" aria-hidden="true">
          <FileText size={17} />
        </span>
        <div className="inspector-heading">
          <h3 className="inspector-title">Documento</h3>
          <p className="inspector-sub">
            {template.name} · {doc.pages.length} {doc.pages.length === 1 ? 'página' : 'páginas'}
          </p>
        </div>
      </div>
      <div className="panel-scroll t-swap-in">
        <div className="hint-card">
          <MousePointerClick size={16} />
          {regionLabel ? (
            <span>
              Novos componentes serão adicionados em <strong>{regionLabel}</strong> (página {pageNumber}).
            </span>
          ) : (
            <span>Clique em um componente para editá-lo, ou arraste-o para outra posição. Clique em uma área vazia para escolher onde adicionar.</span>
          )}
        </div>

        <FieldGroup title="Currículo">
          <Select<Locale>
            label="Idioma do currículo"
            value={doc.locale}
            options={LOCALES.map((l) => ({ value: l.id, label: l.label }))}
            onChange={(v) => actions.setLocale(v)}
          />
          <p className="field-hint">Traduz títulos de seção, níveis e “atual” gerados pelo app. O texto que você escreveu não é alterado.</p>
          <Select<PageFormat>
            label="Formato do papel"
            value={doc.page.format}
            onChange={(v) => actions.setPageFormat(v)}
            options={(Object.keys(PAGE_SIZES) as PageFormat[]).map((f) => ({ value: f, label: PAGE_SIZES[f].label }))}
          />
        </FieldGroup>

        <FieldGroup title="Informações pessoais">
          <TextInput label="Nome" value={p.name} onChange={(v) => actions.updateProfile({ name: v }, 'profile.name')} />
          <TextInput label="Título profissional" value={p.title} onChange={(v) => actions.updateProfile({ title: v }, 'profile.title')} />
          <TextArea label="Descrição pessoal" rows={5} value={p.summary} onChange={(v) => actions.updateProfile({ summary: v }, 'profile.summary')} />
        </FieldGroup>

        <FieldGroup title="Contato" defaultOpen={false}>
          <TextInput label="E-mail" type="email" value={p.email} onChange={(v) => actions.updateProfile({ email: v }, 'profile.email')} />
          <TextInput label="Telefone" value={p.phone} onChange={(v) => actions.updateProfile({ phone: v }, 'profile.phone')} />
          <TextInput label="Localização" value={p.location} onChange={(v) => actions.updateProfile({ location: v }, 'profile.location')} />
          <TextInput label="Website" value={p.website} onChange={(v) => actions.updateProfile({ website: v }, 'profile.website')} />
        </FieldGroup>
      </div>
    </aside>
  );
}
