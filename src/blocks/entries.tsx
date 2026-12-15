import { ListTree } from 'lucide-react';
import { createId } from '../core/ids';
import type { Entry } from '../core/schema';
import { FieldGroup, LinesInput, Segmented, SortableList, TextArea, TextInput, Toggle } from '../editor/fields';
import { prettyUrl } from './contact';
import { Placeholder, SectionFields, SectionHeader, cx, formatRange, sectionDefaults } from './shared';
import type { BlockDefinition, SectionProps } from './types';

/**
 * Generic list of dated entries. The same block powers Work Experience,
 * Education, Projects, Certifications, Achievements and the Timeline element;
 * only the library preset (title, icon, display) differs.
 */

export interface EntriesData {
  title: string;
  items: Entry[];
}

export interface EntriesProps extends SectionProps {
  display: 'timeline' | 'list' | 'compact';
  datePosition: 'left' | 'inline' | 'right';
  marker: 'hollow' | 'filled' | 'ring' | 'dot';
  /** Continuous spine across entries, or one bar per entry with end caps. */
  rail: 'continuous' | 'segmented';
  showSubtitle: boolean;
  showLocation: boolean;
  showDescription: boolean;
  showBullets: boolean;
  /** Labels used by the inspector, so a preset can rename "Cargo"/"Empresa". */
  labels: { title: string; subtitle: string };
}

export function createEntry(partial: Partial<Entry> = {}): Entry {
  return {
    id: createId(),
    title: '',
    subtitle: '',
    location: '',
    start: '',
    end: '',
    description: '',
    bullets: [],
    url: '',
    ...partial,
  };
}

