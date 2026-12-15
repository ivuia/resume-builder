import { useRef } from 'react';
import { CircleUser, Heading1, ImageUp, Text, Trash2, Type } from 'lucide-react';
import { FieldGroup, Range, Segmented, TextArea, TextInput, Toggle } from '../editor/fields';
import { saveImageAsset, useAssetUrl } from '../persistence/assets';
import { AlignField, Placeholder, SectionHeader, SectionStyleFields, SectionTitleField, cx, mdSection, sectionDefaults } from './shared';
import type { Align, BlockDefinition, SectionProps } from './types';

/* ------------------------------------------------------------------ */
/* Profile picture                                                     */
/* ------------------------------------------------------------------ */

interface PictureProps {
  size: number; // mm
  shape: 'circle' | 'rounded' | 'square';
  ring: boolean;
  align: Align;
}

export const profilePicture: BlockDefinition<Record<string, never>, PictureProps> = {
  type: 'profile-picture',
  label: 'Foto de perfil',
  icon: CircleUser,
  role: 'photo',
  createData: () => ({}),
  defaultProps: { size: 38, shape: 'circle', ring: true, align: 'center' },
  Render: ({ block, ctx }) => {
    const url = useAssetUrl(ctx.doc.profile.photoAssetId);
    const { size, shape, ring, align } = block.props;
    const initials = ctx.doc.profile.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]!.toUpperCase())
      .join('');
    return (
      <div className={cx('rb-photo-wrap', `rb-align-${align}`)}>
        <div
          className={cx('rb-photo', `rb-photo--${shape}`, ring && 'rb-photo--ring')}
          style={{ width: `${size}mm`, height: `${size}mm` }}
        >
          {url ? <img src={url} alt={ctx.doc.profile.name} /> : <span className="rb-photo-initials">{initials || '?'}</span>}
        </div>
      </div>
    );
  },
  Content: ({ doc, setProfile }) => {
    const input = useRef<HTMLInputElement>(null);
    const url = useAssetUrl(doc.profile.photoAssetId);
    return (
      <FieldGroup title="Imagem">
        <div className="photo-field">
          <div className="photo-field-preview">{url ? <img src={url} alt="" /> : <CircleUser size={32} />}</div>
          <div className="photo-field-actions">
            <button type="button" className="btn btn-secondary" onClick={() => input.current?.click()}>
              <ImageUp size={14} /> {url ? 'Trocar foto' : 'Enviar foto'}
            </button>
            {url && (
              <button type="button" className="btn btn-ghost danger" onClick={() => setProfile({ photoAssetId: null })}>
                <Trash2 size={14} /> Remover
              </button>
            )}
          </div>
          <input
            ref={input}
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              const id = await saveImageAsset(file);
              setProfile({ photoAssetId: id });
            }}
          />
        </div>
        <p className="field-hint">A imagem fica salva apenas neste navegador.</p>
      </FieldGroup>
    );
  },
  Style: ({ block, setProps }) => {
    const p = block.props;
    return (
      <FieldGroup title="Aparência">
        <Range label="Tamanho" value={p.size} min={16} max={70} onChange={(v) => setProps({ size: v }, 'size')} format={(v) => `${v} mm`} />
        <Segmented
          label="Formato"
          value={p.shape}
          onChange={(v) => setProps({ shape: v })}
          options={[
            { value: 'circle', label: 'Círculo' },
            { value: 'rounded', label: 'Arredondado' },
            { value: 'square', label: 'Quadrado' },
          ]}
        />
        <Toggle label="Contorno" checked={p.ring} onChange={(v) => setProps({ ring: v })} />
        <AlignField value={p.align} onChange={(v) => setProps({ align: v })} />
      </FieldGroup>
    );
  },
};

/* ------------------------------------------------------------------ */
/* Name                                                                */
/* ------------------------------------------------------------------ */

interface NameProps {
  size: 's' | 'm' | 'l' | 'xl';
  align: Align;
  uppercase: boolean;
  splitLines: boolean;
}

