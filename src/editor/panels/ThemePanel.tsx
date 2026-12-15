import { useState } from 'react';
import { Maximize, RotateCcw } from 'lucide-react';
import { FONT_OPTIONS } from '../../core/fonts';
import type { ThemeColors } from '../../core/schema';
import { ColorInput, FieldGroup, Range, Select } from '../fields';
import { fitToPage, LIMITS, type FitResult } from '../autofit';
import { actions, useEditor } from '../store';

const COLOR_FIELDS: { key: keyof ThemeColors; label: string }[] = [
  { key: 'accent', label: 'Destaque' },
  { key: 'panel', label: 'Painel (sidebar)' },
  { key: 'panelText', label: 'Texto do painel' },
  { key: 'text', label: 'Texto' },
  { key: 'muted', label: 'Texto secundário' },
  { key: 'rule', label: 'Linhas' },
  { key: 'page', label: 'Fundo da página' },
];

const PALETTES: { name: string; colors: Partial<ThemeColors> }[] = [
  { name: 'Grafite', colors: { accent: '#2e3a46', panel: '#2e3a46', panelText: '#f3f5f7' } },
  { name: 'Marinho', colors: { accent: '#1d3557', panel: '#1d3557', panelText: '#f1f5fb' } },
  { name: 'Floresta', colors: { accent: '#2d4a3e', panel: '#2d4a3e', panelText: '#f1f6f3' } },
  { name: 'Vinho', colors: { accent: '#6b2737', panel: '#4a1c27', panelText: '#fbf2f4' } },
  { name: 'Petróleo', colors: { accent: '#1f6f78', panel: '#123c42', panelText: '#eef8f8' } },
  { name: 'Areia', colors: { accent: '#8a6a43', panel: '#efe7da', panelText: '#2b2620' } },
  { name: 'Preto', colors: { accent: '#111111', panel: '#111111', panelText: '#ffffff' } },
];

export function ThemePanel() {
  const theme = useEditor((s) => s.doc!.theme);
  return (
    <div className="theme-panel">
      <FitToPage />
      <FieldGroup title="Paletas">
        <div className="palette-grid">
          {PALETTES.map((p) => (
            <button
              key={p.name}
              type="button"
              className="palette"
              title={p.name}
              onClick={() => actions.updateTheme((t) => Object.assign(t.colors, p.colors))}
            >
              <span className="palette-swatch" style={{ background: p.colors.panel }}>
                <span style={{ background: p.colors.accent }} />
              </span>
              <span className="palette-name">{p.name}</span>
            </button>
          ))}
        </div>
      </FieldGroup>

      <FieldGroup title="Cores">
        {COLOR_FIELDS.map((f) => (
          <ColorInput
            key={f.key}
            label={f.label}
            value={theme.colors[f.key]}
            onChange={(v) =>
              actions.updateTheme((t) => {
                t.colors[f.key] = v;
              }, `color.${f.key}`)
            }
          />
        ))}
      </FieldGroup>

      <FieldGroup title="Tipografia">
        <Select
          label="Fonte dos títulos"
          value={theme.fonts.heading}
          options={FONT_OPTIONS.map((f) => ({ value: f.id, label: f.label }))}
          onChange={(v) => actions.updateTheme((t) => void (t.fonts.heading = v))}
        />
        <Select
          label="Fonte do texto"
          value={theme.fonts.body}
          options={FONT_OPTIONS.map((f) => ({ value: f.id, label: f.label }))}
          onChange={(v) => actions.updateTheme((t) => void (t.fonts.body = v))}
        />
        <Range
          label="Tamanho do texto"
          value={theme.fontScale}
          min={LIMITS.fontScale.min}
          max={LIMITS.fontScale.max}
          step={0.01}
          format={(v) => `${Math.round(v * 100)}%`}
          onChange={(v) => actions.updateTheme((t) => void (t.fontScale = v), 'fontScale')}
        />
        <Range
          label="Altura de linha"
          value={theme.lineHeight}
          min={0.85}
          max={1.35}
          step={0.01}
          format={(v) => `${Math.round(v * 100)}%`}
          onChange={(v) => actions.updateTheme((t) => void (t.lineHeight = v), 'lineHeight')}
        />
      </FieldGroup>

      <FieldGroup title="Espaçamento">
        <Range
          label="Espaçamento geral"
          value={theme.spacing}
          min={LIMITS.spacing.min}
          max={LIMITS.spacing.max}
          step={0.01}
          format={(v) => `${Math.round(v * 100)}%`}
          onChange={(v) => actions.updateTheme((t) => void (t.spacing = v), 'spacing')}
        />
      </FieldGroup>

      <button type="button" className="btn btn-ghost btn-block" onClick={() => actions.resetTheme()}>
        <RotateCcw size={14} /> Restaurar estilo do template
      </button>
    </div>
  );
}

const FIT_MESSAGES: Record<FitResult, string> = {
  filled: 'Texto e espaçamento aumentados para ocupar a página.',
  shrunk: 'Texto e espaçamento reduzidos para nada ficar cortado.',
  unchanged: 'O layout já está no ponto ideal.',
  impossible: 'O conteúdo não cabe nem no tamanho mínimo. Mova parte dele para outra página.',
};

/** Uses the free space at the bottom of the page (or removes overflow) in one click. */
function FitToPage() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  return (
    <div className="fit-card">
      <button
        type="button"
        className="btn btn-primary btn-block"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setMessage('');
          try {
            setMessage(FIT_MESSAGES[await fitToPage()]);
          } finally {
            setBusy(false);
          }
        }}
      >
        <Maximize size={15} /> {busy ? 'Ajustando…' : 'Preencher página'}
      </button>
      <p className="field-hint">{message || 'Ajusta texto e espaçamento para ocupar o espaço livre sem cortar conteúdo. Dá para desfazer (Ctrl+Z).'}</p>
    </div>
  );
}
