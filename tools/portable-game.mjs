#!/usr/bin/env node
// The production game in one HTML file, separate from the short study and
// the normal static build. No file:// subrequests, service worker or server.
import { build } from 'vite';
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dest = resolve(process.argv[2] ?? 'dist/EVERETT.html');
process.env.EVERETT_WHOLE = '1';
const { output } = await build({
  root, publicDir: false, logLevel: 'error',
  build: {
    write: false, modulePreload: false, cssCodeSplit: false,
    rolldownOptions: { input: resolve(root, 'src/main.ts'), output: { codeSplitting: false } },
  },
});
const chunks = output.filter(f => f.type === 'chunk');
const css = output.filter(f => f.fileName.endsWith('.css'));
if (chunks.length !== 1 || chunks[0].imports.length || chunks[0].dynamicImports.length || !css.length)
  throw Error('The game was split across files. Inspect the Vite output before packing.');
const files = {};
for (const dir of ['matter', 'people']) {
  const base = resolve(root, 'public', dir);
  for (const f of (await readdir(base, { recursive: true })).sort()) {
    const mime = { '.webp': 'image/webp', '.bin': 'application/octet-stream' }[extname(f)];
    if (!mime) continue;
    files[dir + '/' + f.replaceAll('\\', '/')] = 'data:' + mime + ';base64,' + (await readFile(resolve(base, f))).toString('base64');
  }
}
const template = await readFile(resolve(root, 'index.html'), 'utf8');
const notice = await readFile(resolve(root, 'public/NOTICE.txt'), 'utf8');
const entry = '<script type="module" src="./src/main.ts"></script>';
if (!template.includes(entry)) throw Error('Cannot locate the game entry point.');
const safe = text => text.replace(/<(?=\/script|script|!--)/gi, '\\x3c');
const html = template
  .replace('</head>', () => '<style>' + css.map(f => f.source).join('\n') + '</style></head>')
  .replace(entry, () => '<script type="text/plain" id="everett-notice">' + safe(notice) + '</script>\n<script type="application/json" id="everett-assets">' +
    JSON.stringify(files).replaceAll('<', '\\u003c') + '</script>\n<script type="module">' + safe(chunks[0].code) + '</script>');
await mkdir(dirname(dest), { recursive: true });
await writeFile(dest, html);
console.log(dest, Object.keys(files).length, 'assets,', Buffer.byteLength(html), 'bytes');
