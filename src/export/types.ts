import type { ResumeDocument } from '../core/schema';

/**
 * Export mechanisms are interchangeable. The first one uses the browser's
 * print engine; a future exporter (e.g. a client-side PDF generator) only has
 * to implement this interface and be added to `export/index.ts`.
 */
export interface DocumentExporter {
  id: string;
  label: string;
  description: string;
  export: (doc: ResumeDocument) => Promise<void>;
}
