import { Gauge } from 'lucide-react';
import { createId } from '../core/ids';
import type { SkillItem } from '../core/schema';
import { FieldGroup, Range, Segmented, Select, SortableList, TextInput, Toggle } from '../editor/fields';
import { Placeholder, SectionHeader, SectionStyleFields, SectionTitleField, cx, mdSection, sectionDefaults } from './shared';
import type { BlockDefinition, SectionProps } from './types';

/**
 * One block for every "named item with an optional level" list: Skill List,
 * Skill Bars, Skill Tags, Languages and Proficiency Indicators are presets.
 */

export interface SkillsData {
  title: string;
  items: SkillItem[];
}

export type SkillsDisplay = 'list' | 'bars' | 'dots' | 'tags' | 'level-text';

export interface SkillsProps extends SectionProps {
  display: SkillsDisplay;
  columns: 1 | 2 | 3;
  showNote: boolean;
  bullet: boolean;
}

/** Level names shown in the editor (the document uses its own language). */
const EDITOR_LEVELS = ['—', 'Básico', 'Elementar', 'Intermediário', 'Avançado', 'Fluente / Especialista'];

export function createSkill(name = '', level = 3): SkillItem {
  return { id: createId(), name, level, note: '' };
}

export const skillsBlock: BlockDefinition<SkillsData, SkillsProps> = {
  type: 'skills',
  label: 'Habilidades',
  icon: Gauge,
  role: 'secondary',
  createData: () => ({ title: 'Habilidades', items: [] }),
  defaultProps: { ...sectionDefaults('wrench'), display: 'list', columns: 1, showNote: true, bullet: true },
  describe: (b) => `${b.data.title} · ${b.data.items.length}`,
  toMarkdown: (b, _doc, strings) => {
    const p = b.props;
    const items = b.data.items.filter((i) => i.name.trim());
    const withLevel = p.display === 'bars' || p.display === 'dots' || p.display === 'level-text';
    const body = items
      .map((s) => {
        const extra = (p.showNote || p.display === 'level-text') && s.note ? s.note : withLevel ? strings.levels[s.level] : '';
        return `- ${s.name}${extra ? ` (${extra})` : ''}`;
      })
      .join('\n');
    return mdSection(p.showTitle ? b.data.title : '', body);
  },
  Render: ({ block, ctx }) => {
    const p = block.props;
    const items = block.data.items.filter((i) => i.name.trim());
    return (
      <section className="rb-section rb-skills-section">
        <SectionHeader title={block.data.title} props={p} />
        {items.length === 0 ? (
          <Placeholder mode={ctx.mode} text="Adicione itens no painel à direita." />
        ) : (
          <ul
            className={cx('rb-skills', `rb-skills--${p.display}`, p.bullet && 'rb-skills--bullet')}
            style={p.display !== 'tags' ? { gridTemplateColumns: `repeat(${p.columns}, minmax(0, 1fr))` } : undefined}
          >
            {items.map((s) => (
              <SkillView key={s.id} item={s} props={p} levels={ctx.strings.levels} />
            ))}
          </ul>
        )}
      </section>
    );
  },
  Content: ({ block, setData }) => {
    const p = block.props;
    const usesLevel = p.display !== 'list' && p.display !== 'tags';
    return (
      <>
        <SectionTitleField value={block.data.title} onChange={(v) => setData({ title: v }, 'title')} />
        <SortableList<SkillItem>
          items={block.data.items}
          onChange={(items) => setData({ items }, 'items')}
          itemTitle={(s) => s.name}
          createItem={() => createSkill()}
          addLabel="Adicionar item"
          renderItem={(s, update) => (
            <>
              <TextInput label="Nome" value={s.name} onChange={(v) => update({ name: v })} />
              <Range label="Nível" value={s.level} min={0} max={5} onChange={(v) => update({ level: v })} format={(v) => EDITOR_LEVELS[v] ?? String(v)} />
              <TextInput label="Observação" value={s.note} placeholder="ex.: Fluente, 5 anos" onChange={(v) => update({ note: v })} />
            </>
          )}
        />
        {!usesLevel && <p className="field-hint">O estilo atual não exibe o nível (mude em Estilo).</p>}
      </>
    );
  },
  Style: ({ block, setProps }) => {
    const p = block.props;
    return (
      <>
        <SectionStyleFields props={p} setProps={(x) => setProps(x)} />
        <FieldGroup title="Aparência">
          <Select<SkillsDisplay>
            label="Estilo"
            value={p.display}
            onChange={(v) => setProps({ display: v })}
            options={[
              { value: 'list', label: 'Lista simples' },
              { value: 'bars', label: 'Barras de nível' },
              { value: 'dots', label: 'Indicadores (pontos)' },
              { value: 'level-text', label: 'Nível por extenso' },
              { value: 'tags', label: 'Etiquetas' },
            ]}
          />
          {p.display !== 'tags' && (
            <Segmented
              label="Colunas"
              value={String(p.columns) as '1' | '2' | '3'}
              onChange={(v) => setProps({ columns: Number(v) as 1 | 2 | 3 })}
              options={[
                { value: '1', label: '1' },
                { value: '2', label: '2' },
                { value: '3', label: '3' },
              ]}
            />
          )}
          {p.display === 'list' && <Toggle label="Marcadores" checked={p.bullet} onChange={(v) => setProps({ bullet: v })} />}
          <Toggle label="Mostrar observação" checked={p.showNote} onChange={(v) => setProps({ showNote: v })} />
        </FieldGroup>
      </>
    );
  },
};

function SkillView({ item, props: p, levels }: { item: SkillItem; props: SkillsProps; levels: string[] }) {
  const note = p.showNote && item.note ? <span className="rb-skill-note">{item.note}</span> : null;
  switch (p.display) {
    case 'tags':
      return <li className="rb-tag">{item.name}</li>;
    case 'bars':
      return (
        <li className="rb-skill">
          <div className="rb-skill-head">
            <span className="rb-skill-name">{item.name}</span>
            {note}
          </div>
          <span className="rb-bar" aria-label={`${item.level} / 5`}>
            <span className="rb-bar-fill" style={{ width: `${(item.level / 5) * 100}%` }} />
          </span>
        </li>
      );
    case 'dots':
      return (
        <li className="rb-skill rb-skill--row">
          <span className="rb-skill-name">
            {item.name} {note}
          </span>
          <span className="rb-dots" aria-label={`${item.level} / 5`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <span key={n} className={cx('rb-dot', n <= item.level && 'is-on')} />
            ))}
          </span>
        </li>
      );
    case 'level-text':
      return (
        <li className="rb-skill rb-skill--row">
          <span className="rb-skill-name">{item.name}</span>
          <span className="rb-skill-level">{item.note || levels[item.level]}</span>
        </li>
      );
    default:
      return (
        <li className="rb-skill rb-skill--plain">
          <span className="rb-skill-name">{item.name}</span> {note}
        </li>
      );
  }
}
