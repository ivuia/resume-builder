import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown, Download, Minus, Plus, Redo2, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/notchset/button';
import { toast } from '@/components/ui/notchset/toast';
import { EXPORT_GROUPS, EXPORTERS } from '../export';
import type { DocumentExporter } from '../export/types';
import { navigate } from '../router';
import type { SaveStatus } from './Editor';
import { actions, useEditor } from './store';
import { fitNow, ZOOM_PRESETS } from './zoom';
import { ThemeToggle } from '../ui/ThemeToggle';
import { SubtleNumber, SwapText, usePresence } from '../ui/motion';

/**
 * Minimal top bar: where you are (project, save state) on the left, the few
 * actions used all the time on the right, with export as the one primary action.
 */
export function TopBar({ saveStatus }: { saveStatus: SaveStatus }) {
  const doc = useEditor((s) => s.doc)!;
  const canUndo = useEditor((s) => s.past.length > 0);
  const canRedo = useEditor((s) => s.future.length > 0);

  return (
    <header className="topbar">
      <div className="topbar-group topbar-left">
        <button type="button" className="brand-mark" onClick={() => navigate({ name: 'projects' })} title="Voltar aos projetos" aria-label="Voltar aos projetos">
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="2" width="18" height="20" rx="2.5" fill="currentColor" opacity="0.28" />
            <rect x="3" y="2" width="7" height="20" rx="2.5" fill="currentColor" />
            <circle cx="15.5" cy="8" r="1.7" fill="currentColor" />
            <circle cx="15.5" cy="14" r="1.7" fill="currentColor" />
          </svg>
        </button>
        <nav className="crumbs" aria-label="Localização">
          <button type="button" className="crumb" onClick={() => navigate({ name: 'projects' })}>
            Projetos
          </button>
          <span className="crumb-sep" aria-hidden="true">
            /
          </span>
          <input
            className="topbar-title"
            value={doc.name}
            aria-label="Nome do projeto"
            size={Math.max(8, Math.min(36, doc.name.length + 1))}
            onChange={(e) => actions.rename(e.target.value)}
            onBlur={(e) => !e.target.value.trim() && actions.rename('Sem título')}
          />
        </nav>
        <SaveIndicator status={saveStatus} />
      </div>

      <div className="topbar-group topbar-right">
        <div className="toolgroup">
          <button type="button" className="icon-btn" disabled={!canUndo} onClick={() => useEditor.getState().undo()} title="Desfazer  Ctrl+Z" aria-label="Desfazer">
            <Undo2 size={17} />
          </button>
          <button type="button" className="icon-btn" disabled={!canRedo} onClick={() => useEditor.getState().redo()} title="Refazer  Ctrl+Shift+Z" aria-label="Refazer">
            <Redo2 size={17} />
          </button>
        </div>
        <ZoomControl />
        <ThemeToggle />
        <ExportMenu />
      </div>
    </header>
  );
}

function usePopover() {
  const [open, setOpen] = useState(false);
  const presence = usePresence(open, 150);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return { open, setOpen, ref, ...presence };
}

function ZoomControl() {
  const zoom = useEditor((s) => s.zoom);
  const mode = useEditor((s) => s.zoomMode);
  const setZoom = useEditor((s) => s.setZoom);
  const { open, setOpen, ref, mounted, closing } = usePopover();
  const pick = (fn: () => void) => () => {
    fn();
    setOpen(false);
  };
  return (
    <div className="popover-anchor" ref={ref}>
      <button type="button" className="zoom-trigger" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} title="Zoom">
        <span>
          <SubtleNumber value={Math.round(zoom * 100)} suffix="%" />
        </span>
        <ChevronDown size={14} />
      </button>
      {mounted && (
        <div className={'menu menu--zoom' + (closing ? ' is-closing' : '')} role="menu">
          <div className="zoom-stepper">
            <button type="button" className="icon-btn" onClick={() => setZoom(zoom - 0.1)} aria-label="Diminuir zoom">
              <Minus size={15} />
            </button>
            <span>{Math.round(zoom * 100)}%</span>
            <button type="button" className="icon-btn" onClick={() => setZoom(zoom + 0.1)} aria-label="Aumentar zoom">
              <Plus size={15} />
            </button>
          </div>
          <MenuOption checked={mode === 'fit'} onClick={pick(fitNow)}>
            Ajustar à tela
          </MenuOption>
          <div className="menu-sep" />
          {ZOOM_PRESETS.map((z) => (
            <MenuOption key={z} checked={mode === 'manual' && Math.abs(zoom - z) < 0.001} onClick={pick(() => setZoom(z))}>
              {Math.round(z * 100)}%
            </MenuOption>
          ))}
        </div>
      )}
    </div>
  );
}

function MenuOption({ checked, onClick, children }: { checked: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" role="menuitemradio" aria-checked={checked} className="menu-option" onClick={onClick}>
      <span className="menu-check">{checked && <Check size={14} />}</span>
      {children}
    </button>
  );
}

function ExportMenu() {
  const { open, setOpen, ref, mounted, closing } = usePopover();
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const run = async (exp: DocumentExporter) => {
    setOpen(false);
    setBusy(exp.id);
    try {
      await exp.export(useEditor.getState().doc!);
      setDone(true);
      setTimeout(() => setDone(false), 1400);
      // PDF opens the print dialog, which speaks for itself; files get a receipt.
      if (exp.id !== 'pdf') toast(`${exp.label} exportado`, { meta: 'Gerado no seu navegador' });
    } catch (e) {
      toast(`Falha ao exportar ${exp.label}`, { tone: 'warn', meta: String((e as Error)?.message ?? e) });
    } finally {
      setBusy(null);
    }
  };

  const pdf = EXPORTERS[0]!;
  return (
    <div className="popover-anchor" ref={ref}>
      <div className="btn-split">
        <Button
          className="btn-split-main"
          icon={<Download size={15} />}
          loading={!!busy}
          success={done}
          loadingLabel="Gerando"
          successLabel="Pronto"
          onClick={() => run(pdf)}
          title={pdf.description}
        >
          Exportar PDF
        </Button>
        <button
          type="button"
          className="btn btn-primary btn-split-toggle"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label="Mais formatos de exportação"
          title="Mais formatos"
          disabled={!!busy}
          onClick={() => setOpen((o) => !o)}
        >
          <ChevronDown size={15} />
        </button>
      </div>
      {mounted && (
        <div className={'menu menu--export' + (closing ? ' is-closing' : '')} role="menu">
          {EXPORT_GROUPS.map((g) => (
            <div key={g.id} className="menu-group">
              <div className="menu-group-title">{g.label}</div>
              {EXPORTERS.filter((e) => e.group === g.id).map((exp) => (
                <button key={exp.id} type="button" role="menuitem" className="menu-item" onClick={() => run(exp)}>
                  <span className="menu-item-icon">
                    <exp.icon size={16} />
                  </span>
                  <span>
                    <strong>{exp.label}</strong>
                    <small>{exp.description}</small>
                  </span>
                </button>
              ))}
            </div>
          ))}
          <p className="menu-foot">Tudo é gerado no seu navegador. Nada é enviado.</p>
        </div>
      )}
    </div>
  );
}

function SaveIndicator({ status }: { status: SaveStatus }) {
  const label = status === 'saving' ? 'Salvando…' : status === 'error' ? 'Erro ao salvar' : 'Salvo';
  return (
    <span className={`save-status is-${status}`} role="status" title={status === 'saved' ? 'Salvo neste navegador' : label}>
      <span className="save-dot" aria-hidden="true" />
      <SwapText text={label} />
    </span>
  );
}
