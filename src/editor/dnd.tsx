import type { ReactNode } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { create } from 'zustand';
import { blockDisplay, LIBRARY } from '../blocks/library';
import type { ID } from '../core/schema';
import type { DndBinding, RegionRef } from '../engine/DocumentRenderer';
import { actions, useEditor } from './store';

/**
 * Drag and drop directly on the page preview.
 *
 * Blocks on the canvas are draggable; template regions are drop targets.
 * Library items can also be dragged onto the page. The insertion point is
 * computed from the rendered blocks' positions, and shown as a line on the
 * neighbouring block (CSS classes), never by moving the real blocks: the
 * canvas is scaled with CSS zoom, which breaks transform-based previews.
 */

type DragSource = { kind: 'block'; blockId: ID } | { kind: 'lib'; itemId: string };

interface DropTarget {
  at: RegionRef;
  /** Index in the region's visible block list where the item is inserted. */
  visibleIndex: number;
  visibleIds: ID[];
}

interface DndState {
  source: DragSource | null;
  target: DropTarget | null;
}

const useDnd = create<DndState>(() => ({ source: null, target: null }));

const regionKey = (at: RegionRef) => `region:${at.pageId}::${at.regionId}`;

/** Prefer the innermost region under the pointer. */
const collision: CollisionDetection = (args) => pointerWithin(args).filter((c) => String(c.id).startsWith('region:'));

/**
 * Real pointer position, read from pointer events while a drag is active.
 * (dnd-kit's activator + delta also counts scroll adjustments, which drifts
 * from the pointer when the canvas or a panel scrolls during the drag.)
 */
let lastPointer: { x: number; y: number } | null = null;
const trackPointer = (e: PointerEvent) => (lastPointer = { x: e.clientX, y: e.clientY });

function pointerPosition(e: DragMoveEvent | DragEndEvent) {
  if (lastPointer) return lastPointer;
  const ev = e.activatorEvent as PointerEvent | MouseEvent | TouchEvent;
  const start = 'touches' in ev ? ev.touches[0] : ev;
  return { x: (start?.clientX ?? 0) + e.delta.x, y: (start?.clientY ?? 0) + e.delta.y };
}

function stopTracking() {
  window.removeEventListener('pointermove', trackPointer, true);
  lastPointer = null;
}

/** Finds the insertion point in a region from the pointer's vertical position. */
function computeTarget(at: RegionRef, y: number): DropTarget | null {
  const region = document.querySelector<HTMLElement>(
    `.canvas [data-page-id="${CSS.escape(at.pageId)}"] .rb-region[data-region="${CSS.escape(at.regionId)}"]`,
  );
  if (!region) return null;
  const blocks = Array.from(region.querySelectorAll<HTMLElement>(':scope > .rb-block'));
  const visibleIds = blocks.map((b) => b.dataset.blockId!);
  let visibleIndex = blocks.length;
  for (let i = 0; i < blocks.length; i++) {
    const r = blocks[i]!.getBoundingClientRect();
    if (y < r.top + r.height / 2) {
      visibleIndex = i;
      break;
    }
  }
  return { at, visibleIndex, visibleIds };
}

/** Converts a visible insertion point into an index in the document's list (which may contain hidden blocks). */
function documentIndex(target: DropTarget): number {
  const doc = useEditor.getState().doc!;
  const page = doc.pages.find((p) => p.id === target.at.pageId);
  const list = page?.regions[target.at.regionId] ?? [];
  const before = target.visibleIds[target.visibleIndex];
  if (before) return Math.max(0, list.indexOf(before));
  const last = target.visibleIds[target.visibleIds.length - 1];
  return last ? list.indexOf(last) + 1 : list.length;
}

function sameRegion(a: RegionRef, b: RegionRef) {
  return a.pageId === b.pageId && a.regionId === b.regionId;
}

function sameTarget(a: DropTarget | null, b: DropTarget | null) {
  return (
    a === b ||
    (!!a && !!b && a.at.pageId === b.at.pageId && a.at.regionId === b.at.regionId && a.visibleIndex === b.visibleIndex)
  );
}

