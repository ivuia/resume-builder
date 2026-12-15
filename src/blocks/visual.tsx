import { AlignJustify, MoveVertical, SeparatorHorizontal, Shapes, Tag, Tags } from 'lucide-react';
import { FieldGroup, IconPicker, LinesInput, Range, Segmented, Select, TextArea, TextInput, Toggle } from '../editor/fields';
import { Icon } from '../ui/icons';
import { AlignField, Placeholder, SectionHeader, SectionStyleFields, SectionTitleField, cx, mdSection, sectionDefaults } from './shared';
import type { Align, BlockDefinition, SectionProps } from './types';

/* ------------------------------------------------------------------ */
/* Divider / decorative line                                           */
/* ------------------------------------------------------------------ */

interface DividerProps {
  style: 'solid' | 'dashed' | 'dotted' | 'double' | 'accent';
  thickness: number; // pt
  width: number; // %
  spacing: number; // mm above and below
  align: Align;
}

export const dividerBlock: BlockDefinition<Record<string, never>, DividerProps> = {
  type: 'divider',
  label: 'Divisor',
  icon: SeparatorHorizontal,
  role: 'decor',
  createData: () => ({}),
  defaultProps: { style: 'solid', thickness: 0.75, width: 100, spacing: 2, align: 'left' },
  Render: ({ block }) => {
    const p = block.props;
    return (
      <div className={cx('rb-divider-wrap', `rb-align-${p.align}`)} style={{ paddingBlock: `${p.spacing}mm` }}>
        <hr
          className={cx('rb-divider', `rb-divider--${p.style}`)}
          style={{ width: `${p.width}%`, borderTopWidth: p.style === 'double' ? `${p.thickness * 3}pt` : `${p.thickness}pt` }}
        />
      </div>
    );
  },
  Style: ({ block, setProps }) => {
    const p = block.props;
    return (
      <FieldGroup title="Aparência">
        <Select
          label="Estilo"
          value={p.style}
          onChange={(v) => setProps({ style: v })}
          options={[
            { value: 'solid', label: 'Linha contínua' },
            { value: 'dashed', label: 'Tracejada' },
            { value: 'dotted', label: 'Pontilhada' },
            { value: 'double', label: 'Dupla' },
            { value: 'accent', label: 'Destaque (cor de acento)' },
          ]}
        />
        <Range label="Espessura" value={p.thickness} min={0.25} max={4} step={0.25} onChange={(v) => setProps({ thickness: v }, 'thickness')} format={(v) => `${v} pt`} />
        <Range label="Largura" value={p.width} min={5} max={100} onChange={(v) => setProps({ width: v }, 'width')} format={(v) => `${v}%`} />
        <Range label="Espaçamento" value={p.spacing} min={0} max={10} step={0.5} onChange={(v) => setProps({ spacing: v }, 'spacing')} format={(v) => `${v} mm`} />
        <AlignField value={p.align} onChange={(v) => setProps({ align: v })} />
      </FieldGroup>
    );
  },
};

/* ------------------------------------------------------------------ */
/* Label                                                               */
/* ------------------------------------------------------------------ */

interface LabelData {
  text: string;
}
interface LabelProps {
  variant: 'heading' | 'eyebrow' | 'pill';
  showIcon: boolean;
  icon: string;
  align: Align;
}

