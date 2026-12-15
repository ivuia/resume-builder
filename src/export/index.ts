import { htmlExporter } from './htmlExporter';
import { pngExporter } from './imageExporter';
import { jsonResumeExporter, projectExporter } from './jsonResume';
import { printExporter } from './printExporter';
import { markdownExporter, plainTextExporter } from './text';
import type { DocumentExporter } from './types';

export const EXPORTERS: DocumentExporter[] = [
  printExporter,
  pngExporter,
  htmlExporter,
  plainTextExporter,
  markdownExporter,
  jsonResumeExporter,
  projectExporter,
];
export const defaultExporter = printExporter;

export const EXPORT_GROUPS: { id: DocumentExporter['group']; label: string }[] = [
  { id: 'document', label: 'Documento' },
  { id: 'text', label: 'Texto' },
  { id: 'data', label: 'Dados' },
];
