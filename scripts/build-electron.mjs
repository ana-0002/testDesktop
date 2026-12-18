import { build } from 'esbuild';
import { mkdir } from 'node:fs/promises';

await mkdir('dist/electron', { recursive: true });
await build({
  entryPoints: ['electron/main.ts'],
  outfile: 'dist/electron/main.cjs',
  bundle: true,
  platform: 'node',
  target: 'node16',
  format: 'cjs',
  external: ['electron'],
});
await build({
  entryPoints: ['src/preload/preload.ts'],
  outfile: 'dist/electron/preload.cjs',
  bundle: true,
  platform: 'node',
  target: 'node16',
  format: 'cjs',
  external: ['electron'],
});
