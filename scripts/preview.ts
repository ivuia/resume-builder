/** Serves dist/ locally to check the production build: bun run preview */
import { join } from 'node:path';

const dist = join(import.meta.dir, '..', 'dist');
const port = Number(process.env.PORT ?? 4173);

Bun.serve({
  port,
  async fetch(req) {
    const path = decodeURIComponent(new URL(req.url).pathname);
    const file = Bun.file(join(dist, path.endsWith('/') ? path + 'index.html' : path));
    if (await file.exists()) return new Response(file);
    return new Response(Bun.file(join(dist, 'index.html')));
  },
});
console.log(`Preview em http://localhost:${port}`);
