import { useSyncExternalStore } from 'react';
import { withViewTransition } from './ui/motion';

/**
 * Hash-based routing: GitHub Pages serves a single static index.html, so
 * routes live after the "#" and never hit the server.
 *
 *   #/            → project list
 *   #/edit/:id    → editor
 *
 * Route changes run inside a view transition (Page side-by-side, from
 * transitions.dev): the editor slides in from the right, going back slides
 * the list in from the left.
 */
export type Route = { name: 'projects' } | { name: 'editor'; id: string };

function parse(hash: string): Route {
  const path = hash.replace(/^#/, '') || '/';
  const edit = path.match(/^\/edit\/([^/]+)$/);
  if (edit) return { name: 'editor', id: decodeURIComponent(edit[1]!) };
  return { name: 'projects' };
}

let current = window.location.hash;
const listeners = new Set<() => void>();

function commit(hash: string) {
  if (hash === current) return;
  const dir = parse(hash).name === 'editor' ? 'forward' : 'back';
  withViewTransition(() => {
    current = hash;
    listeners.forEach((l) => l());
  }, dir);
}

// Back / forward buttons and hand-edited URLs.
window.addEventListener('hashchange', () => commit(window.location.hash));

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => current);
  return parse(hash);
}

export function navigate(route: Route) {
  const hash = route.name === 'editor' ? `#/edit/${encodeURIComponent(route.id)}` : '#/';
  if (hash === window.location.hash) return;
  // pushState does not fire hashchange, so the transition runs exactly once.
  history.pushState(null, '', hash);
  commit(hash);
}
