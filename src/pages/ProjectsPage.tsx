import { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Download, FilePlus2, FileText, FileUp, MoreHorizontal, Pencil, Sparkles, Trash2 } from 'lucide-react';
import { createBlankDocument, createSampleDocument } from '../core/factory';
import type { ResumeDocument } from '../core/schema';
import { downloadBlob, exportProjectFile, importProjectFile, safeFilename } from '../persistence/projectFile';
import { deleteProject, duplicateProject, loadAllProjects, renameProject, saveProject } from '../persistence/projects';
import { navigate } from '../router';
import { TEMPLATES, getTemplate } from '../templates/registry';
import { DocumentThumbnail } from '../ui/DocumentThumbnail';
import { Logo } from '../ui/Logo';

export function ProjectsPage() {
  const [projects, setProjects] = useState<ResumeDocument[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const refresh = () =>
    loadAllProjects()
      .then(setProjects)
      .catch((e) => {
        setError(String(e?.message ?? e));
        setProjects([]);
      });

  useEffect(() => {
    document.title = 'Resume Builder';
    refresh();
  }, []);

  const create = async (doc: ResumeDocument) => {
    await saveProject(doc);
    navigate({ name: 'editor', id: doc.id });
  };

  const samples = useMemo(() => TEMPLATES.map((t) => createSampleDocument(t.id)), []);

  return (
    <div className="home">
      <header className="home-header">
        <Logo />
        <div className="home-header-actions">
          <button type="button" className="btn btn-secondary" onClick={() => fileInput.current?.click()}>
            <FileUp size={16} /> Importar projeto
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              try {
                const doc = await importProjectFile(file);
                navigate({ name: 'editor', id: doc.id });
              } catch (err) {
                setError((err as Error).message);
              }
            }}
          />
        </div>
      </header>

      <main className="home-main">
        {error && (
          <div className="alert" role="alert">
            {error}
            <button type="button" className="btn btn-ghost" onClick={() => setError(null)}>
              Fechar
            </button>
          </div>
        )}

        <section className="home-section">
          <div className="home-section-head">
            <h2>Novo currículo</h2>
            <p>Escolha um template. Você pode trocar de template a qualquer momento sem perder o conteúdo.</p>
          </div>
          <div className="template-grid">
            <article className="template-card template-card--blank">
              <button type="button" className="template-card-preview blank-preview" onClick={() => create(createBlankDocument(TEMPLATES[0]!.id))}>
                <FilePlus2 size={36} strokeWidth={1.25} />
                <span>Começar do zero</span>
              </button>
              <div className="template-card-body">
                <h3>Documento em branco</h3>
                <p>Monte o currículo adicionando componentes da biblioteca.</p>
              </div>
            </article>
            {samples.map((sample) => {
              const t = getTemplate(sample.templateId);
              return (
                <article key={t.id} className="template-card">
                  <button type="button" className="template-card-preview" onClick={() => create(createSampleDocument(t.id))} aria-label={`Criar com ${t.name}`}>
                    <DocumentThumbnail doc={sample} width={220} />
                  </button>
                  <div className="template-card-body">
                    <h3>{t.name}</h3>
                    <p>{t.description}</p>
                    <div className="template-card-actions">
                      <button type="button" className="btn btn-primary" onClick={() => create(createSampleDocument(t.id))}>
                        <Sparkles size={14} /> Com exemplo
                      </button>
                      <button type="button" className="btn btn-ghost" onClick={() => create(createBlankDocument(t.id))}>
                        Em branco
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="home-section">
          <div className="home-section-head">
            <h2>Meus projetos</h2>
            <p>Salvos apenas neste navegador. Exporte em JSON para fazer backup ou levar para outro computador.</p>
          </div>
          {projects === null ? (
            <p className="muted">Carregando…</p>
          ) : projects.length === 0 ? (
            <div className="empty-state">
              <FileText size={28} strokeWidth={1.25} />
              <p>Nenhum projeto ainda. Crie um currículo acima ou importe um arquivo de projeto.</p>
            </div>
          ) : (
            <div className="project-grid">
              {projects.map((p) => (
                <ProjectCard key={p.id} doc={p} onChange={refresh} onError={setError} />
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="home-footer">
        Projeto open-source · Seus dados nunca saem do seu navegador.
      </footer>
    </div>
  );
}

function ProjectCard({ doc, onChange, onError }: { doc: ResumeDocument; onChange: () => void; onError: (m: string) => void }) {
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(doc.name);
  const [menu, setMenu] = useState(false);
  const open = () => navigate({ name: 'editor', id: doc.id });

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(false);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [menu]);

  const run = (fn: () => Promise<unknown>) => () => {
    setMenu(false);
    fn()
      .then(onChange)
      .catch((e) => onError(String(e?.message ?? e)));
  };

  return (
    <article className="project-card">
      <button type="button" className="project-card-preview" onClick={open} aria-label={`Abrir ${doc.name}`}>
        <DocumentThumbnail doc={doc} width={200} />
      </button>
      <div className="project-card-body">
        {renaming ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setRenaming(false);
              if (name.trim() && name !== doc.name) run(() => renameProject(doc.id, name.trim()))();
            }}
          >
            <input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} onBlur={(e) => e.currentTarget.form?.requestSubmit()} />
          </form>
        ) : (
          <h3 title={doc.name}>{doc.name}</h3>
        )}
        <p className="muted small">
          {getTemplate(doc.templateId).name} · {new Date(doc.updatedAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
        </p>
      </div>
      <div className="project-card-menu">
        <button
          type="button"
          className="icon-btn"
          aria-label="Ações"
          aria-expanded={menu}
          onClick={(e) => {
            e.stopPropagation();
            setMenu((m) => !m);
          }}
        >
          <MoreHorizontal size={16} />
        </button>
        {menu && (
          <div className="menu" role="menu" onClick={(e) => e.stopPropagation()}>
            <button type="button" role="menuitem" onClick={() => { setMenu(false); setRenaming(true); }}>
              <Pencil size={14} /> Renomear
            </button>
            <button type="button" role="menuitem" onClick={run(() => duplicateProject(doc.id))}>
              <Copy size={14} /> Duplicar
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={run(async () => downloadBlob(await exportProjectFile(doc), `${safeFilename(doc.name)}.json`))}
            >
              <Download size={14} /> Exportar JSON
            </button>
            <button
              type="button"
              role="menuitem"
              className="danger"
              onClick={run(async () => {
                if (confirm(`Excluir “${doc.name}”? Esta ação não pode ser desfeita.`)) await deleteProject(doc.id);
              })}
            >
              <Trash2 size={14} /> Excluir
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
