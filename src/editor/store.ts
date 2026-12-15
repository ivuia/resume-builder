import { create } from 'zustand';
import type { LibraryItem } from '../blocks/library';
import { blockRole } from '../blocks/registry';
import type { Block, BlockLayout, ID, Profile, ResumeDocument, Theme } from '../core/schema';
import { translateDocument, type Locale } from '../i18n/document';
import { createId } from '../core/ids';
import type { RegionRef } from '../engine/DocumentRenderer';
import { instantiate } from '../engine/instantiate';
import { applyTemplatePresets, createPage, findBlockLocation, remapPages } from '../engine/layout';
import { getTemplate } from '../templates/registry';

/**
 * Editor state. The document held here is the same object the renderer
 * draws, so the canvas, the inspector and the outline can never diverge.
 * Every change goes through `commit`, which records undo history.
 */

const HISTORY_LIMIT = 150;
const clampZoom = (z: number) => Math.min(2, Math.max(0.3, Math.round(z * 100) / 100));
const COALESCE_MS = 1200;

export type LeftTab = 'library' | 'outline' | 'templates' | 'theme';

interface EditorState {
  doc: ResumeDocument | null;
  past: ResumeDocument[];
  future: ResumeDocument[];
  lastKey: string | null;
  lastTime: number;

  selectedBlockId: ID | null;
  /** Region explicitly chosen by the user as the target for new components. */
  activeRegion: RegionRef | null;
  overflow: Record<ID, Record<string, ID[]>>;
  zoom: number;
  /** 'fit' keeps the page filling the canvas as the window and panels change. */
  zoomMode: 'fit' | 'manual';
  leftTab: LeftTab;
  leftCollapsed: boolean;
  rightCollapsed: boolean;

  load: (doc: ResumeDocument) => void;
  unload: () => void;
  commit: (mutate: (draft: ResumeDocument) => void, key?: string) => void;
  undo: () => void;
  redo: () => void;

  /** Selecting a block clears the explicit insertion target. */
  select: (blockId: ID | null) => void;
  setActiveRegion: (at: RegionRef | null) => void;
  /** Manual zoom (switches off automatic fitting). */
  setZoom: (zoom: number) => void;
  setFitZoom: (zoom: number) => void;
  setLeftTab: (tab: LeftTab) => void;
  /** Rail click: opens the tool's panel, or closes it when it is already open. */
  toggleTool: (tab: LeftTab) => void;
  reportOverflow: (pageId: ID, overflow: Record<string, ID[]>) => void;
}

export const useEditor = create<EditorState>()((set, get) => ({
  doc: null,
  past: [],
  future: [],
  lastKey: null,
  lastTime: 0,
  selectedBlockId: null,
  activeRegion: null,
  overflow: {},
  zoom: 1,
  zoomMode: 'fit',
  leftTab: 'library',
  leftCollapsed: true,
  rightCollapsed: false,

  load: (doc) =>
    set({
      doc,
      past: [],
      future: [],
      lastKey: null,
      selectedBlockId: null,
      activeRegion: null,
      overflow: {},
      zoomMode: 'fit',
      // The tool panel opens by itself only when there is little on the page yet.
      leftCollapsed: Object.keys(doc.blocks).length > 3,
      leftTab: 'library',
    }),
  unload: () => set({ doc: null, past: [], future: [], selectedBlockId: null, activeRegion: null, overflow: {} }),

  commit: (mutate, key) => {
    const { doc, past, lastKey, lastTime } = get();
    if (!doc) return;
    const draft = structuredClone(doc);
    mutate(draft);
    draft.updatedAt = Date.now();
    const now = Date.now();
    const coalesce = key != null && key === lastKey && now - lastTime < COALESCE_MS;
    set({
      doc: draft,
      past: coalesce ? past : [...past, doc].slice(-HISTORY_LIMIT),
      future: [],
      lastKey: key ?? null,
      lastTime: now,
    });
  },

  undo: () => {
    const { doc, past, future } = get();
    if (!doc || past.length === 0) return;
    const prev = past[past.length - 1]!;
    set({ doc: prev, past: past.slice(0, -1), future: [doc, ...future], lastKey: null });
    fixSelection();
  },
  redo: () => {
    const { doc, past, future } = get();
    if (!doc || future.length === 0) return;
    const next = future[0]!;
    set({ doc: next, past: [...past, doc], future: future.slice(1), lastKey: null });
    fixSelection();
  },

  select: (blockId) => set(blockId ? { selectedBlockId: blockId, activeRegion: null } : { selectedBlockId: null }),
  setActiveRegion: (at) => set({ activeRegion: at, selectedBlockId: null }),
  setZoom: (zoom) => set({ zoom: clampZoom(zoom), zoomMode: 'manual' }),
  setFitZoom: (zoom) => set({ zoom: clampZoom(zoom), zoomMode: 'fit' }),
  setLeftTab: (leftTab) => set({ leftTab, leftCollapsed: false }),
  toggleTool: (tab) =>
    set((s) => (s.leftTab === tab && !s.leftCollapsed ? { leftCollapsed: true } : { leftTab: tab, leftCollapsed: false })),
  reportOverflow: (pageId, overflow) =>
    set((s) => {
      const next = { ...s.overflow };
      if (Object.keys(overflow).length) next[pageId] = overflow;
      else delete next[pageId];
      return { overflow: next };
    }),
}));

