import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';

/*
 * Small helpers for the transitions adapted from transitions.dev
 * (https://transitions.dev/library.html). The CSS lives in styles/motion.css.
 */

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Keeps something mounted while it plays its exit (menu dropdown pattern):
 * `closing` is true for `exitMs` after `open` turns false.
 */
export function usePresence(open: boolean, exitMs: number) {
  const [mounted, setMounted] = useState(open);
  useEffect(() => {
    if (open) {
      setMounted(true);
      return;
    }
    if (!mounted) return;
    if (reduced()) {
      setMounted(false);
      return;
    }
    const t = setTimeout(() => setMounted(false), exitMs);
    return () => clearTimeout(t);
  }, [open, exitMs, mounted]);
  return { mounted: open || mounted, closing: !open && mounted };
}

/**
 * Tabs sliding: one pill that travels under the active option of its parent
 * (the option marked aria-selected or aria-checked). Drop it in as the
 * first child of a segmented control.
 */
export function SlidingPill() {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const pill = ref.current;
    const bar = pill?.parentElement;
    if (!pill || !bar) return;
    const place = (animate: boolean) => {
      const active = bar.querySelector<HTMLElement>('[aria-selected="true"], [aria-checked="true"]');
      if (!active) {
        pill.style.opacity = '0';
        return;
      }
      if (!animate) pill.style.transition = 'none';
      pill.style.opacity = '1';
      pill.style.width = `${active.offsetWidth}px`;
      pill.style.height = `${active.offsetHeight}px`;
      pill.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
      if (!animate) {
        void pill.offsetWidth; // commit the jump before transitions come back
        pill.style.transition = '';
      }
    };
    place(pill.dataset.ready === 'true');
    pill.dataset.ready = 'true';
    // Selection changes re-render the options; size changes snap without animating.
    const mo = new MutationObserver(() => place(true));
    mo.observe(bar, { subtree: true, attributes: true, attributeFilter: ['aria-selected', 'aria-checked'] });
    const ro = new ResizeObserver(() => place(false));
    ro.observe(bar);
    return () => {
      mo.disconnect();
      ro.disconnect();
    };
  }, []);
  return <span ref={ref} className="t-pill" aria-hidden="true" />;
}

/** Text states swap: the old text rises out with a blur, the new one rises in. */
export function SwapText({ text, className = '' }: { text: string; className?: string }) {
  const [shown, setShown] = useState(text);
  const [phase, setPhase] = useState<'idle' | 'exit' | 'enter'>('idle');
  useEffect(() => {
    if (text === shown) return;
    if (reduced()) {
      setShown(text);
      return;
    }
    setPhase('exit');
    const t = setTimeout(() => {
      setShown(text);
      setPhase('enter');
    }, 150);
    return () => clearTimeout(t);
  }, [text, shown]);
  useLayoutEffect(() => {
    if (phase !== 'enter') return;
    const id = requestAnimationFrame(() => setPhase('idle'));
    return () => cancelAnimationFrame(id);
  }, [phase]);
  const cls = phase === 'exit' ? ' is-exit' : phase === 'enter' ? ' is-enter-start' : '';
  return <span className={`t-text-swap${cls} ${className}`}>{shown}</span>;
}

/**
 * Number subtle change: only the digits that changed slide (up when the
 * number grows, down when it shrinks), with a light blur.
 */
export function SubtleNumber({ value, suffix = '' }: { value: number; suffix?: string }) {
  const prev = useRef(value);
  const [state, setState] = useState({ from: value, to: value, key: 0 });
  useEffect(() => {
    if (value === prev.current) return;
    setState((s) => ({ from: prev.current, to: value, key: s.key + 1 }));
    prev.current = value;
    // Once the digits have landed, drop the outgoing ones so the DOM holds only the value.
    const t = setTimeout(() => setState((s) => ({ ...s, from: s.to })), 480);
    return () => clearTimeout(t);
  }, [value]);
  const to = String(state.to);
  const from = String(state.from).padStart(to.length, ' ');
  const dir = state.to >= state.from ? 1 : -1;
  return (
    <span key={state.key} className={'t-subtle-number' + (state.key ? ' is-animating' : '')} style={{ ['--subtle-dir' as string]: dir }}>
      {to.split('').map((d, i) => {
        const old = from.slice(-to.length)[i];
        return old === d ? (
          <span key={i}>{d}</span>
        ) : (
          <span key={i} className="t-subtle-slot">
            <span className="t-subtle-old" aria-hidden="true">
              {old?.trim()}
            </span>
            <span className="t-subtle-new">{d}</span>
          </span>
        );
      })}
      {suffix}
    </span>
  );
}

/** Icon swap: the incoming icon scales up from a blur while the other one leaves. */
export function IconSwap({ on, a, b }: { on: boolean; a: ReactNode; b: ReactNode }) {
  return (
    <span className="t-icon-swap" data-state={on ? 'b' : 'a'}>
      <span className="t-icon" data-icon="a">
        {a}
      </span>
      <span className="t-icon" data-icon="b">
        {b}
      </span>
    </span>
  );
}

type DocWithVT = Document & {
  startViewTransition?: (arg: (() => void) | { update: () => void; types?: string[] }) => { finished: Promise<void> };
};

/**
 * Runs a state update inside a View Transition when the browser has them and
 * motion is allowed; otherwise just runs it. `type` lands on <html> as
 * data-vt so CSS can pick the animation (forward / back / theme / list).
 */
export function withViewTransition(update: () => void, type = 'default') {
  const d = document as DocWithVT;
  if (!d.startViewTransition || reduced()) {
    update();
    return;
  }
  const root = document.documentElement;
  root.dataset.vt = type;
  // React must commit inside the callback, or the "new" snapshot is stale.
  const t = d.startViewTransition(() => flushSync(update));
  t.finished.finally(() => {
    if (root.dataset.vt === type) delete root.dataset.vt;
  });
}

const FLIP_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

/**
 * FLIP: measures the elements matching `selector` (keyed by data-flip-id),
 * applies the update, then glides each survivor from its old place to the
 * new one. Unlike a view transition it stays clipped by scroll containers.
 * Elements living under CSS `zoom` are corrected with currentCSSZoom.
 */
export function flip(selector: string, update: () => void, enter?: Keyframe[]) {
  if (reduced()) {
    update();
    return;
  }
  const before = new Map<string, DOMRect>();
  document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
    if (el.dataset.flipId) before.set(el.dataset.flipId, el.getBoundingClientRect());
  });
  flushSync(update);
  document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
    const was = el.dataset.flipId ? before.get(el.dataset.flipId) : undefined;
    if (!was) {
      // Newcomers play `enter`, or their own CSS entrance.
      if (enter) el.animate(enter, { duration: 400, easing: FLIP_EASE, delay: 80, fill: 'backwards' });
      return;
    }
    const now = el.getBoundingClientRect();
    const z = (el as HTMLElement & { currentCSSZoom?: number }).currentCSSZoom ?? 1;
    const dx = (was.left - now.left) / z;
    const dy = (was.top - now.top) / z;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
    el.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: 400, easing: FLIP_EASE });
  });
}
