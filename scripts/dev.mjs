import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { build } from 'esbuild';
import { mkdir } from 'node:fs/promises';
import net from 'node:net';

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const check = spawn(npmCommand, ['run', 'check:frozen-stack'], { stdio: 'inherit' });
const [checkCode] = await once(check, 'exit');
if (checkCode !== 0) process.exit(checkCode ?? 1);

await mkdir('dist/electron', { recursive: true });
await build({ entryPoints: ['electron/main.ts'], outfile: 'dist/electron/main.cjs', bundle: true, platform: 'node', target: 'node16', format: 'cjs', external: ['electron'] });
await build({ entryPoints: ['src/preload/preload.ts'], outfile: 'dist/electron/preload.cjs', bundle: true, platform: 'node', target: 'node16', format: 'cjs', external: ['electron'] });

const vite = spawn(npmCommand, ['exec', '--', 'vite', '--host', '127.0.0.1'], { stdio: 'inherit' });
const electron = spawn(npmCommand, ['exec', '--', 'electron', '.'], {
  stdio: 'inherit',
  env: { ...process.env, LAB_RENDERER_URL: 'http://127.0.0.1:5173' },
});

const serverReady = async () => {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const connected = await new Promise((resolve) => {
      const socket = net.connect(5173, '127.0.0.1');
      socket.once('connect', () => { socket.destroy(); resolve(true); });
      socket.once('error', () => resolve(false));
    });
    if (connected) return;
    await delay(100);
  }
  throw new Error('خادم Vite لم يبدأ خلال المهلة المحددة.');
};

try {
  await serverReady();
  const [code] = await once(electron, 'exit');
  process.exitCode = code ?? 1;
} finally {
  vite.kill();
}
