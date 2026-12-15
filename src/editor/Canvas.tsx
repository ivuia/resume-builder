import { useEffect, useMemo } from 'react';
import { ArrowDown, ArrowUp, ChevronsDown, ChevronsUp, Copy, EyeOff, FilePlus2, GripVertical, Minimize2, TriangleAlert, Trash2 } from 'lucide-react';
import { blockDisplay } from '../blocks/library';
import type { ID, Page } from '../core/schema';
import { DocumentRenderer, type EditorBridge, type RegionRef } from '../engine/DocumentRenderer';
import { fitToPage } from './autofit';
import { computeFitZoom } from './zoom';
import { useCanvasBlockDnd, useCanvasRegionDnd, useIsDragging } from './dnd';
import { actions, useEditor } from './store';
import { confirmDialog } from '../ui/ConfirmDialog';
import { flip } from '../ui/motion';
import { toast } from '@/components/ui/notchset/toast';

export function Canvas() {
  const doc = useEditor((s) => s.doc)!;
  const selectedBlockId = useEditor((s) => s.selectedBlockId);
  const activeRegion = useEditor((s) => s.activeRegion);
  const overflow = useEditor((s) => s.overflow);
  const zoom = useEditor((s) => s.zoom);
  const dragging = useIsDragging();
  useAutoFit();

  const bridge = useMemo<EditorBridge>(() => {
    const overflowIds = new Set(Object.values(overflow).flatMap((r) => Object.values(r).flat()));
    return {
      selectedBlockId,
      activeRegion,
      overflowIds,
      selectBlock: (id) => useEditor.getState().select(id),
      selectRegion: (at) => useEditor.getState().setActiveRegion(at),
      reportOverflow: (pageId, o) => useEditor.getState().reportOverflow(pageId, o),
      renderBlockChrome: (id, at) => <BlockToolbar id={id} at={at} />,
      renderPageChrome: (page, index) => <PageToolbar page={page} index={index} total={doc.pages.length} overflow={overflow[page.id]} />,
      useBlockDnd: useCanvasBlockDnd,
      useRegionDnd: useCanvasRegionDnd,
    };
  }, [selectedBlockId, activeRegion, overflow, doc.pages.length]);

  return (
    <main
      className={'canvas' + (dragging ? ' is-dragging' : '')}
      onClick={(e) => {
        if (e.target === e.currentTarget) useEditor.setState({ selectedBlockId: null, activeRegion: null });
      }}
    >
      {/* The zoomed box is as wide as the canvas, so pages wrap side by side when they fit. */}
      <div className="canvas-zoom" style={{ zoom, '--z': zoom } as React.CSSProperties}>
        <DocumentRenderer doc={doc} mode="edit" bridge={bridge} />
        <button type="button" className="btn btn-ghost add-page-btn" onClick={() => pagesMove(() => actions.addPage())}>
          <FilePlus2 size={16} /> Adicionar página
        </button>
      </div>
    </main>
  );
}

function BlockToolbar({ id, at }: { id: ID; at: RegionRef }) {
  const doc = useEditor((s) => s.doc)!;
  const block = doc.blocks[id];
  if (!block) return null;
  const pageIndex = doc.pages.findIndex((p) => p.id === at.pageId);
  const list = doc.pages[pageIndex]?.regions[at.regionId] ?? [];
  const index = list.indexOf(id);
  const stop = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    fn();
  };

  return (
    <div className="block-toolbar" onClick={(e) => e.stopPropagation()}>
      <span className="block-toolbar-grip" title="Arraste o componente para mudar a posição">
        <GripVertical size={14} />
      </span>
      <span className="block-toolbar-label">{blockDisplay(block).label}</span>
      <button type="button" disabled={index <= 0} onClick={stop(() => actions.moveBlockBy(id, -1))} title="Mover para cima (Alt+↑)" aria-label="Mover para cima">
        <ArrowUp size={14} />
      </button>
      <button type="button" disabled={index >= list.length - 1} onClick={stop(() => actions.moveBlockBy(id, 1))} title="Mover para baixo (Alt+↓)" aria-label="Mover para baixo">
        <ArrowDown size={14} />
      </button>
      <button type="button" disabled={pageIndex <= 0} onClick={stop(() => actions.moveBlockToPage(id, -1))} title="Mover para a página anterior" aria-label="Mover para a página anterior">
        <ChevronsUp size={14} />
      </button>
      <button type="button" onClick={stop(() => actions.moveBlockToPage(id, 1))} title="Mover para a próxima página" aria-label="Mover para a próxima página">
        <ChevronsDown size={14} />
      </button>
      <button type="button" onClick={stop(() => actions.updateBlockLayout(id, { hidden: true }))} title="Ocultar do currículo (continua na Estrutura)" aria-label="Ocultar">
        <EyeOff size={14} />
      </button>
      <button type="button" onClick={stop(() => actions.duplicateBlock(id))} title="Duplicar (Ctrl+D)" aria-label="Duplicar">
        <Copy size={14} />
      </button>
      <button type="button" className="danger" onClick={stop(() => actions.removeBlock(id))} title="Remover (Delete)" aria-label="Remover">
        <Trash2 size={14} />
      </button>
    </div>
  );
}

