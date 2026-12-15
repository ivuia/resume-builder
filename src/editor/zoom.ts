import { PAGE_SIZES } from '../engine/theme';
import { useEditor } from './store';

const MM_TO_PX = 96 / 25.4;
/** Automatic fitting never magnifies past this, so text never looks blown up on very wide screens. */
const FIT_MAX = 1.5;

/** Zoom at which one page fills the canvas width (with breathing room). */
export function computeFitZoom(): number | null {
  const canvas = document.querySelector<HTMLElement>('.canvas');
  const doc = useEditor.getState().doc;
  if (!canvas || !doc) return null;
  const style = getComputedStyle(canvas);
  const available = canvas.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  if (available <= 0) return null;
  const pageWidth = PAGE_SIZES[doc.page.format].width * MM_TO_PX;
  return Math.max(0.3, Math.min(FIT_MAX, Math.floor((available / pageWidth) * 100) / 100));
}

export function fitNow() {
  const z = computeFitZoom();
  if (z) useEditor.getState().setFitZoom(z);
}

export const ZOOM_PRESETS = [0.5, 0.75, 1, 1.25, 1.5, 2];
