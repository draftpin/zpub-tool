// Builds index.html: src/app.js and the libraries it uses, bundled into one inline script inside
// src/page.html, with the script's own hash as the only script the page's CSP allows. The output
// is a single file that needs nothing else - not even the network - to work.
//
// The build is deterministic (pinned versions, package-lock.json, no minification), so anyone can
// rebuild it and compare SHA256SUMS with the published file.

import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const out = await build({
  entryPoints: ['src/app.js'],
  bundle: true,
  format: 'iife',
  target: 'es2022',
  minify: false,
  legalComments: 'inline',
  charset: 'utf8',
  write: false,
});
// A "</script" inside the code would end the inline script early.
const script = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const hash = 'sha256-' + createHash('sha256').update(script, 'utf8').digest('base64');

const page = await readFile('src/page.html', 'utf8');
const html = page
  .replace('__SCRIPT_HASH__', () => hash)
  .replace('__SCRIPT__', () => script);
await writeFile('index.html', html);

const sum = createHash('sha256').update(html, 'utf8').digest('hex');
await writeFile('SHA256SUMS', `${sum}  index.html\n`);
console.log(`index.html  ${(html.length / 1024).toFixed(0)} KiB\nsha256      ${sum}\nscript CSP  ${hash}`);
