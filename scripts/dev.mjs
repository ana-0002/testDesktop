import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { build } from 'esbuild';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import http from 'node:http';

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const check = spawn(npmCommand, ['run', 'check:frozen-stack'], { stdio: 'inherit' });
const [checkCode] = await once(check, 'exit');
if (checkCode !== 0) process.exit(checkCode ?? 1);

const workerBuild = spawn(npmCommand, ['run', 'build:worker'], { stdio: 'inherit' });
const [workerBuildCode] = await once(workerBuild, 'exit');
if (workerBuildCode !== 0) process.exit(workerBuildCode ?? 1);

await mkdir('dist/electron', { recursive: true });
await build({ entryPoints: ['electron/main.ts'], outfile: 'dist/electron/main.cjs', bundle: true, platform: 'node', target: 'node16', format: 'cjs', external: ['electron'] });
await build({ entryPoints: ['src/preload/preload.ts'], outfile: 'dist/electron/preload.cjs', bundle: true, platform: 'node', target: 'node16', format: 'cjs', external: ['electron'] });

const vite = spawn(process.execPath, [resolve('node_modules/vite/bin/vite.js'), '--host', '127.0.0.1'], { stdio: 'inherit' });

const serverReady = async () => {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const ready = await new Promise((resolve) => {
      const request = http.get('http://127.0.0.1:5173/', { headers: { accept: 'text/html' } }, (response) => {
        const chunks = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('end', () => {
          const html = Buffer.concat(chunks).toString('utf8');
          resolve(response.statusCode === 200
            && html.includes('/@vite/client')
            && html.includes('/src/renderer/main.tsx'));
        });
      });
      request.setTimeout(500, () => request.destroy());
      request.once('error', () => resolve(false));
    });
    if (ready) return;
    if (vite.exitCode !== null) throw new Error('Vite خرج قبل ما يجهز واجهة التطوير.');
    await delay(100);
  }
  throw new Error('خادم Vite لم يبدأ خلال المهلة المحددة.');
};

let electron;
try {
  await serverReady();
  electron = spawn(process.execPath, [resolve('node_modules/electron/cli.js'), '.'], {
    stdio: 'inherit',
    env: { ...process.env, LAB_RENDERER_URL: 'http://127.0.0.1:5173' },
  });
  const [code] = await once(electron, 'exit');
  process.exitCode = code ?? 1;
} finally {
  vite.kill();
  if (electron && electron.exitCode === null) electron.kill();
}
