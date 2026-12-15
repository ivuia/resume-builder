import { AlignCenter, AlignLeft, AlignRight } from 'lucide-react';
import { FieldGroup, IconPicker, Segmented, TextInput, Toggle } from '../editor/fields';
import { Icon } from '../ui/icons';
import type { Align, SectionProps } from './types';

export function SectionHeader({ title, props }: { title: string; props: SectionProps }) {
  if (!props.showTitle || !title) return null;
  return (
    <header className="rb-section-head">
      {props.showIcon && (
        <span className="rb-section-icon">
          <Icon name={props.icon} />
        </span>
      )}
      <h2 className="rb-section-title">{title}</h2>
      <span className="rb-section-rule" aria-hidden="true" />
    </header>
  );
}

export function sectionDefaults(icon: string): SectionProps {
  return { showTitle: true, showIcon: true, icon };
}

export function SectionFields({
  title,
  props,
  setTitle,
  setProps,
}: {
  title: string;
  props: SectionProps;
  setTitle: (v: string) => void;
  setProps: (p: Partial<SectionProps>) => void;
}) {
  return (
    <FieldGroup title="Cabeçalho da seção">
      <TextInput label="Título" value={title} onChange={setTitle} />
      <Toggle label="Mostrar título" checked={props.showTitle} onChange={(v) => setProps({ showTitle: v })} />
      <Toggle label="Mostrar ícone" checked={props.showIcon} onChange={(v) => setProps({ showIcon: v })} />
      {props.showIcon && <IconPicker label="Ícone" value={props.icon} onChange={(v) => setProps({ icon: v })} />}
    </FieldGroup>
  );
}

export function AlignField({ value, onChange }: { value: Align; onChange: (v: Align) => void }) {
  return (
    <Segmented
      label="Alinhamento"
      value={value}
      onChange={onChange}
      options={[
        { value: 'left', label: 'Esquerda', icon: <AlignLeft size={14} /> },
        { value: 'center', label: 'Centro', icon: <AlignCenter size={14} /> },
        { value: 'right', label: 'Direita', icon: <AlignRight size={14} /> },
      ]}
    />
  );
}

export function formatRange(start: string, end: string): string {
  const s = start.trim();
  const e = end.trim();
  if (s && e) return `${s} – ${e}`;
  return s || e;
}

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

/** Placeholder text shown only while editing, never printed. */
export function Placeholder({ mode, text }: { mode: string; text: string }) {
  return mode === 'edit' ? <span className="rb-placeholder">{text}</span> : null;
}
