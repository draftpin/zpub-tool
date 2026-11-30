// Builds the two pages. Each one is a src/*.js bundled with the libraries it uses into one inline
// script inside its src/*.html template, with the script's own hash as the only script the page's
// CSP allows:
//   index.html   the tool. A single file that needs nothing else, not even the network, to work.
//   verify.html  checks a downloaded index.html against SHA256SUMS.
//
// The build is deterministic (pinned versions, package-lock.json, no minification), so anyone can
// rebuild it and compare with SHA256SUMS, which covers index.html: the page a seed phrase goes into.

import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

async function page(entry, template, outFile) {
  const out = await build({
    entryPoints: [entry],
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
  const html = (await readFile(template, 'utf8'))
    .replace('__SCRIPT_HASH__', () => hash)
    .replace('__SCRIPT__', () => script);
  await writeFile(outFile, html);
  const sum = createHash('sha256').update(html, 'utf8').digest('hex');
  console.log(`${outFile.padEnd(12)} ${(html.length / 1024).toFixed(0)} KiB  sha256 ${sum}`);
  return sum;
}

const sum = await page('src/app.js', 'src/page.html', 'index.html');
await page('src/verify.js', 'src/verify.html', 'verify.html');
await writeFile('SHA256SUMS', `${sum}  index.html\n`);
