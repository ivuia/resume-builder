/**
 * Font stacks available in the theme editor. Fonts are either bundled with
 * the app (see main.tsx) or installed on the system, so the app never depends
 * on an external font service.
 */
export interface FontOption {
  id: string;
  label: string;
  stack: string;
}

export const FONT_OPTIONS: FontOption[] = [
  { id: 'league-spartan', label: 'League Spartan', stack: '"League Spartan", Montserrat, "Segoe UI", Arial, sans-serif' },
  { id: 'questrial', label: 'Questrial', stack: 'Questrial, "Century Gothic", "Segoe UI", Arial, sans-serif' },
  {
    id: 'system-sans',
    label: 'Sans (sistema)',
    stack: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  },
  { id: 'helvetica', label: 'Helvetica / Arial', stack: '"Helvetica Neue", Helvetica, Arial, sans-serif' },
  { id: 'segoe', label: 'Segoe / Calibri', stack: '"Segoe UI", Calibri, Carlito, "Helvetica Neue", Arial, sans-serif' },
  { id: 'verdana', label: 'Verdana', stack: 'Verdana, "DejaVu Sans", Geneva, sans-serif' },
  { id: 'trebuchet', label: 'Trebuchet', stack: '"Trebuchet MS", "Lucida Grande", "Lucida Sans", sans-serif' },
  { id: 'georgia', label: 'Georgia', stack: 'Georgia, "DejaVu Serif", "Times New Roman", serif' },
  {
    id: 'garamond',
    label: 'Garamond',
    stack: '"EB Garamond", Garamond, "Garamond Premier Pro", "Palatino Linotype", "Book Antiqua", Georgia, serif',
  },
  { id: 'palatino', label: 'Palatino', stack: '"Palatino Linotype", Palatino, "Book Antiqua", "URW Palladio L", serif' },
  { id: 'times', label: 'Times', stack: '"Times New Roman", Times, "Liberation Serif", serif' },
  { id: 'mono', label: 'Monoespaçada', stack: 'ui-monospace, "Cascadia Code", "JetBrains Mono", Consolas, "Liberation Mono", monospace' },
];

export function fontStack(idOrStack: string): string {
  return FONT_OPTIONS.find((f) => f.id === idOrStack)?.stack ?? idOrStack;
}
