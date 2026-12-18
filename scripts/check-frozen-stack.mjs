import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const required = {
  electron: '22.3.27',
  react: '18.2.0',
  'react-dom': '18.2.0',
  vite: '4.5.14',
  tailwindcss: '3.4.17',
  typescript: '5.4.5',
  'react-resizable-panels': '2.1.7',
};
const problems = [];

if (!/^v16\.17\.\d+$/.test(process.version)) {
  problems.push(`نسخة Node الحالية ${process.version}؛ المطلوب Node 16.17.x`);
}

for (const [name, version] of Object.entries(required)) {
  const actual = manifest.dependencies?.[name] ?? manifest.devDependencies?.[name];
  if (actual !== version) problems.push(`${name}: المطلوب ${version} والموجود ${actual ?? 'غير مثبت'}`);
}

for (const [section, dependencies] of Object.entries({
  dependencies: manifest.dependencies ?? {},
  devDependencies: manifest.devDependencies ?? {},
})) {
  for (const [name, version] of Object.entries(dependencies)) {
    if (typeof version !== 'string' || /^(\^|~|latest$|\*)/.test(version)) {
      problems.push(`${section}.${name}: نطاق نسخة غير مقفول (${version})`);
    }
  }
}

if (manifest.engines?.node !== '16.17.x') problems.push('engines.node لازم يساوي 16.17.x');

if (problems.length) {
  console.error(`فشل فحص الستاك المجمّد:\n- ${problems.join('\n- ')}`);
  process.exitCode = 1;
} else {
  console.log('الستاك الأساسي مقفول على النسخ المطلوبة.');
}
