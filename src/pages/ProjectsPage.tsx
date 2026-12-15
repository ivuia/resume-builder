import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Copy, Download, FilePlus2, Languages, MoreHorizontal, Pencil, ShieldCheck, Trash2 } from 'lucide-react';
import { createBlankDocument, createSampleDocument } from '../core/factory';
import type { ResumeDocument } from '../core/schema';
import { DEFAULT_LOCALE, LOCALES, type Locale } from '../i18n/document';
import { downloadBlob, exportProjectFile, safeFilename } from '../persistence/projectFile';
import { deleteProject, duplicateProject, loadAllProjects, renameProject, saveProject } from '../persistence/projects';
import { navigate } from '../router';
import { TEMPLATES, getTemplate } from '../templates/registry';
import { DocumentThumbnail } from '../ui/DocumentThumbnail';
import { ThemeToggle } from '../ui/ThemeToggle';
import { GithubIcon } from '../ui/GithubIcon';
import { confirmDialog } from '../ui/ConfirmDialog';
import { toast } from '@/components/ui/notchset/toast';
import { SkeletonRoot, SkeletonSlot } from '@/components/ui/notchset/skeleton';
import { useDelayed } from '../ui/useDelayed';
import { SlidingPill, flip, usePresence } from '../ui/motion';

const REPO_URL = 'https://github.com/ivuia/resume-builder';
const LOCALE_KEY = 'rb:new-doc-locale';

function initialLocale(): Locale {
  const saved = localStorage.getItem(LOCALE_KEY);
  return LOCALES.some((l) => l.id === saved) ? (saved as Locale) : DEFAULT_LOCALE;
}

