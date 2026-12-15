import { useState } from 'react';
import { ArrowLeft, Check, CloudOff, Download, FileDown, LoaderCircle, Minus, Plus, Redo2, Undo2 } from 'lucide-react';
import { defaultExporter } from '../export';
import { downloadBlob, exportProjectFile, safeFilename } from '../persistence/projectFile';
import { navigate } from '../router';
import { Logo } from '../ui/Logo';
import type { SaveStatus } from './Editor';
import { actions, useEditor } from './store';

export function TopBar({ saveStatus }: { saveStatus: SaveStatus }) {
  const doc = useEditor((s) => s.doc)!;
  const canUndo = useEditor((s) => s.past.length > 0);
  const canRedo = useEditor((s) => s.future.length > 0);
  const zoom = useEditor((s) => s.zoom);
  const setZoom = useEditor((s) => s.setZoom);
  const [exporting, setExporting] = useState(false);

  return (
    <header className="topbar">
      <div className="topbar-group">
        <button type="button" className="icon-btn" onClick={() => navigate({ name: 'projects' })} aria-label="Voltar aos projetos" title="Voltar aos projetos">
          <ArrowLeft size={18} />
        </button>
        <Logo compact />
        <input
          className="topbar-title"
          value={doc.name}
          aria-label="Nome do projeto"
          onChange={(e) => actions.rename(e.target.value)}
          onBlur={(e) => !e.target.value.trim() && actions.rename('Sem título')}
        />
        <SaveIndicator status={saveStatus} />
      </div>

      <div className="topbar-group">
        <button type="button" className="icon-btn" disabled={!canUndo} onClick={() => useEditor.getState().undo()} title="Desfazer (Ctrl+Z)" aria-label="Desfazer">
          <Undo2 size={18} />
        </button>
        <button type="button" className="icon-btn" disabled={!canRedo} onClick={() => useEditor.getState().redo()} title="Refazer (Ctrl+Shift+Z)" aria-label="Refazer">
          <Redo2 size={18} />
        </button>
        <span className="topbar-sep" />
        <button type="button" className="icon-btn" onClick={() => setZoom(zoom - 0.1)} aria-label="Diminuir zoom">
          <Minus size={16} />
        </button>
        <button type="button" className="zoom-value" onClick={() => setZoom(1)} title="Redefinir zoom">
          {Math.round(zoom * 100)}%
        </button>
        <button type="button" className="icon-btn" onClick={() => setZoom(zoom + 0.1)} aria-label="Aumentar zoom">
          <Plus size={16} />
        </button>
      </div>

      <div className="topbar-group">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={async () => downloadBlob(await exportProjectFile(doc), `${safeFilename(doc.name)}.json`)}
          title="Baixar arquivo de projeto (.json)"
        >
          <Download size={16} /> Projeto
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={exporting}
          title={defaultExporter.description}
          onClick={async () => {
            setExporting(true);
            try {
              await defaultExporter.export(useEditor.getState().doc!);
            } finally {
              setExporting(false);
            }
          }}
        >
          <FileDown size={16} /> Exportar PDF
        </button>
      </div>
    </header>
  );
}

function SaveIndicator({ status }: { status: SaveStatus }) {
  if (status === 'saving')
    return (
      <span className="save-status">
        <LoaderCircle size={14} className="spin" /> Salvando…
      </span>
    );
  if (status === 'error')
    return (
      <span className="save-status danger">
        <CloudOff size={14} /> Erro ao salvar
      </span>
    );
  return (
    <span className="save-status">
      <Check size={14} /> Salvo
    </span>
  );
}
