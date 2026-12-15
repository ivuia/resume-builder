import { Check } from 'lucide-react';
import type { ResumeDocument } from '../../core/schema';
import { applyTemplatePresets, remapPages } from '../../engine/layout';
import { TEMPLATES, getTemplate } from '../../templates/registry';
import { DocumentThumbnail } from '../../ui/DocumentThumbnail';
import { actions, useEditor } from '../store';

export function TemplatesPanel() {
  const doc = useEditor((s) => s.doc)!;
  return (
    <div className="templates-panel">
      <p className="muted small">
        Trocar de template mantém todo o conteúdo. A disposição, as cores, as fontes e o estilo dos componentes passam a seguir o novo template (Ctrl+Z desfaz).
      </p>
      {TEMPLATES.map((t) => {
        const active = t.id === doc.templateId;
        // Preview the user's own content with this template.
        const preview = active ? doc : previewWith(doc, t.id);
        return (
          <button
            key={t.id}
            type="button"
            className={'template-option' + (active ? ' is-active' : '')}
            onClick={() => !active && actions.setTemplate(t.id)}
            aria-pressed={active}
          >
            <DocumentThumbnail doc={preview} width={232} />
            <span className="template-option-name">
              {active && <Check size={14} />} {t.name}
            </span>
            <span className="template-option-desc">{t.description}</span>
          </button>
        );
      })}
      <p className="muted small">Em breve: Classic Professional, Modern Minimal, Academic e Developer Portfolio.</p>
    </div>
  );
}

/** The user's own content rendered with another template, as a switch would. */
function previewWith(doc: ResumeDocument, templateId: string): ResumeDocument {
  const template = getTemplate(templateId);
  const copy: ResumeDocument = { ...doc, blocks: structuredClone(doc.blocks), templateId, theme: template.defaultTheme };
  copy.pages = remapPages(copy, template);
  applyTemplatePresets(copy, template);
  return copy;
}
