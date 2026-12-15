import { Component, createContext, useContext, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { getBlockDefinition, withDefaults } from '../blocks/registry';
import type { RenderContext, RenderMode } from '../blocks/types';
import type { Block, BlockLayout, ID, Page, ResumeDocument } from '../core/schema';
import { docStrings } from '../i18n/document';
import { getTemplate } from '../templates/registry';
import type { RegionDefinition, TemplateDefinition } from '../templates/types';
import { themeVars } from './theme';

/**
 * The document engine's renderer. It is the only place that turns document
 * data into markup, and it is used by the editor canvas, thumbnails and every
 * export, so what you edit is exactly what gets exported.
 *
 * Editing affordances (selection, toolbars, drag and drop) are injected
 * through an optional `EditorBridge`; the renderer knows nothing about the
 * editor store or the drag-and-drop library.
 */

export interface RegionRef {
  pageId: ID;
  regionId: string;
}

/** Return value of the bridge's drag-and-drop hooks. */
export interface DndBinding {
  ref: (el: HTMLElement | null) => void;
  props?: Record<string, unknown>;
  className?: string;
}

export interface EditorBridge {
  selectedBlockId: ID | null;
  activeRegion: RegionRef | null;
  selectBlock: (blockId: ID, at: RegionRef) => void;
  selectRegion: (at: RegionRef) => void;
  /** Extra UI drawn over the selected block (toolbar). */
  renderBlockChrome?: (blockId: ID, at: RegionRef) => ReactNode;
  /** Ids of blocks that do not fit in their region, per page. */
  reportOverflow?: (pageId: ID, overflow: Record<string, ID[]>) => void;
  renderPageChrome?: (page: Page, pageIndex: number) => ReactNode;
  /** Blocks currently overflowing their page (highlighted while editing). */
  overflowIds?: Set<ID>;
  /** Hooks (stable for the bridge's lifetime) that make blocks draggable and regions droppable. */
  useBlockDnd?: (blockId: ID, at: RegionRef) => DndBinding;
  useRegionDnd?: (at: RegionRef) => DndBinding;
}

const BridgeContext = createContext<EditorBridge | null>(null);

export function DocumentRenderer({
  doc,
  mode,
  bridge,
  pages,
}: {
  doc: ResumeDocument;
  mode: RenderMode;
  bridge?: EditorBridge;
  /** Render only these pages (defaults to all). */
  pages?: Page[];
}) {
  const template = getTemplate(doc.templateId);
  return (
    <BridgeContext.Provider value={bridge ?? null}>
      <div className={`rb-document rb-mode-${mode}`}>
        {(pages ?? doc.pages).map((page, i) => (
          <PageView key={page.id} doc={doc} page={page} pageIndex={i} template={template} mode={mode} />
        ))}
      </div>
    </BridgeContext.Provider>
  );
}

function PageView({
  doc,
  page,
  pageIndex,
  template,
  mode,
}: {
  doc: ResumeDocument;
  page: Page;
  pageIndex: number;
  template: TemplateDefinition;
  mode: RenderMode;
}) {
  const bridge = useContext(BridgeContext);
  const ref = useRef<HTMLDivElement>(null);
  useOverflowReport(ref, page.id, bridge?.reportOverflow);

  const regions = Object.fromEntries(
    template.regions.map((region) => [region.id, <RegionView key={region.id} doc={doc} page={page} region={region} mode={mode} />]),
  );
  const Layout = template.PageLayout;

  return (
    <div className="rb-page-frame" data-page-index={pageIndex} data-flip-id={page.id}>
      {bridge?.renderPageChrome?.(page, pageIndex)}
      <div
        ref={ref}
        className={`rb-page ${template.className}`}
        style={themeVars(doc.theme, doc.page.format)}
        data-page-id={page.id}
        lang={doc.locale}
      >
        <Layout doc={doc} page={page} pageIndex={pageIndex} regions={regions} />
      </div>
    </div>
  );
}

const noDnd = (): DndBinding | null => null;

function RegionView({ doc, page, region, mode }: { doc: ResumeDocument; page: Page; region: RegionDefinition; mode: RenderMode }) {
  const bridge = useContext(BridgeContext);
  const at = { pageId: page.id, regionId: region.id };
  const dnd = (bridge?.useRegionDnd ?? noDnd)(at);
  // Hidden blocks are never drawn, not even while editing, so the canvas stays
  // identical to the PDF. They remain listed (and selectable) in the outline.
  const ids = (page.regions[region.id] ?? []).filter((id) => doc.blocks[id] && !doc.blocks[id]!.layout?.hidden);
  const ctx: RenderContext = { doc, mode, tone: region.tone, strings: docStrings(doc.locale) };
  const active = bridge?.activeRegion?.pageId === page.id && bridge.activeRegion.regionId === region.id;

  return (
    <div
      ref={dnd?.ref}
      {...dnd?.props}
      className={`rb-region rb-tone-${region.tone}${active ? ' is-active' : ''}${ids.length === 0 ? ' is-empty' : ''} ${dnd?.className ?? ''}`}
      data-region={region.id}
      data-region-label={region.label}
      onClick={bridge ? () => bridge.selectRegion(at) : undefined}
    >
      {ids.map((id) => (
        <BlockView key={id} block={doc.blocks[id]!} ctx={ctx} at={at} />
      ))}
    </div>
  );
}

function layoutStyle(layout: BlockLayout | undefined): CSSProperties | undefined {
  if (!layout) return undefined;
  const style: CSSProperties = {};
  if (layout.marginTop) style.marginTop = `${layout.marginTop}mm`;
  if (layout.marginBottom) style.marginBottom = `${layout.marginBottom}mm`;
  if (layout.indentLeft) style.marginLeft = `${layout.indentLeft}mm`;
  if (layout.indentRight) style.marginRight = `${layout.indentRight}mm`;
  if (layout.offsetX || layout.offsetY) style.translate = `${layout.offsetX ?? 0}mm ${layout.offsetY ?? 0}mm`;
  if (layout.fontScale && layout.fontScale !== 1) style.fontSize = `${layout.fontScale}em`;
  return style;
}

function BlockView({ block, ctx, at }: { block: Block; ctx: RenderContext; at: RegionRef }) {
  const bridge = useContext(BridgeContext);
  const dnd = (bridge?.useBlockDnd ?? noDnd)(block.id, at);
  const def = getBlockDefinition(block.type);
  const selected = bridge?.selectedBlockId === block.id;
  const overflowing = bridge?.overflowIds?.has(block.id);
  const Render = def?.Render;

  return (
    <div
      ref={dnd?.ref}
      {...dnd?.props}
      className={`rb-block rb-block--${block.type}${selected ? ' is-selected' : ''}${overflowing ? ' is-overflowing' : ''} ${dnd?.className ?? ''}`}
      style={layoutStyle(block.layout)}
      data-block-id={block.id}
      onClick={
        bridge
          ? (e) => {
              e.stopPropagation();
              bridge.selectBlock(block.id, at);
            }
          : undefined
      }
    >
      {selected && bridge?.renderBlockChrome?.(block.id, at)}
      <BlockErrorBoundary type={block.type}>
        {Render ? <Render block={withDefaults(block)} ctx={ctx} /> : <UnknownBlock type={block.type} mode={ctx.mode} />}
      </BlockErrorBoundary>
    </div>
  );
}

function UnknownBlock({ type, mode }: { type: string; mode: RenderMode }) {
  return mode === 'edit' ? <div className="rb-placeholder">Componente indisponível: {type}</div> : null;
}

class BlockErrorBoundary extends Component<{ type: string; children: ReactNode }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? <div className="rb-placeholder">Erro ao renderizar “{this.props.type}”.</div> : this.props.children;
  }
}

/**
 * Measures, after each render, which blocks fall outside their region's box.
 * Regions have a fixed height (the page), so overflow means content that would
 * be cut in the PDF.
 */
function useOverflowReport(ref: React.RefObject<HTMLDivElement | null>, pageId: ID, report: EditorBridge['reportOverflow']) {
  const last = useRef('');
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !report) return;
    const measure = () => {
      const result: Record<string, ID[]> = {};
      el.querySelectorAll<HTMLElement>('.rb-region').forEach((region) => {
        const limit = region.getBoundingClientRect().bottom + 1;
        const over: ID[] = [];
        region.querySelectorAll<HTMLElement>(':scope > .rb-block').forEach((b) => {
          if (b.getBoundingClientRect().bottom > limit) over.push(b.dataset.blockId!);
        });
        if (over.length) result[region.dataset.region!] = over;
      });
      const key = JSON.stringify(result);
      if (key !== last.current) {
        last.current = key;
        report(pageId, result);
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.querySelectorAll('.rb-block').forEach((b) => ro.observe(b));
    return () => ro.disconnect();
  });
}