export function ProjectsPage() {
  const [projects, setProjects] = useState<ResumeDocument[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  const setLocale = (l: Locale) => {
    localStorage.setItem(LOCALE_KEY, l);
    setLocaleState(l);
  };

  // After the first load, list changes (delete, duplicate, undo) glide:
  // the other cards slide into their new places instead of jumping.
  const loaded = useRef(false);
  const refresh = () =>
    loadAllProjects()
      .then((list) => {
        if (!loaded.current) {
          loaded.current = true;
          setProjects(list);
        } else flip('.project-card[data-flip-id]', () => setProjects(list));
      })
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

  // Template previews use the sample content in the chosen language.
  const samples = useMemo(() => TEMPLATES.map((t) => createSampleDocument(t.id, locale)), [locale]);
  const first = TEMPLATES[0]!;
  const hasProjects = !!projects && projects.length > 0;
  // IndexedDB usually answers in a few ms: only show placeholders if it doesn't.
  const slowLoad = useDelayed(projects === null, 300);

  const projectsSection = (
    <section className="home-section" aria-labelledby="projects-title">
      <div className="home-section-head">
        <div>
          <h2 id="projects-title">Seus projetos</h2>
          <p>Salvos só neste navegador. Exporte o arquivo de projeto para ter um backup.</p>
        </div>
      </div>
      {projects === null ? (
        <div className="project-grid" aria-busy="true" aria-label="Carregando projetos">
          {[0, 1, 2].map((i) => (
            <SkeletonRoot key={i} loading className="project-card project-card--skeleton">
              <SkeletonSlot height={196} bar={180} width="62%">{null}</SkeletonSlot>
              <div className="project-card-body">
                <SkeletonSlot height={20} bar={12} width="70%">{null}</SkeletonSlot>
                <SkeletonSlot height={18} bar={10} width="48%">{null}</SkeletonSlot>
              </div>
            </SkeletonRoot>
          ))}
        </div>
      ) : (
        <div className="project-grid">
          {projects.map((p, i) => (
            <ProjectCard key={p.id} doc={p} index={i} onChange={refresh} />
          ))}
        </div>
      )}
    </section>
  );

  return (
    <div className="home">
      <header className="home-header">
        <a className="home-brand" href="#/" aria-label="Resume Builder — início">
          <span className="brand-mark" aria-hidden="true">
            <BrandGlyph />
          </span>
          <span className="home-brand-name">Resume Builder</span>
        </a>
        <div className="home-header-actions">
          <ThemeToggle />
          <a className="icon-btn" href={REPO_URL} target="_blank" rel="noreferrer noopener" title="Código-fonte no GitHub" aria-label="Código-fonte no GitHub">
            <GithubIcon />
          </a>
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

        {(hasProjects || slowLoad) && projectsSection}

        <section className="home-section" aria-labelledby="templates-title">
          <div className="home-section-head">
            <div>
              <h2 id="templates-title">Comece por um template</h2>
              <p>Dá para trocar de template a qualquer momento sem perder o conteúdo.</p>
            </div>
            <div className="locale-picker" role="radiogroup" aria-label="Idioma do novo currículo">
              <span className="locale-picker-label">
                <Languages size={14} /> Idioma do currículo
              </span>
              <div className="segmented">
                <SlidingPill />
                {LOCALES.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    role="radio"
                    aria-checked={locale === l.id}
                    className={'segmented-item' + (locale === l.id ? ' is-active' : '')}
                    onClick={() => setLocale(l.id)}
                    title={l.label}
                  >
                    {l.short}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="template-grid">
            {samples.map((sample, i) => {
              const t = getTemplate(sample.templateId);
              return (
                <article key={t.id} className="template-card t-rise" style={{ '--i': i } as CSSProperties}>
                  <button type="button" className="template-card-stage" onClick={() => create(createSampleDocument(t.id, locale))} aria-label={`Criar com ${t.name}`}>
                    <DocumentThumbnail doc={sample} width={196} />
                  </button>
                  <div className="template-card-body">
                    <h3>{t.name}</h3>
                    <p>{t.description}</p>
                    <div className="template-card-actions">
                      <button type="button" className="btn btn-primary" onClick={() => create(createSampleDocument(t.id, locale))}>
                        Com exemplo
                      </button>
                      <button type="button" className="btn btn-ghost" onClick={() => create(createBlankDocument(t.id, locale))}>
                        Em branco
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
            <article className="template-card template-card--blank t-rise" style={{ '--i': samples.length } as CSSProperties}>
              <button type="button" className="template-card-stage template-card-stage--blank" onClick={() => create(createBlankDocument(first.id, locale))}>
                <span className="blank-sheet">
                  <FilePlus2 size={28} strokeWidth={1.4} />
                </span>
              </button>
              <div className="template-card-body">
                <h3>Do zero</h3>
                <p>Uma página vazia. Monte o currículo com os componentes da biblioteca.</p>
                <div className="template-card-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => create(createBlankDocument(first.id, locale))}>
                    Página em branco
                  </button>
                </div>
              </div>
            </article>
          </div>
          <p className="home-note">Em breve: Classic Professional, Modern Minimal, Academic e Developer Portfolio.</p>
        </section>

        {projects !== null && !hasProjects && (
          <section className="home-section">
            <div className="empty-state">
              <span className="empty-state-icon">
                <ShieldCheck size={18} />
              </span>
              <div>
                <strong>Seus currículos ficam com você.</strong>
                <p>Eles serão salvos aqui, neste navegador, sem conta e sem servidor.</p>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="home-footer">
        <span className="brand-mark brand-mark--sm" aria-hidden="true">
          <BrandGlyph />
        </span>
        <span>
          Resume Builder · código aberto (MIT) · seus dados nunca saem do navegador ·{' '}
          <a href={REPO_URL} target="_blank" rel="noreferrer noopener">
            GitHub
          </a>
        </span>
      </footer>
    </div>
  );
}

function BrandGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24">
      <rect x="3" y="2" width="18" height="20" rx="2.5" fill="currentColor" opacity="0.28" />
      <rect x="3" y="2" width="7" height="20" rx="2.5" fill="currentColor" />
      <circle cx="15.5" cy="8" r="1.7" fill="currentColor" />
      <circle cx="15.5" cy="14" r="1.7" fill="currentColor" />
    </svg>
  );
}

function ProjectCard({ doc, index, onChange }: { doc: ResumeDocument; index: number; onChange: () => void }) {
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(doc.name);
  const [menu, setMenu] = useState(false);
  const menuPresence = usePresence(menu, 150);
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
      .catch((e) => toast('Não deu certo', { tone: 'warn', meta: String(e?.message ?? e) }));
  };

  return (
    <article className="project-card t-rise" data-flip-id={doc.id} style={{ '--i': index } as CSSProperties}>
      <button type="button" className="project-card-preview" onClick={open} aria-label={`Abrir ${doc.name}`}>
        <DocumentThumbnail doc={doc} width={168} />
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
        <p>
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
        {menuPresence.mounted && (
          <div className={'menu' + (menuPresence.closing ? ' is-closing' : '')} role="menu" onClick={(e) => e.stopPropagation()}>
            <button type="button" role="menuitem" onClick={() => { setMenu(false); setRenaming(true); }}>
              <Pencil size={14} /> Renomear
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={run(async () => {
                await duplicateProject(doc.id);
                toast('Projeto duplicado', { meta: doc.name });
              })}
            >
              <Copy size={14} /> Duplicar
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={run(async () => {
                const file = `${safeFilename(doc.name)}.json`;
                downloadBlob(await exportProjectFile(doc), file);
                toast('Arquivo de projeto baixado', { meta: file });
              })}
            >
              <Download size={14} /> Exportar projeto
            </button>
            <button
              type="button"
              role="menuitem"
              className="danger"
              onClick={run(async () => {
                const ok = await confirmDialog({
                  kicker: 'Projeto · neste navegador',
                  title: `Excluir “${doc.name}”?`,
                  message: 'O projeto será apagado deste navegador. Dá para desfazer logo em seguida.',
                  confirmLabel: 'Excluir',
                  loadingLabel: 'Excluindo',
                  successLabel: 'Excluído',
                  danger: true,
                  action: () => deleteProject(doc.id),
                });
                if (!ok) return;
                toast('Projeto excluído', {
                  meta: doc.name,
                  duration: 8000,
                  action: {
                    label: 'Desfazer',
                    onClick: () => void saveProject(doc).then(onChange),
                    then: { title: 'Projeto restaurado', meta: doc.name },
                  },
                });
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
