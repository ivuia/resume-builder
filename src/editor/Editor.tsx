import { useEffect, useRef, useState } from 'react';
import { defaultExporter } from '../export';
import { loadProject, saveProject } from '../persistence/projects';
import { navigate } from '../router';
import { Canvas } from './Canvas';
import { EditorDndProvider } from './dnd';
import { Inspector } from './Inspector';
import { LeftPanel } from './panels/LeftPanel';
import { actions, useEditor } from './store';
import { TopBar } from './TopBar';
import { Progress } from '@/components/ui/notchset/progress';
import { toast } from '@/components/ui/notchset/toast';
import { useDelayed } from '../ui/useDelayed';

export type SaveStatus = 'saved' | 'saving' | 'error';

export function Editor({ projectId }: { projectId: string }) {
  const doc = useEditor((s) => s.doc);
  const [status, setStatus] = useState<'loading' | 'missing' | 'error' | 'ready'>('loading');
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    loadProject(projectId)
      .then((d) => {
        if (!alive) return;
        if (!d) return setStatus('missing');
        useEditor.getState().load(d);
        setStatus('ready');
      })
      .catch((e) => {
        if (!alive) return;
        setError(String(e?.message ?? e));
        setStatus('error');
      });
    return () => {
      alive = false;
      useEditor.getState().unload();
    };
  }, [projectId]);

  useAutosave(setSaveStatus);
  useShortcuts();

  useEffect(() => {
    if (doc) document.title = `${doc.name} — Resume Builder`;
  }, [doc?.name]);

  if (status === 'loading') return <EditorLoading />;
  if (status !== 'ready' || !doc) {
    return (
      <div className="center-screen">
        <p>{status === 'missing' ? 'Projeto não encontrado neste navegador.' : `Não foi possível abrir o projeto: ${error}`}</p>
        <button type="button" className="btn btn-primary" onClick={() => navigate({ name: 'projects' })}>
          Voltar aos projetos
        </button>
      </div>
    );
  }

  return (
    <div className="editor">
      <TopBar saveStatus={saveStatus} />
      <div className="editor-body">
        <EditorDndProvider>
          <LeftPanel />
          <Canvas />
        </EditorDndProvider>
        <Inspector />
      </div>
    </div>
  );
}

/** Saves the document to IndexedDB shortly after each change. */
function useAutosave(setSaveStatus: (s: SaveStatus) => void) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pending = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => {
    const flush = () => {
      const run = pending.current;
      pending.current = null;
      clearTimeout(timer.current);
      return run?.();
    };
    const unsub = useEditor.subscribe((state, prev) => {
      if (!state.doc || state.doc === prev.doc || !prev.doc || state.doc.id !== prev.doc.id) return;
      const doc = state.doc;
      setSaveStatus('saving');
      pending.current = () =>
        saveProject(doc).then(
          () => setSaveStatus('saved'),
          (e) => {
            setSaveStatus('error');
            toast('Não foi possível salvar', { tone: 'warn', meta: String(e?.message ?? e) });
          },
        );
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, 500);
    });
    const beforeUnload = () => void flush();
    window.addEventListener('beforeunload', beforeUnload);
    return () => {
      unsub();
      window.removeEventListener('beforeunload', beforeUnload);
      void flush();
    };
  }, [setSaveStatus]);
}

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
}

function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === 'p') {
        // Route printing through the exporter so only the document is printed.
        e.preventDefault();
        const doc = useEditor.getState().doc;
        if (doc) void defaultExporter.export(doc);
        return;
      }
      if (mod && key === 'z' && !isTyping(e.target)) {
        e.preventDefault();
        if (e.shiftKey) useEditor.getState().redo();
        else useEditor.getState().undo();
        return;
      }
      if (mod && key === 'y' && !isTyping(e.target)) {
        e.preventDefault();
        useEditor.getState().redo();
        return;
      }
      if (isTyping(e.target)) return;
      const selected = useEditor.getState().selectedBlockId;
      if (!selected) return;
      if (key === 'delete' || key === 'backspace') {
        e.preventDefault();
        actions.removeBlock(selected);
      } else if (mod && key === 'd') {
        e.preventDefault();
        actions.duplicateBlock(selected);
      } else if (key === 'escape') {
        useEditor.getState().select(null);
      } else if (e.shiftKey && !e.altKey && key.startsWith('arrow')) {
        // Free positioning: nudge the selected block (0.5 mm, or 2 mm with Ctrl).
        e.preventDefault();
        const step = mod ? 2 : 0.5;
        const layout = useEditor.getState().doc?.blocks[selected]?.layout ?? {};
        const dx = key === 'arrowleft' ? -step : key === 'arrowright' ? step : 0;
        const dy = key === 'arrowup' ? -step : key === 'arrowdown' ? step : 0;
        const round = (v: number) => Math.round(v * 10) / 10;
        actions.updateBlockLayout(
          selected,
          { offsetX: round((layout.offsetX ?? 0) + dx), offsetY: round((layout.offsetY ?? 0) + dy) },
          'nudge',
        );
      } else if (e.altKey && key === 'arrowup') {
        e.preventDefault();
        actions.moveBlockBy(selected, -1);
      } else if (e.altKey && key === 'arrowdown') {
        e.preventDefault();
        actions.moveBlockBy(selected, 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/** Shown only if opening the project takes a moment (IndexedDB is usually instant). */
function EditorLoading() {
  const slow = useDelayed(true, 300);
  return (
    <div className="center-screen editor-loading" aria-busy="true">
      {slow && <Progress value={null} label="ABRINDO PROJETO" status="Lendo do navegador" className="editor-loading-bar" />}
    </div>
  );
}