function fixSelection() {
  const { doc, selectedBlockId, activeRegion } = useEditor.getState();
  if (!doc) return;
  const patch: Partial<EditorState> = {};
  if (selectedBlockId && !doc.blocks[selectedBlockId]) patch.selectedBlockId = null;
  if (activeRegion && !doc.pages.some((p) => p.id === activeRegion.pageId)) patch.activeRegion = null;
  if (Object.keys(patch).length) useEditor.setState(patch);
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

const commit = (mutate: (d: ResumeDocument) => void, key?: string) => useEditor.getState().commit(mutate, key);

export const actions = {
  rename(name: string) {
    commit((d) => {
      d.name = name;
    }, 'rename');
  },

  updateProfile(patch: Partial<Profile>, key?: string) {
    commit((d) => Object.assign(d.profile, patch), key);
  },

  updateBlockData(id: ID, patch: Record<string, unknown>, key?: string) {
    commit((d) => {
      const b = d.blocks[id];
      if (b) b.data = { ...(b.data as object), ...patch };
    }, key && `block:${id}:data:${key}`);
  },

  /** Free per-block fine-tuning (spacing, indent, nudge, text size, visibility). */
  updateBlockLayout(id: ID, patch: Partial<BlockLayout>, key?: string) {
    commit((d) => {
      const b = d.blocks[id];
      if (!b) return;
      const next: BlockLayout = { ...b.layout, ...patch };
      // Drop neutral values so documents stay small and readable.
      for (const k of Object.keys(next) as (keyof BlockLayout)[]) {
        const v = next[k];
        if (v === undefined || v === 0 || v === false || (k === 'fontScale' && v === 1)) delete next[k];
      }
      if (Object.keys(next).length) b.layout = next;
      else delete b.layout;
    }, key && `block:${id}:layout:${key}`);
  },

  resetBlockLayout(id: ID) {
    commit((d) => {
      const b = d.blocks[id];
      if (b) delete b.layout;
    });
  },

  /** Changes the resume language, translating every text the app generated. */
  setLocale(locale: Locale) {
    commit((d) => translateDocument(d, locale));
  },

  /** Applies a theme in one undo step (used by "fill page"). */
  setTheme(theme: Theme) {
    commit((d) => {
      d.theme = structuredClone(theme);
    });
  },

  updateBlockProps(id: ID, patch: Record<string, unknown>, key?: string) {
    commit((d) => {
      const b = d.blocks[id];
      if (b) b.props = { ...(b.props as object), ...patch };
    }, key && `block:${id}:props:${key}`);
  },

  /** Adds a component from the library at the most sensible location. */
  addFromLibrary(item: LibraryItem, target?: { at: RegionRef; index?: number }) {
    const { doc, activeRegion, selectedBlockId } = useEditor.getState();
    if (!doc) return;
    const template = getTemplate(doc.templateId);
    const block = instantiate(item, template, doc.locale);

    // Target: an explicit region chosen by the user, otherwise the region the
    // template assigns to the block's role, on the page of the selected block.
    // If the selected block lives in that region, insert right after it.
    let at = target?.at ?? activeRegion;
    let index = target?.index;
    const selectedLoc = selectedBlockId ? findBlockLocation(doc, selectedBlockId) : null;
    if (!at) {
      const page = doc.pages[selectedLoc?.pageIndex ?? 0]!;
      at = { pageId: page.id, regionId: template.regionForRole(blockRole(block)) };
    }
    if (index === undefined && selectedLoc && doc.pages[selectedLoc.pageIndex]!.id === at.pageId && selectedLoc.regionId === at.regionId) {
      index = selectedLoc.index + 1;
    }
    const finalAt = at;
    commit((d) => {
      d.blocks[block.id] = block;
      const page = d.pages.find((p) => p.id === finalAt.pageId) ?? d.pages[0]!;
      const list = (page.regions[finalAt.regionId] ??= []);
      list.splice(index ?? list.length, 0, block.id);
    });
    // The explicit target (if any) is kept so several components can be added to it.
    useEditor.setState({ selectedBlockId: block.id });
  },

  removeBlock(id: ID) {
    commit((d) => {
      delete d.blocks[id];
      for (const page of d.pages) {
        for (const r of Object.keys(page.regions)) page.regions[r] = page.regions[r]!.filter((x) => x !== id);
      }
    });
    if (useEditor.getState().selectedBlockId === id) useEditor.setState({ selectedBlockId: null });
  },

  duplicateBlock(id: ID) {
    const { doc } = useEditor.getState();
    const loc = doc && findBlockLocation(doc, id);
    if (!doc || !loc) return;
    const copy = reId(structuredClone(doc.blocks[id]!));
    commit((d) => {
      d.blocks[copy.id] = copy;
      d.pages[loc.pageIndex]!.regions[loc.regionId]!.splice(loc.index + 1, 0, copy.id);
    });
    useEditor.setState({ selectedBlockId: copy.id });
  },

  moveBlock(id: ID, to: RegionRef, index: number) {
    const { doc } = useEditor.getState();
    const loc = doc && findBlockLocation(doc, id);
    if (!doc || !loc) return;
    const samePlace =
      doc.pages[loc.pageIndex]!.id === to.pageId &&
      loc.regionId === to.regionId &&
      Math.min(index, doc.pages[loc.pageIndex]!.regions[loc.regionId]!.length - 1) === loc.index;
    if (samePlace) return;
    commit((d) => {
      const loc = findBlockLocation(d, id);
      if (!loc) return;
      d.pages[loc.pageIndex]!.regions[loc.regionId]!.splice(loc.index, 1);
      const page = d.pages.find((p) => p.id === to.pageId);
      if (!page) return;
      const list = (page.regions[to.regionId] ??= []);
      list.splice(Math.min(index, list.length), 0, id);
    });
  },

  moveBlockBy(id: ID, delta: -1 | 1) {
    const { doc } = useEditor.getState();
    const loc = doc && findBlockLocation(doc, id);
    if (!doc || !loc) return;
    const list = doc.pages[loc.pageIndex]!.regions[loc.regionId]!;
    const target = loc.index + delta;
    if (target < 0 || target >= list.length) return;
    actions.moveBlock(id, { pageId: doc.pages[loc.pageIndex]!.id, regionId: loc.regionId }, target);
  },

  /** Moves a block to the start (next page) or end (previous page) of the same region. */
  moveBlockToPage(id: ID, delta: -1 | 1) {
    const { doc } = useEditor.getState();
    if (!doc) return;
    const template = getTemplate(doc.templateId);
    commit((d) => {
      const loc = findBlockLocation(d, id);
      if (!loc) return;
      const target = loc.pageIndex + delta;
      if (target < 0) return;
      if (target >= d.pages.length) d.pages.push(createPage(template));
      d.pages[loc.pageIndex]!.regions[loc.regionId]!.splice(loc.index, 1);
      const list = (d.pages[target]!.regions[loc.regionId] ??= []);
      if (delta > 0) list.unshift(id);
      else list.push(id);
    });
  },

  /** Pushes blocks that don't fit on a page to the next page, keeping order. */
  flowOverflow(pageId: ID) {
    const { doc, overflow } = useEditor.getState();
    const over = overflow[pageId];
    if (!doc || !over) return;
    const pageIndex = doc.pages.findIndex((p) => p.id === pageId);
    const template = getTemplate(doc.templateId);
    commit((d) => {
      if (pageIndex + 1 >= d.pages.length) d.pages.push(createPage(template));
      const page = d.pages[pageIndex]!;
      const next = d.pages[pageIndex + 1]!;
      for (const [regionId, ids] of Object.entries(over)) {
        // Never move every block of a region: a single block taller than a
        // page would bounce forever. Keep at least the first one.
        const list = page.regions[regionId] ?? [];
        const moving = ids.filter((id) => list.indexOf(id) > 0);
        page.regions[regionId] = list.filter((id) => !moving.includes(id));
        next.regions[regionId] = [...moving, ...(next.regions[regionId] ?? [])];
      }
    });
  },

  addPage(afterIndex?: number) {
    const { doc } = useEditor.getState();
    if (!doc) return;
    const page = createPage(getTemplate(doc.templateId));
    commit((d) => {
      d.pages.splice(afterIndex === undefined ? d.pages.length : afterIndex + 1, 0, page);
    });
    return page.id;
  },

  removePage(pageId: ID) {
    commit((d) => {
      if (d.pages.length <= 1) return;
      const page = d.pages.find((p) => p.id === pageId);
      if (!page) return;
      for (const ids of Object.values(page.regions)) for (const id of ids) delete d.blocks[id];
      d.pages = d.pages.filter((p) => p.id !== pageId);
    });
    const s = useEditor.getState();
    if (s.activeRegion?.pageId === pageId) useEditor.setState({ activeRegion: null });
    fixSelection();
  },

  movePage(pageId: ID, delta: -1 | 1) {
    commit((d) => {
      const i = d.pages.findIndex((p) => p.id === pageId);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= d.pages.length) return;
      [d.pages[i], d.pages[j]] = [d.pages[j]!, d.pages[i]!];
    });
  },

  /**
   * Switches template. Content is never touched; blocks are re-placed by role,
   * the template's component style presets are applied and the theme is reset.
   * A single undo step restores everything.
   */
  setTemplate(templateId: string) {
    const template = getTemplate(templateId);
    commit((d) => {
      d.pages = remapPages(d, template);
      d.templateId = template.id;
      d.theme = structuredClone(template.defaultTheme);
      applyTemplatePresets(d, template);
    });
    useEditor.setState({ activeRegion: null });
  },

  updateTheme(mutate: (t: Theme) => void, key?: string) {
    commit((d) => mutate(d.theme), key && `theme:${key}`);
  },

  resetTheme() {
    commit((d) => {
      d.theme = structuredClone(getTemplate(d.templateId).defaultTheme);
    });
  },

  setPageFormat(format: ResumeDocument['page']['format']) {
    commit((d) => {
      d.page.format = format;
    });
  },
};

/** Gives a cloned block (and any list items inside it) fresh ids. */
function reId(block: Block): Block {
  const data = block.data as Record<string, unknown>;
  for (const value of Object.values(data ?? {})) {
    if (Array.isArray(value)) {
      for (const item of value) if (item && typeof item === 'object' && 'id' in item) (item as { id: string }).id = createId();
    }
  }
  return { ...block, id: createId() };
}
