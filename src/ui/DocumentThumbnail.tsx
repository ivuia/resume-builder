import type { ResumeDocument } from '../core/schema';
import { DocumentRenderer } from '../engine/DocumentRenderer';
import { PAGE_SIZES } from '../engine/theme';

const MM_TO_PX = 96 / 25.4;

/** Live, scaled-down render of a document's first page. */
export function DocumentThumbnail({ doc, width }: { doc: ResumeDocument; width: number }) {
  const size = PAGE_SIZES[doc.page.format];
  const scale = width / (size.width * MM_TO_PX);
  return (
    <div className="thumb" style={{ width, height: size.height * MM_TO_PX * scale }} aria-hidden="true">
      <div className="thumb-inner" style={{ transform: `scale(${scale})` }}>
        <DocumentRenderer doc={doc} mode="preview" pages={doc.pages.slice(0, 1)} />
      </div>
    </div>
  );
}
