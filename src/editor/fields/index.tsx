import { useId, useState, type ReactNode } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { restrictToVerticalAxis } from './modifiers';
import { ChevronDown, ChevronRight, Copy, GripVertical, Plus, Trash2 } from 'lucide-react';
import { ICON_NAMES, Icon } from '../../ui/icons';
import { SlidingPill } from '../../ui/motion';

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

/** Open/closed state of each section title, kept across selections for the session. */
const groupState = new Map<string, boolean>();

/** A collapsible inspector section. Its open state is remembered by title. */
export function FieldGroup({ title, children, defaultOpen = true }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(() => groupState.get(title) ?? defaultOpen);
  const bodyId = useId();
  return (
    <section className={'field-group' + (open ? ' is-open' : '')}>
      <h4 className="field-group-title">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => {
            groupState.set(title, !open);
            setOpen(!open);
          }}
        >
          <span>{title}</span>
          <ChevronDown size={14} className="field-group-chevron" />
        </button>
      </h4>
      <div className="t-acc-panel" id={bodyId} inert={!open}>
        <div className="t-acc-panel-inner">
          <div className="field-group-body">{children}</div>
        </div>
      </div>
    </section>
  );
}

export function TextInput({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <Field label={label}>
      <input
        className="input"
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

export function TextArea({
  label,
  value,
  onChange,
  placeholder,
  rows = 4,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
  hint?: string;
}) {
  return (
    <Field label={label} hint={hint}>
      <textarea
        className="input textarea"
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

export interface Option<T extends string | number> {
  value: T;
  label: string;
}

export function Select<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (v: T) => void;
}) {
  return (
    <Field label={label}>
      <select
        className="input"
        value={String(value)}
        onChange={(e) => {
          const opt = options.find((o) => String(o.value) === e.target.value);
          if (opt) onChange(opt.value);
        }}
      >
        {options.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: (Option<T> & { icon?: ReactNode })[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div className="segmented" role="radiogroup" aria-label={label}>
        <SlidingPill />
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={o.value === value}
            className={'segmented-item' + (o.value === value ? ' is-active' : '')}
            onClick={() => onChange(o.value)}
            title={o.label}
          >
            {o.icon ?? o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  // The bounce only plays after a real interaction, never on mount.
  const [touched, setTouched] = useState(false);
  return (
    <label className={'toggle' + (touched ? ' is-init' : '')}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => {
          setTouched(true);
          onChange(e.target.checked);
        }}
      />
      <span className="toggle-track" aria-hidden="true">
        <span className="toggle-thumb" />
      </span>
      <span>{label}</span>
    </label>
  );
}

export function Range({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return (
    <label className="field range">
      <span className="range-head">
        <span className="field-label">{label}</span>
        <output>{format ? format(value) : value}</output>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ '--p': `${Math.max(0, Math.min(100, pct))}%` } as React.CSSProperties}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

export function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field label={label}>
      <div className="color-input">
        <input type="color" value={toHex(value)} onChange={(e) => onChange(e.target.value)} />
        <input className="input" value={value} onChange={(e) => onChange(e.target.value)} spellCheck={false} />
      </div>
    </Field>
  );
}

function toHex(value: string): string {
  return /^#[0-9a-f]{6}$/i.test(value) ? value : '#000000';
}

export function IconPicker({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="field">
      <span className="field-label" id={id}>
        {label}
      </span>
      <button type="button" className="icon-picker-trigger" aria-labelledby={id} onClick={() => setOpen((o) => !o)}>
        <Icon name={value} size={16} />
        <span>{value}</span>
        <ChevronDown size={14} />
      </button>
      {open && (
        <div className="icon-picker-grid" role="listbox" aria-labelledby={id}>
          {ICON_NAMES.map((name) => (
            <button
              key={name}
              type="button"
              role="option"
              aria-selected={name === value}
              className={'icon-picker-item' + (name === value ? ' is-active' : '')}
              title={name}
              onClick={() => {
                onChange(name);
                setOpen(false);
              }}
            >
              <Icon name={name} size={16} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sortable list editor                                                */
/* ------------------------------------------------------------------ */

export function SortableList<T extends { id: string }>({
  items,
  onChange,
  renderItem,
  itemTitle,
  createItem,
  addLabel,
  defaultOpen = false,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  renderItem: (item: T, update: (patch: Partial<T>) => void) => ReactNode;
  itemTitle: (item: T) => string;
  createItem: () => T;
  addLabel: string;
  defaultOpen?: boolean;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set(defaultOpen ? items.map((i) => i.id) : []));

  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = items.findIndex((i) => i.id === e.active.id);
    const to = items.findIndex((i) => i.id === e.over!.id);
    if (from < 0 || to < 0) return;
    onChange(arrayMove(items, from, to));
  };

  const toggle = (id: string) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="sortable-list">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd} modifiers={[restrictToVerticalAxis]}>
        <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
          {items.map((item, index) => (
            <SortableRow
              key={item.id}
              id={item.id}
              title={itemTitle(item) || `Item ${index + 1}`}
              open={openIds.has(item.id)}
              onToggle={() => toggle(item.id)}
              onRemove={() => onChange(items.filter((i) => i.id !== item.id))}
              onDuplicate={() => {
                const copy = { ...structuredClone(item), id: createItem().id };
                const next = items.slice();
                next.splice(index + 1, 0, copy);
                onChange(next);
              }}
            >
              {renderItem(item, (patch) => onChange(items.map((i) => (i.id === item.id ? { ...i, ...patch } : i))))}
            </SortableRow>
          ))}
        </SortableContext>
      </DndContext>
      <button
        type="button"
        className="btn btn-ghost btn-block"
        onClick={() => {
          const item = createItem();
          onChange([...items, item]);
          setOpenIds((prev) => new Set(prev).add(item.id));
        }}
      >
        <Plus size={14} /> {addLabel}
      </button>
    </div>
  );
}

function SortableRow({
  id,
  title,
  open,
  onToggle,
  onRemove,
  onDuplicate,
  children,
}: {
  id: string;
  title: string;
  open: boolean;
  onToggle: () => void;
  onRemove: () => void;
  onDuplicate: () => void;
  children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      className={'sortable-row' + (open ? ' is-open' : '') + (isDragging ? ' is-dragging' : '')}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <div className="sortable-row-head">
        <button
          type="button"
          className="icon-btn drag-handle"
          ref={setActivatorNodeRef}
          aria-label="Arrastar para reordenar"
          {...attributes}
          {...listeners}
        >
          <GripVertical size={14} />
        </button>
        <button type="button" className="sortable-row-title" onClick={onToggle} aria-expanded={open}>
          <ChevronRight size={14} className="sortable-row-chevron" />
          <span>{title}</span>
        </button>
        <button type="button" className="icon-btn" onClick={onDuplicate} title="Duplicar" aria-label="Duplicar">
          <Copy size={14} />
        </button>
        <button type="button" className="icon-btn danger" onClick={onRemove} title="Remover" aria-label="Remover">
          <Trash2 size={14} />
        </button>
      </div>
      <div className="t-acc-panel" inert={!open}>
        <div className="t-acc-panel-inner">
          <div className="sortable-row-body">{children}</div>
        </div>
      </div>
    </div>
  );
}

/** Edits a list of short strings (e.g. bullet points) one per line. */
export function LinesInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}) {
  return (
    <TextArea
      label={label}
      value={value.join('\n')}
      rows={Math.max(3, value.length + 1)}
      placeholder={placeholder}
      hint="Um item por linha."
      onChange={(v) => onChange(v.split('\n'))}
    />
  );
}