export const labelBlock: BlockDefinition<LabelData, LabelProps> = {
  type: 'label',
  label: 'Rótulo',
  icon: Tag,
  role: 'decor',
  createData: () => ({ text: 'Rótulo' }),
  defaultProps: { variant: 'heading', showIcon: true, icon: 'star', align: 'left' },
  describe: (b) => b.data.text,
  toMarkdown: (b) => (b.data.text.trim() ? (b.props.variant === 'heading' ? `## ${b.data.text.trim()}` : `**${b.data.text.trim()}**`) : ''),
  Render: ({ block }) => {
    const p = block.props;
    if (p.variant === 'heading') {
      return (
        <div className={cx('rb-label-heading', `rb-align-${p.align}`)}>
          <SectionHeader title={block.data.text} props={{ showTitle: true, showIcon: p.showIcon, icon: p.icon }} />
        </div>
      );
    }
    return (
      <div className={cx('rb-label-wrap', `rb-align-${p.align}`)}>
        <span className={cx('rb-label', `rb-label--${p.variant}`)}>
          {p.showIcon && <Icon name={p.icon} />}
          {block.data.text}
        </span>
      </div>
    );
  },
  Content: ({ block, setData }) => <TextInput label="Texto" value={block.data.text} onChange={(v) => setData({ text: v }, 'text')} />,
  Style: ({ block, setProps }) => {
    const p = block.props;
    return (
      <FieldGroup title="Aparência">
        <Segmented
          label="Estilo"
          value={p.variant}
          onChange={(v) => setProps({ variant: v })}
          options={[
            { value: 'heading', label: 'Título de seção' },
            { value: 'eyebrow', label: 'Sobrescrito' },
            { value: 'pill', label: 'Pílula' },
          ]}
        />
        <Toggle label="Ícone" checked={p.showIcon} onChange={(v) => setProps({ showIcon: v })} />
        {p.showIcon && <IconPicker label="Ícone" value={p.icon} onChange={(v) => setProps({ icon: v })} />}
        <AlignField value={p.align} onChange={(v) => setProps({ align: v })} />
      </FieldGroup>
    );
  },
};

/* ------------------------------------------------------------------ */
/* Badges                                                              */
/* ------------------------------------------------------------------ */

interface BadgesData {
  title: string;
  items: string[];
}
interface BadgesProps extends SectionProps {
  variant: 'filled' | 'outline' | 'soft';
}