/** Adding, removing and reordering pages: the other pages glide to their new places. */
const pagesMove = (fn: () => void) =>
  flip('.rb-mode-edit .rb-page-frame[data-flip-id]', fn, [
    { opacity: 0, transform: 'scale(0.97)', filter: 'blur(2px)' },
    { opacity: 1, transform: 'none', filter: 'none' },
  ]);

function PageToolbar({ page, index, total, overflow }: { page: Page; index: number; total: number; overflow?: Record<string, ID[]> }) {
  const hasOverflow = !!overflow && Object.keys(overflow).length > 0;
  return (
    <div className="page-toolbar">
      <span className="page-toolbar-label">
        Página {index + 1} de {total}
      </span>
      {hasOverflow && (
        <span className="page-overflow">
          <TriangleAlert size={14} /> Conteúdo excede a página
          <button type="button" className="btn btn-xs btn-warning" onClick={() => void fitToPage()} title="Reduz texto e espaçamento só o necessário">
            <Minimize2 size={12} /> Ajustar para caber
          </button>
          <button type="button" className="btn btn-xs btn-warning" onClick={() => actions.flowOverflow(page.id)}>
            Mover excedente para a próxima página
          </button>
        </span>
      )}
      <span className="page-toolbar-actions">
        <button type="button" className="icon-btn" disabled={index === 0} onClick={() => pagesMove(() => actions.movePage(page.id, -1))} title="Mover página para cima" aria-label="Mover página para cima">
          <ArrowUp size={14} />
        </button>
        <button type="button" className="icon-btn" disabled={index === total - 1} onClick={() => pagesMove(() => actions.movePage(page.id, 1))} title="Mover página para baixo" aria-label="Mover página para baixo">
          <ArrowDown size={14} />
        </button>
        <button type="button" className="icon-btn" onClick={() => pagesMove(() => actions.addPage(index))} title="Inserir página depois desta" aria-label="Inserir página depois desta">
          <FilePlus2 size={14} />
        </button>
        <button
          type="button"
          className="icon-btn danger"
          disabled={total <= 1}
          onClick={async () => {
            const count = Object.values(page.regions).flat().length;
            if (count === 0) return pagesMove(() => actions.removePage(page.id));
            const ok = await confirmDialog({
              kicker: `Página ${index + 1} de ${total}`,
              title: `Excluir a página ${index + 1}?`,
              message: `${count} ${count === 1 ? 'componente será removido' : 'componentes serão removidos'} junto com ela.`,
              confirmLabel: 'Excluir página',
              danger: true,
            });
            if (!ok) return;
            pagesMove(() => actions.removePage(page.id));
            toast(`Página ${index + 1} excluída`, {
              meta: `${count} ${count === 1 ? 'componente' : 'componentes'}`,
              action: { label: 'Desfazer', onClick: () => pagesMove(() => useEditor.getState().undo()), then: { title: 'Página restaurada' } },
            });
          }}
          title="Excluir página"
          aria-label="Excluir página"
        >
          <Trash2 size={14} />
        </button>
      </span>
    </div>
  );
}

/** While the zoom is in "fit" mode, keeps one page filling the canvas as the window or the panels change size. */
function useAutoFit() {
  const mode = useEditor((s) => s.zoomMode);
  const format = useEditor((s) => s.doc?.page.format);
  useEffect(() => {
    if (mode !== 'fit') return;
    const canvas = document.querySelector<HTMLElement>('.canvas');
    if (!canvas) return;
    const apply = () => {
      const z = computeFitZoom();
      if (z && Math.abs(z - useEditor.getState().zoom) > 0.005) useEditor.getState().setFitZoom(z);
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [mode, format]);
}