export const nameBlock: BlockDefinition<Record<string, never>, NameProps> = {
  type: 'name',
  label: 'Nome',
  icon: Heading1,
  role: 'identity',
  createData: () => ({}),
  defaultProps: { size: 'l', align: 'left', uppercase: false, splitLines: false },
  describe: (_b, doc) => doc.profile.name,
  toMarkdown: (_b, doc) => (doc.profile.name ? `# ${doc.profile.name}` : ''),
  Render: ({ block, ctx }) => {
    const { size, align, uppercase, splitLines } = block.props;
    const name = ctx.doc.profile.name;
    const parts = splitLines ? splitName(name) : [name];
    return (
      <h1 className={cx('rb-name', `rb-name--${size}`, `rb-align-${align}`, uppercase && 'rb-upper')}>
        {name ? (
          parts.map((part, i) => (
            <span key={i} className={cx('rb-name-part', i > 0 && 'rb-name-part--last')}>
              {part}
            </span>
          ))
        ) : (
          <Placeholder mode={ctx.mode} text="Seu nome" />
        )}
      </h1>
    );
  },
  Content: ({ doc, setProfile }) => (
    <TextInput label="Nome completo" value={doc.profile.name} onChange={(v) => setProfile({ name: v }, 'profile.name')} />
  ),
  Style: ({ block, setProps }) => {
    const p = block.props;
    return (
      <FieldGroup title="Aparência">
        <Segmented
          label="Tamanho"
          value={p.size}
          onChange={(v) => setProps({ size: v })}
          options={[
            { value: 's', label: 'P' },
            { value: 'm', label: 'M' },
            { value: 'l', label: 'G' },
            { value: 'xl', label: 'GG' },
          ]}
        />
        <AlignField value={p.align} onChange={(v) => setProps({ align: v })} />
        <Toggle label="Caixa alta" checked={p.uppercase} onChange={(v) => setProps({ uppercase: v })} />
        <Toggle label="Sobrenome em outra linha" checked={p.splitLines} onChange={(v) => setProps({ splitLines: v })} />
      </FieldGroup>
    );
  },
};

function splitName(name: string): string[] {
  const words = name.trim().split(/\s+/);
  if (words.length < 2) return [name];
  return [words.slice(0, -1).join(' '), words[words.length - 1]!];
}

/* ------------------------------------------------------------------ */
/* Professional title                                                  */
/* ------------------------------------------------------------------ */

interface HeadlineProps {
  align: Align;
  uppercase: boolean;
}

export const headlineBlock: BlockDefinition<Record<string, never>, HeadlineProps> = {
  type: 'headline',
  label: 'Título profissional',
  icon: Type,
  role: 'identity',
  createData: () => ({}),
  defaultProps: { align: 'left', uppercase: true },
  describe: (_b, doc) => doc.profile.title,
  toMarkdown: (_b, doc) => (doc.profile.title ? `**${doc.profile.title}**` : ''),
  Render: ({ block, ctx }) => (
    <p className={cx('rb-headline', `rb-align-${block.props.align}`, block.props.uppercase && 'rb-upper')}>
      {ctx.doc.profile.title || <Placeholder mode={ctx.mode} text="Título profissional" />}
    </p>
  ),
  Content: ({ doc, setProfile }) => (
    <TextInput label="Título profissional" value={doc.profile.title} onChange={(v) => setProfile({ title: v }, 'profile.title')} />
  ),
  Style: ({ block, setProps }) => (
    <FieldGroup title="Aparência">
      <AlignField value={block.props.align} onChange={(v) => setProps({ align: v })} />
      <Toggle label="Caixa alta" checked={block.props.uppercase} onChange={(v) => setProps({ uppercase: v })} />
    </FieldGroup>
  ),
};

/* ------------------------------------------------------------------ */
/* Personal description                                                */
/* ------------------------------------------------------------------ */

interface SummaryData {
  title: string;
}
interface SummaryProps extends SectionProps {
  align: Align;
}

export const summaryBlock: BlockDefinition<SummaryData, SummaryProps> = {
  type: 'summary',
  label: 'Descrição pessoal',
  icon: Text,
  role: 'summary',
  createData: () => ({ title: 'Sobre mim' }),
  defaultProps: { ...sectionDefaults('user'), align: 'left' },
  describe: (b) => b.data.title,
  toMarkdown: (b, doc) => mdSection(b.props.showTitle ? b.data.title : '', doc.profile.summary),
  Render: ({ block, ctx }) => (
    <section className="rb-section rb-summary">
      <SectionHeader title={block.data.title} props={block.props} />
      <p className={cx('rb-text', `rb-align-${block.props.align}`)}>
        {ctx.doc.profile.summary || <Placeholder mode={ctx.mode} text="Escreva um breve resumo sobre você." />}
      </p>
    </section>
  ),
  Content: ({ block, doc, setData, setProfile }) => (
    <>
      <SectionTitleField value={block.data.title} onChange={(v) => setData({ title: v }, 'title')} />
      <TextArea label="Descrição" rows={8} value={doc.profile.summary} onChange={(v) => setProfile({ summary: v }, 'profile.summary')} />
    </>
  ),
  Style: ({ block, setProps }) => (
    <>
      <SectionStyleFields props={block.props} setProps={(p) => setProps(p)} />
      <FieldGroup title="Aparência">
        <AlignField value={block.props.align} onChange={(v) => setProps({ align: v })} />
      </FieldGroup>
    </>
  ),
};
