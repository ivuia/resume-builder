import { useSyncExternalStore } from 'react';

/**
 * Hash-based routing: GitHub Pages serves a single static index.html, so
 * routes live after the "#" and never hit the server.
 *
 *   #/            → project list
 *   #/edit/:id    → editor
 */
export type Route = { name: 'projects' } | { name: 'editor'; id: string };

function parse(hash: string): Route {
  const path = hash.replace(/^#/, '') || '/';
  const edit = path.match(/^\/edit\/([^/]+)$/);
  if (edit) return { name: 'editor', id: decodeURIComponent(edit[1]!) };
  return { name: 'projects' };
}

function subscribe(cb: () => void) {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  return parse(hash);
}

export function navigate(route: Route) {
  window.location.hash = route.name === 'editor' ? `/edit/${encodeURIComponent(route.id)}` : '/';
}
