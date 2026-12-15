import { printExporter } from './printExporter';
import type { DocumentExporter } from './types';

export const EXPORTERS: DocumentExporter[] = [printExporter];
export const defaultExporter = printExporter;
