import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Copy, Eye, EyeOff, GripVertical, Trash2 } from 'lucide-react';
import { IconSwap } from '../../ui/motion';
import { blockDisplay } from '../../blocks/library';
import { getBlockDefinition } from '../../blocks/registry';
import type { ID, ResumeDocument } from '../../core/schema';
import { getTemplate } from '../../templates/registry';
import { actions, useEditor } from '../store';

/**
 * Document structure: every page, every template region and its blocks.
 * Blocks can be dragged within a region, across regions and across pages.
 */

type Containers = Record<string, ID[]>;
const SEP = '::';
const containerId = (pageId: ID, regionId: string) => `${pageId}${SEP}${regionId}`;
const parseContainer = (id: string) => {
  const [pageId, regionId] = id.split(SEP) as [string, string];
  return { pageId, regionId };
};

function toContainers(doc: ResumeDocument): Containers {
  const template = getTemplate(doc.templateId);
  const out: Containers = {};
  for (const page of doc.pages) {
    for (const r of template.regions) out[containerId(page.id, r.id)] = [...(page.regions[r.id] ?? [])];
  }
  return out;
}

export function OutlinePanel() {
  const doc = useEditor((s) => s.doc)!;
  const selectedId = useEditor((s) => s.selectedBlockId);
  const template = getTemplate(doc.templateId);
  const [dragging, setDragging] = useState<{ id: ID; containers: Containers } | null>(null);
  const containers = dragging?.containers ?? toContainers(doc);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const findContainer = (id: string, c: Containers) => (id in c ? id : Object.keys(c).find((k) => c[k]!.includes(id)));

  const onDragStart = (e: DragStartEvent) => setDragging({ id: String(e.active.id), containers: toContainers(doc) });

  // Moves the item between containers while hovering, for live feedback.
  const onDragOver = (e: DragOverEvent) => {
    if (!dragging || !e.over) return;
    const c = dragging.containers;
    const from = findContainer(String(e.active.id), c);
    const to = findContainer(String(e.over.id), c);
    if (!from || !to || from === to) return;
    const target = c[to]!;
    const overIndex = target.indexOf(String(e.over.id));
    const next = { ...c, [from]: c[from]!.filter((x) => x !== e.active.id) };
    const index = overIndex >= 0 ? overIndex : target.length;
    next[to] = [...target.slice(0, index), String(e.active.id), ...target.slice(index)];
    setDragging({ ...dragging, containers: next });
  };

  const onDragEnd = (e: DragEndEvent) => {
    const state = dragging;
    setDragging(null);
    if (!state || !e.over) return;
    const id = String(e.active.id);
    const c = state.containers;
    const to = findContainer(String(e.over.id), c);
    if (!to) return;
    // Same semantics as arrayMove: the item ends up at the hovered item's index;
    // dropping on the region itself appends (moveBlock clamps the index).
    const overIndex = c[to]!.indexOf(String(e.over.id));
    const index = overIndex >= 0 ? overIndex : Infinity;
    actions.moveBlock(id, parseContainer(to), index);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDragging(null)}
    >
      <div className="outline-tree">
        <p className="muted small">Arraste para reordenar ou mover entre áreas e páginas. Também dá para arrastar direto na página.</p>
        {doc.pages.map((page, pi) => (
          <section key={page.id} className="outline-page">
            <h4 className="outline-page-title">Página {pi + 1}</h4>
            {template.regions.map((region) => {
              const cid = containerId(page.id, region.id);
              return (
                <OutlineRegion key={cid} id={cid} label={region.label} ids={containers[cid] ?? []} doc={doc} selectedId={selectedId} />
              );
            })}
          </section>
        ))}
      </div>
      <DragOverlay>{dragging ? <OutlineItemView doc={doc} id={dragging.id} overlay /> : null}</DragOverlay>
    </DndContext>
  );
}

function OutlineRegion({ id, label, ids, doc, selectedId }: { id: string; label: string; ids: ID[]; doc: ResumeDocument; selectedId: ID | null }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const at = parseContainer(id);
  return (
    <div className={'outline-region' + (isOver ? ' is-over' : '')}>
      <button type="button" className="outline-region-title" onClick={() => useEditor.getState().setActiveRegion(at)}>
        {label}
      </button>
      <SortableContext id={id} items={ids} strategy={verticalListSortingStrategy}>
        <ul ref={setNodeRef} className="outline-list">
          {ids.length === 0 && <li className="outline-empty">Solte componentes aqui</li>}
          {ids.map((bid) => (
            <SortableOutlineItem key={bid} id={bid} doc={doc} selected={bid === selectedId} />
          ))}
        </ul>
      </SortableContext>
    </div>
  );
}

function SortableOutlineItem({ id, doc, selected }: { id: ID; doc: ResumeDocument; selected: boolean }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  const hidden = !!doc.blocks[id]?.layout?.hidden;
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition, opacity: isDragging ? 0.35 : 1 }}
      className={'outline-item' + (selected ? ' is-selected' : '') + (hidden ? ' is-hidden' : '')}
    >
      <button type="button" ref={setActivatorNodeRef} className="icon-btn drag-handle" aria-label="Arrastar" {...attributes} {...listeners}>
        <GripVertical size={14} />
      </button>
      <OutlineItemView doc={doc} id={id} onClick={() => useEditor.getState().select(id)} />
      <button
        type="button"
        className={'icon-btn' + (hidden ? ' is-on' : '')}
        onClick={() => actions.updateBlockLayout(id, { hidden: !hidden })}
        aria-label={hidden ? 'Mostrar no currículo' : 'Ocultar do currículo'}
        title={hidden ? 'Oculto — clique para mostrar' : 'Ocultar do currículo'}
      >
        <IconSwap on={hidden} a={<Eye size={13} />} b={<EyeOff size={13} />} />
      </button>
      <button type="button" className="icon-btn" onClick={() => actions.duplicateBlock(id)} aria-label="Duplicar" title="Duplicar">
        <Copy size={13} />
      </button>
      <button type="button" className="icon-btn danger" onClick={() => actions.removeBlock(id)} aria-label="Remover" title="Remover">
        <Trash2 size={13} />
      </button>
    </li>
  );
}

function OutlineItemView({ doc, id, onClick, overlay }: { doc: ResumeDocument; id: ID; onClick?: () => void; overlay?: boolean }) {
  const block = doc.blocks[id];
  if (!block) return null;
  const def = getBlockDefinition(block.type);
  const { label, icon: Icon } = blockDisplay(block);
  const desc = def?.describe?.(block as never, doc);
  return (
    <button type="button" className={'outline-item-main' + (overlay ? ' is-overlay' : '')} onClick={onClick}>
      {Icon && <Icon size={14} />}
      <span className="outline-item-label">{label}</span>
      {desc && <span className="outline-item-desc">{desc}</span>}
    </button>
  );
}
