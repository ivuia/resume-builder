import type { LucideIcon } from 'lucide-react';
import type { ResumeDocument } from '../core/schema';

/**
 * Export mechanisms are interchangeable: each one only has to implement this
 * interface and be listed in `export/index.ts` to appear in the export menu.
 * Everything runs in the browser; nothing is sent anywhere.
 */
export interface DocumentExporter {
  id: string;
  label: string;
  /** Short explanation shown in the export menu. */
  description: string;
  icon: LucideIcon;
  /** Menu section. */
  group: 'document' | 'text' | 'data';
  export: (doc: ResumeDocument) => Promise<void>;
}
