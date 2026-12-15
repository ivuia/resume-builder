import type { Theme } from '../core/schema';
import { actions, useEditor } from './store';

/**
 * "Preencher página": finds the largest text size and spacing at which every
 * page still fits, so free space at the bottom is used and nothing is cut.
 *
 * Text size and spacing move together along one parameter t ∈ [-1, 1]:
 * t = 0 keeps the current theme, t = 1 is the maximum, t = -1 the minimum.
 * A binary search renders each candidate on the canvas and measures it; the
 * result is committed once, as a single undoable change.
 */

export const LIMITS = {
  fontScale: { min: 0.78, max: 1.3 },
  spacing: { min: 0.5, max: 2.2 },
  lineHeight: { min: 0.88, max: 1.2 },
};

function lerp(from: number, to: number, t: number) {
  return from + (to - from) * t;
}

function candidate(base: Theme, t: number): Theme {
  const pick = (key: keyof typeof LIMITS) => {
    const v = base[key];
    const target = t >= 0 ? Math.max(v, LIMITS[key].max) : Math.min(v, LIMITS[key].min);
    return Math.round(lerp(v, target, Math.abs(t)) * 1000) / 1000;
  };
  // Spacing absorbs most of the change; text grows more gently.
  return {
    ...base,
    spacing: pick('spacing'),
    fontScale: Math.round(lerp(base.fontScale, pick('fontScale'), 0.6) * 1000) / 1000,
    lineHeight: Math.round(lerp(base.lineHeight, pick('lineHeight'), 0.35) * 1000) / 1000,
  };
}

const frames = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

/** True when any visible block on the canvas goes past its region's bottom edge. */
function canvasOverflows(): boolean {
  const regions = document.querySelectorAll<HTMLElement>('.canvas .rb-page .rb-region');
  for (const region of Array.from(regions)) {
    const limit = region.getBoundingClientRect().bottom + 0.5;
    for (const b of Array.from(region.querySelectorAll<HTMLElement>(':scope > .rb-block'))) {
      if (b.getBoundingClientRect().bottom > limit) return true;
    }
  }
  return false;
}

export type FitResult = 'filled' | 'shrunk' | 'unchanged' | 'impossible';

export async function fitToPage(): Promise<FitResult> {
  const state = useEditor.getState();
  const original = state.doc;
  if (!original) return 'unchanged';
  const base = original.theme;

  const tryT = async (t: number) => {
    useEditor.setState({ doc: { ...original, theme: candidate(base, t) } });
    await frames();
    return !canvasOverflows();
  };

  let lo: number;
  let hi: number;
  if (await tryT(0)) {
    // Fits now: grow as much as possible.
    if (await tryT(1)) {
      lo = 1;
      hi = 1;
    } else {
      lo = 0;
      hi = 1;
    }
  } else {
    // Overflows: shrink as little as possible.
    if (!(await tryT(-1))) {
      useEditor.setState({ doc: original });
      return 'impossible';
    }
    lo = -1;
    hi = 0;
  }
  for (let i = 0; i < 9 && hi - lo > 0.004; i++) {
    const mid = (lo + hi) / 2;
    if (await tryT(mid)) lo = mid;
    else hi = mid;
  }
  // Restore the original document, then commit the result as one history step.
  useEditor.setState({ doc: original });
  const result = candidate(base, lo);
  const changed = result.spacing !== base.spacing || result.fontScale !== base.fontScale || result.lineHeight !== base.lineHeight;
  if (!changed) return 'unchanged';
  actions.setTheme(result);
  return lo > 0 ? 'filled' : 'shrunk';
}
