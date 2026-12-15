/**
 * Static production build with Bun's bundler (no Vite).
 *
 *   bun run build                      → dist/ with relative asset URLs
 *   BASE_PATH=/repo-name/ bun run build → absolute URLs under that base
 *
 * Relative URLs work on any GitHub Pages path (user site or project site)
 * because routing is hash-based, so BASE_PATH is optional.
 */
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import tailwind from 'bun-plugin-tailwind';

const root = join(import.meta.dir, '..');
const outdir = join(root, 'dist');
const basePath = normalizeBase(process.env.BASE_PATH);

await rm(outdir, { recursive: true, force: true });
await mkdir(outdir, { recursive: true });

const result = await Bun.build({
  entrypoints: [join(root, 'index.html')],
  outdir,
  target: 'browser',
  plugins: [tailwind],
  minify: true,
  sourcemap: 'linked',
  splitting: true,
  publicPath: basePath,
  naming: {
    entry: '[name].[ext]',
    chunk: 'assets/[name]-[hash].[ext]',
    asset: 'assets/[name]-[hash].[ext]',
  },
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

// GitHub Pages: skip Jekyll processing and serve the app for unknown paths.
await writeFile(join(outdir, '.nojekyll'), '');
await cp(join(outdir, 'index.html'), join(outdir, '404.html'));

let total = 0;
for (const out of result.outputs) {
  total += out.size;
  console.log(`  ${out.path.replace(outdir, 'dist').padEnd(60)} ${(out.size / 1024).toFixed(1).padStart(8)} KB`);
}
console.log(`\nBuild concluído (${(total / 1024).toFixed(0)} KB) · base: ${basePath || './ (relativa)'}`);

function normalizeBase(value: string | undefined): string {
  if (!value || value === '/' || value === './') return value === '/' ? '/' : '';
  return '/' + value.replace(/^\/+|\/+$/g, '') + '/';
}
