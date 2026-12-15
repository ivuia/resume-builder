import { useMemo } from 'react';
import { ArrowDown, ArrowUp, ChevronsDown, ChevronsUp, Copy, FilePlus2, TriangleAlert, Trash2 } from 'lucide-react';
import { getBlockDefinition } from '../blocks/registry';
import type { ID, Page } from '../core/schema';
import { DocumentRenderer, type EditorBridge, type RegionRef } from '../engine/DocumentRenderer';
import { actions, useEditor } from './store';

export function Canvas() {
  const doc = useEditor((s) => s.doc)!;
  const selectedBlockId = useEditor((s) => s.selectedBlockId);
  const activeRegion = useEditor((s) => s.activeRegion);
  const overflow = useEditor((s) => s.overflow);
  const zoom = useEditor((s) => s.zoom);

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
    };
  }, [selectedBlockId, activeRegion, overflow, doc.pages.length]);

  return (
    <main
      className="canvas"
      onClick={(e) => {
        if (e.target === e.currentTarget) useEditor.setState({ selectedBlockId: null, activeRegion: null });
      }}
    >
      <div className="canvas-zoom" style={{ zoom }}>
        <DocumentRenderer doc={doc} mode="edit" bridge={bridge} />
        <button type="button" className="btn btn-ghost add-page-btn" onClick={() => actions.addPage()}>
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
  const def = getBlockDefinition(block.type);
  const pageIndex = doc.pages.findIndex((p) => p.id === at.pageId);
  const list = doc.pages[pageIndex]?.regions[at.regionId] ?? [];
  const index = list.indexOf(id);
  const stop = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    fn();
  };

  return (
    <div className="block-toolbar" onClick={(e) => e.stopPropagation()}>
      <span className="block-toolbar-label">{def?.label ?? block.type}</span>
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
      <button type="button" onClick={stop(() => actions.duplicateBlock(id))} title="Duplicar (Ctrl+D)" aria-label="Duplicar">
        <Copy size={14} />
      </button>
      <button type="button" className="danger" onClick={stop(() => actions.removeBlock(id))} title="Remover (Delete)" aria-label="Remover">
        <Trash2 size={14} />
      </button>
    </div>
  );
}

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
          <button type="button" className="btn btn-xs btn-warning" onClick={() => actions.flowOverflow(page.id)}>
            Mover excedente para a próxima página
          </button>
        </span>
      )}
      <span className="page-toolbar-actions">
        <button type="button" className="icon-btn" disabled={index === 0} onClick={() => actions.movePage(page.id, -1)} title="Mover página para cima" aria-label="Mover página para cima">
          <ArrowUp size={14} />
        </button>
        <button type="button" className="icon-btn" disabled={index === total - 1} onClick={() => actions.movePage(page.id, 1)} title="Mover página para baixo" aria-label="Mover página para baixo">
          <ArrowDown size={14} />
        </button>
        <button type="button" className="icon-btn" onClick={() => actions.addPage(index)} title="Inserir página depois desta" aria-label="Inserir página depois desta">
          <FilePlus2 size={14} />
        </button>
        <button
          type="button"
          className="icon-btn danger"
          disabled={total <= 1}
          onClick={() => {
            const count = Object.values(page.regions).flat().length;
            if (count === 0 || confirm(`Excluir a página ${index + 1} e seus ${count} componente(s)?`)) actions.removePage(page.id);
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