export const entriesBlock: BlockDefinition<EntriesData, EntriesProps> = {
  type: 'entries',
  label: 'Lista de eventos',
  icon: ListTree,
  role: 'primary',
  createData: () => ({ title: 'Experiência', items: [] }),
  defaultProps: {
    ...sectionDefaults('briefcase'),
    display: 'timeline',
    datePosition: 'left',
    marker: 'hollow',
    rail: 'continuous',
    showSubtitle: true,
    showLocation: true,
    showDescription: true,
    showBullets: true,
    labels: { title: 'Título', subtitle: 'Organização' },
  },
  describe: (b) => `${b.data.title} · ${b.data.items.length}`,
  Render: ({ block, ctx }) => {
    const p = block.props;
    const items = block.data.items;
    // Compact entries keep dates on the right; timeline supports a date column.
    const datePos = p.display === 'compact' ? 'right' : p.datePosition;
    return (
      <section className={cx('rb-section', 'rb-entries-section')}>
        <SectionHeader title={block.data.title} props={p} />
        {items.length === 0 ? (
          <Placeholder mode={ctx.mode} text="Adicione itens no painel à direita." />
        ) : (
          <ol
            className={cx(
              'rb-entries',
              `rb-entries--${p.display}`,
              `rb-date-${datePos}`,
              `rb-marker-${p.marker}`,
              p.display === 'timeline' && `rb-rail-${p.rail}`,
            )}
          >
            {items.map((item) => (
              <EntryView key={item.id} item={item} props={p} datePos={datePos} mode={ctx.mode} />
            ))}
          </ol>
        )}
      </section>
    );
  },
  Inspector: ({ block, setData, setProps }) => {
    const p = block.props;
    return (
      <>
        <FieldGroup title="Itens">
          <SortableList<Entry>
            items={block.data.items}
            onChange={(items) => setData({ items }, 'items')}
            itemTitle={(i) => [i.title, i.subtitle].filter(Boolean).join(' · ')}
            createItem={() => createEntry()}
            addLabel="Adicionar item"
            renderItem={(item, update) => (
              <>
                <TextInput label={p.labels.title} value={item.title} onChange={(v) => update({ title: v })} />
                <TextInput label={p.labels.subtitle} value={item.subtitle} onChange={(v) => update({ subtitle: v })} />
                <div className="field-row">
                  <TextInput label="Início" value={item.start} placeholder="2021" onChange={(v) => update({ start: v })} />
                  <TextInput label="Fim" value={item.end} placeholder="Atual" onChange={(v) => update({ end: v })} />
                </div>
                <TextInput label="Local" value={item.location} onChange={(v) => update({ location: v })} />
                <TextArea label="Descrição" value={item.description} rows={3} onChange={(v) => update({ description: v })} />
                <LinesInput label="Tópicos" value={item.bullets} onChange={(v) => update({ bullets: v })} />
                <TextInput label="Link" value={item.url} onChange={(v) => update({ url: v })} />
              </>
            )}
          />
        </FieldGroup>
        <SectionFields
          title={block.data.title}
          props={p}
          setTitle={(v) => setData({ title: v }, 'title')}
          setProps={(x) => setProps(x)}
        />
        <FieldGroup title="Aparência">
          <Segmented
            label="Estilo"
            value={p.display}
            onChange={(v) => setProps({ display: v })}
            options={[
              { value: 'timeline', label: 'Linha do tempo' },
              { value: 'list', label: 'Lista' },
              { value: 'compact', label: 'Compacto' },
            ]}
          />
          {p.display !== 'compact' && (
            <Segmented
              label="Posição da data"
              value={p.datePosition}
              onChange={(v) => setProps({ datePosition: v })}
              options={[
                { value: 'left', label: 'Coluna' },
                { value: 'inline', label: 'Acima' },
                { value: 'right', label: 'Direita' },
              ]}
            />
          )}
          {p.display === 'timeline' && (
            <Segmented
              label="Marcador"
              value={p.marker}
              onChange={(v) => setProps({ marker: v })}
              options={[
                { value: 'hollow', label: 'Vazado' },
                { value: 'filled', label: 'Sólido' },
                { value: 'ring', label: 'Anel' },
                { value: 'dot', label: 'Ponto' },
              ]}
            />
          )}
          {p.display === 'timeline' && (
            <Segmented
              label="Linha"
              value={p.rail}
              onChange={(v) => setProps({ rail: v })}
              options={[
                { value: 'continuous', label: 'Contínua' },
                { value: 'segmented', label: 'Por item' },
              ]}
            />
          )}
          <Toggle label={`Mostrar ${p.labels.subtitle.toLowerCase()}`} checked={p.showSubtitle} onChange={(v) => setProps({ showSubtitle: v })} />
          <Toggle label="Mostrar local" checked={p.showLocation} onChange={(v) => setProps({ showLocation: v })} />
          <Toggle label="Mostrar descrição" checked={p.showDescription} onChange={(v) => setProps({ showDescription: v })} />
          <Toggle label="Mostrar tópicos" checked={p.showBullets} onChange={(v) => setProps({ showBullets: v })} />
        </FieldGroup>
      </>
    );
  },
};

function EntryView({ item, props: p, datePos, mode }: { item: Entry; props: EntriesProps; datePos: string; mode: string }) {
  const date = formatRange(item.start, item.end);
  const meta = [p.showSubtitle && item.subtitle, p.showLocation && item.location].filter(Boolean).join(' · ');
  const bullets = p.showBullets ? item.bullets.filter((b) => b.trim()) : [];
  return (
    <li className="rb-entry">
      {datePos === 'left' && <div className="rb-entry-date rb-entry-date--col">{date}</div>}
      {p.display === 'timeline' && (
        <div className="rb-entry-rail" aria-hidden="true">
          <span className="rb-entry-marker" />
        </div>
      )}
      <div className="rb-entry-body">
        {datePos === 'inline' && date && <div className="rb-entry-date rb-entry-date--inline">{date}</div>}
        <div className="rb-entry-head">
          <h3 className="rb-entry-title">{item.title || <Placeholder mode={mode} text={p.labels.title} />}</h3>
          {datePos === 'right' && date && <span className="rb-entry-date rb-entry-date--right">{date}</span>}
        </div>
        {meta && <div className="rb-entry-meta">{meta}</div>}
        {p.showDescription && item.description && <p className="rb-entry-desc">{item.description}</p>}
        {bullets.length > 0 && (
          <ul className="rb-entry-bullets">
            {bullets.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        )}
        {item.url && <div className="rb-entry-link">{prettyUrl(item.url)}</div>}
      </div>
    </li>
  );
}