export const badgesBlock: BlockDefinition<BadgesData, BadgesProps> = {
  type: 'badges',
  label: 'Selos',
  icon: Tags,
  role: 'secondary',
  createData: () => ({ title: 'Interesses', items: [] }),
  defaultProps: { ...sectionDefaults('heart'), variant: 'soft' },
  describe: (b) => b.data.title,
  toMarkdown: (b) =>
    mdSection(
      b.props.showTitle ? b.data.title : '',
      b.data.items
        .filter((i) => i.trim())
        .map((i) => i.trim())
        .join(', '),
    ),
  Render: ({ block, ctx }) => {
    const items = block.data.items.filter((i) => i.trim());
    return (
      <section className="rb-section">
        <SectionHeader title={block.data.title} props={block.props} />
        {items.length === 0 ? (
          <Placeholder mode={ctx.mode} text="Adicione itens no painel à direita." />
        ) : (
          <ul className={cx('rb-badges', `rb-badges--${block.props.variant}`)}>
            {items.map((t, i) => (
              <li key={i} className="rb-badge">
                {t}
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  },
  Content: ({ block, setData }) => (
    <>
      <SectionTitleField value={block.data.title} onChange={(v) => setData({ title: v }, 'title')} />
      <LinesInput label="Itens" value={block.data.items} onChange={(v) => setData({ items: v }, 'items')} />
    </>
  ),
  Style: ({ block, setProps }) => (
    <>
      <SectionStyleFields props={block.props} setProps={(x) => setProps(x)} />
      <FieldGroup title="Aparência">
        <Segmented
          label="Estilo"
          value={block.props.variant}
          onChange={(v) => setProps({ variant: v })}
          options={[
            { value: 'filled', label: 'Sólido' },
            { value: 'soft', label: 'Suave' },
            { value: 'outline', label: 'Contorno' },
          ]}
        />
      </FieldGroup>
    </>
  ),
};

/* ------------------------------------------------------------------ */
/* Icon                                                                */
/* ------------------------------------------------------------------ */

interface IconProps {
  icon: string;
  size: number; // mm
  color: 'accent' | 'text' | 'muted';
  framed: boolean;
  align: Align;
}

export const iconBlock: BlockDefinition<Record<string, never>, IconProps> = {
  type: 'icon',
  label: 'Ícone',
  icon: Shapes,
  role: 'decor',
  createData: () => ({}),
  defaultProps: { icon: 'sparkles', size: 8, color: 'accent', framed: true, align: 'left' },
  describe: (b) => b.props.icon,
  Render: ({ block }) => {
    const p = block.props;
    return (
      <div className={cx('rb-icon-wrap', `rb-align-${p.align}`)}>
        <span className={cx('rb-icon', `rb-icon--${p.color}`, p.framed && 'rb-icon--framed')} style={{ width: `${p.size}mm`, height: `${p.size}mm` }}>
          <Icon name={p.icon} />
        </span>
      </div>
    );
  },
  Style: ({ block, setProps }) => {
    const p = block.props;
    return (
      <FieldGroup title="Aparência">
        <IconPicker label="Ícone" value={p.icon} onChange={(v) => setProps({ icon: v })} />
        <Range label="Tamanho" value={p.size} min={3} max={30} onChange={(v) => setProps({ size: v }, 'size')} format={(v) => `${v} mm`} />
        <Segmented
          label="Cor"
          value={p.color}
          onChange={(v) => setProps({ color: v })}
          options={[
            { value: 'accent', label: 'Acento' },
            { value: 'text', label: 'Texto' },
            { value: 'muted', label: 'Suave' },
          ]}
        />
        <Toggle label="Moldura circular" checked={p.framed} onChange={(v) => setProps({ framed: v })} />
        <AlignField value={p.align} onChange={(v) => setProps({ align: v })} />
      </FieldGroup>
    );
  },
};

/* ------------------------------------------------------------------ */
/* Free text                                                           */
/* ------------------------------------------------------------------ */

interface TextData {
  title: string;
  text: string;
}
interface TextProps extends SectionProps {
  align: Align;
}

export const textBlock: BlockDefinition<TextData, TextProps> = {
  type: 'text',
  label: 'Texto livre',
  icon: AlignJustify,
  role: 'primary',
  createData: () => ({ title: 'Seção', text: '' }),
  defaultProps: { ...sectionDefaults('sparkles'), align: 'left' },
  describe: (b) => b.data.title || b.data.text.slice(0, 30),
  toMarkdown: (b) => mdSection(b.props.showTitle ? b.data.title : '', b.data.text),
  Render: ({ block, ctx }) => (
    <section className="rb-section">
      <SectionHeader title={block.data.title} props={block.props} />
      <p className={cx('rb-text', `rb-align-${block.props.align}`)}>
        {block.data.text || <Placeholder mode={ctx.mode} text="Digite o texto no painel à direita." />}
      </p>
    </section>
  ),
  Content: ({ block, setData }) => (
    <>
      <SectionTitleField value={block.data.title} onChange={(v) => setData({ title: v }, 'title')} />
      <TextArea label="Texto" rows={8} value={block.data.text} onChange={(v) => setData({ text: v }, 'text')} />
    </>
  ),
  Style: ({ block, setProps }) => (
    <>
      <SectionStyleFields props={block.props} setProps={(x) => setProps(x)} />
      <FieldGroup title="Aparência">
        <AlignField value={block.props.align} onChange={(v) => setProps({ align: v })} />
      </FieldGroup>
    </>
  ),
};

/* ------------------------------------------------------------------ */
/* Spacer                                                              */
/* ------------------------------------------------------------------ */

export const spacerBlock: BlockDefinition<Record<string, never>, { height: number }> = {
  type: 'spacer',
  label: 'Espaço',
  icon: MoveVertical,
  role: 'decor',
  createData: () => ({}),
  defaultProps: { height: 6 },
  describe: (b) => `${b.props.height} mm`,
  Render: ({ block }) => <div className="rb-spacer" style={{ height: `${block.props.height}mm` }} />,
  Style: ({ block, setProps }) => (
    <FieldGroup title="Aparência">
      <Range label="Altura" value={block.props.height} min={1} max={60} onChange={(v) => setProps({ height: v }, 'height')} format={(v) => `${v} mm`} />
    </FieldGroup>
  ),
};