export function EditorDndProvider({ children }: { children: ReactNode }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const onDragStart = (e: DragStartEvent) => {
    const data = e.active.data.current as DragSource | undefined;
    lastPointer = null;
    window.addEventListener('pointermove', trackPointer, true);
    if (data) useDnd.setState({ source: data, target: null });
  };

  const onDragMove = (e: DragMoveEvent) => {
    const at = e.over?.data.current?.at as RegionRef | undefined;
    const next = at ? computeTarget(at, pointerPosition(e).y) : null;
    if (!sameTarget(useDnd.getState().target, next)) useDnd.setState({ target: next });
  };

  const onDragEnd = (e: DragEndEvent) => {
    const { source, target: shown } = useDnd.getState();
    const at = e.over?.data.current?.at as RegionRef | undefined;
    // Drop exactly where the insertion line was shown; recompute only if none was.
    const target = at ? (shown && sameRegion(shown.at, at) ? shown : computeTarget(at, pointerPosition(e).y)) : null;
    stopTracking();
    useDnd.setState({ source: null, target: null });
    if (!source || !target) return;
    let index = documentIndex(target);

    if (source.kind === 'lib') {
      const item = LIBRARY.find((i) => i.id === source.itemId);
      if (item) actions.addFromLibrary(item, { at: target.at, index });
      return;
    }
    // moveBlock takes the final index, after the block left its old position.
    const doc = useEditor.getState().doc!;
    const page = doc.pages.find((p) => p.id === target.at.pageId);
    const from = page?.regions[target.at.regionId]?.indexOf(source.blockId) ?? -1;
    if (from >= 0 && from < index) index -= 1;
    actions.moveBlock(source.blockId, target.at, index);
    useEditor.getState().select(source.blockId);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragEnd={onDragEnd}
      onDragCancel={() => {
        stopTracking();
        useDnd.setState({ source: null, target: null });
      }}
    >
      {children}
      <DragOverlay dropAnimation={null}>
        <DragChip />
      </DragOverlay>
    </DndContext>
  );
}

function DragChip() {
  const source = useDnd((s) => s.source);
  const doc = useEditor((s) => s.doc);
  if (!source) return null;
  let label = '';
  let Icon: React.ComponentType<{ size?: number }> | undefined;
  if (source.kind === 'lib') {
    const item = LIBRARY.find((i) => i.id === source.itemId);
    label = item?.label ?? '';
    Icon = item?.icon;
  } else {
    const block = doc?.blocks[source.blockId];
    if (block) ({ label, icon: Icon } = blockDisplay(block));
  }
  return (
    <div className="drag-chip">
      {Icon && <Icon size={14} />} {label}
    </div>
  );
}

/* ---------- Hooks used by the canvas bridge (stable functions) ---------- */

export function useCanvasBlockDnd(blockId: ID, at: RegionRef): DndBinding {
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({
    id: `block:${blockId}`,
    data: { kind: 'block', blockId } satisfies DragSource,
  });
  const indicator = useDnd((s) => {
    const t = s.target;
    if (!t || !s.source || t.at.pageId !== at.pageId || t.at.regionId !== at.regionId) return '';
    const i = t.visibleIds.indexOf(blockId);
    if (i === t.visibleIndex) return ' is-drop-before';
    if (i === t.visibleIds.length - 1 && t.visibleIndex === t.visibleIds.length) return ' is-drop-after';
    return '';
  });
  // Keyboard users keep Alt+↑/↓; tab stops on every block would be noise.
  const { tabIndex: _tab, role: _role, ...a11y } = attributes;
  return {
    ref: setNodeRef,
    props: { ...a11y, ...listeners },
    className: `is-draggable${isDragging ? ' is-dragging' : ''}${indicator}`,
  };
}

export function useCanvasRegionDnd(at: RegionRef): DndBinding {
  const { setNodeRef } = useDroppable({ id: regionKey(at), data: { at } });
  const state = useDnd((s) => {
    const t = s.target;
    if (!t || !s.source || t.at.pageId !== at.pageId || t.at.regionId !== at.regionId) return '';
    return t.visibleIds.length === 0 ? ' is-drop-region is-drop-empty' : ' is-drop-region';
  });
  return { ref: setNodeRef, className: state };
}

/** Makes a library item draggable onto the page; a plain click still adds it. */
export function useLibraryDrag(itemId: string) {
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({
    id: `lib:${itemId}`,
    data: { kind: 'lib', itemId } satisfies DragSource,
  });
  return { ref: setNodeRef, props: { ...attributes, ...listeners }, isDragging };
}

export function useIsDragging() {
  return useDnd((s) => !!s.source);
}

