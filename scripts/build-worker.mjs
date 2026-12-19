import { build } from 'esbuild';
import { copyFile, mkdir } from 'node:fs/promises';

await mkdir('build-worker', { recursive: true });
await mkdir('resources/worker', { recursive: true });
await build({
  entryPoints: ['electron/worker/task.ts'],
  outfile: 'build-worker/task.cjs',
  bundle: true,
  platform: 'node',
  target: 'node16',
  format: 'cjs',
  external: ['electron'],
});
await copyFile('build-worker/task.cjs', 'resources/worker/task.cjs');
