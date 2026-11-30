// The hash-check page: SHA-256 of a downloaded index.html, computed in the browser, compared with
// the SHA256SUMS that GitHub Pages serves from the repository. The file is read locally and never
// uploaded; the only request the page may make (its CSP allows nothing else) is for SHA256SUMS.

import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex } from '@noble/hashes/utils.js';

const REPO = 'https://github.com/draftpin/zpub-tool';
const SUMS = 'https://draftpin.github.io/zpub-tool/SHA256SUMS';
const TOOL = 'https://draftpin.github.io/zpub-tool/';

const T = {
  ru: {
    title: 'Проверка index.html',
    intro: 'Выберите скачанный index.html или перетащите его на страницу. Файл никуда не загружается: SHA-256 считается в этом браузере.',
    pick: 'Выбрать файл',
    yours: 'Хеш вашего файла',
    expected: 'Хеш из SHA256SUMS в репозитории',
    loading: 'Загружаю SHA256SUMS…',
    noSums: 'Не удалось загрузить SHA256SUMS. Сравните хеш вручную с файлом в репозитории:',
    match: 'Совпадает. Это тот же index.html, что лежит в репозитории.',
    mismatch: 'Не совпадает. Этим файлом не пользуйтесь. Если вы скачали его давно, скачайте заново из репозитория и проверьте ещё раз.',
    cmdTitle: 'Проверка командой',
    cmdNote: 'Хеш можно посчитать и встроенной командой системы, без сторонних сервисов. Результат сравните с SHA256SUMS (регистр букв не важен).',
    limits: 'Эта проверка ловит подменённый или повреждённый файл: скачанный с другого сайта, присланный в чате, изменённый на диске. От подмены самого репозитория она не защитит, потому что страница проверки лежит там же. Независимая проверка — собрать страницу из исходников (npm run build) и сравнить хеш.',
    tool: 'К генератору zpub',
    repo: 'Репозиторий',
  },
  en: {
    title: 'Check index.html',
    intro: 'Choose the index.html you downloaded, or drop it on the page. The file is not uploaded anywhere: its SHA-256 is computed in this browser.',
    pick: 'Choose file',
    yours: 'Your file\'s hash',
    expected: 'Hash from SHA256SUMS in the repository',
    loading: 'Loading SHA256SUMS…',
    noSums: 'Could not load SHA256SUMS. Compare the hash by hand with the file in the repository:',
    match: 'Match. This is the same index.html as in the repository.',
    mismatch: 'No match. Do not use this file. If you downloaded it a while ago, download it again from the repository and check again.',
    cmdTitle: 'Check with a command',
    cmdNote: 'The system\'s own command computes the hash too, with no third-party service. Compare the result with SHA256SUMS (letter case does not matter).',
    limits: 'This check catches a swapped or damaged file: one downloaded from another site, sent in a chat, changed on disk. It does not protect against the repository itself being swapped, since this page lives there too. The independent check is to build the page from source (npm run build) and compare the hash.',
    tool: 'To the zpub tool',
    repo: 'Repository',
  },
};

const CMDS = [
  ['macOS', 'shasum -a 256 index.html'],
  ['Linux', 'sha256sum index.html'],
  ['Windows', 'certutil -hashfile index.html SHA256'],
];

let lang = (navigator.language || '').toLowerCase().startsWith('ru') ? 'ru' : 'en';
let file = null;        // { name, hash }
let sums;               // undefined: not loaded yet; null: failed; string: the expected hash
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const link = (href, text) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`;

async function loadSums() {
  try {
    const r = await fetch(SUMS, { cache: 'no-store' });
    const m = r.ok && (await r.text()).match(/^([0-9a-f]{64}) [ *]index\.html$/m);
    sums = m ? m[1] : null;
  } catch { sums = null; }
  showResult();
}

async function take(f) {
  if (!f) return;
  const hash = bytesToHex(sha256(new Uint8Array(await f.arrayBuffer())));
  file = { name: f.name, hash };
  showResult();
}

function showResult() {
  const t = T[lang];
  const el = $('#res');
  if (!el || !file) return;
  el.hidden = false;
  const verdict = typeof sums !== 'string' ? ''
    : file.hash === sums ? `<div class="ok">${esc(t.match)}</div>` : `<div class="bad">${esc(t.mismatch)}</div>`;
  el.innerHTML = `
    <div class="k">${esc(t.yours)} · ${esc(file.name)}</div><div class="out">${esc(file.hash)}</div>
    <div class="k">${esc(t.expected)}</div>
    ${sums === undefined ? `<div class="note">${esc(t.loading)}</div>`
      : sums === null ? `<div class="note">${esc(t.noSums)} ${link(REPO + '/blob/main/SHA256SUMS', 'SHA256SUMS ↗')}</div>`
      : `<div class="out">${esc(sums)}</div>`}
    ${verdict}`;
}

function render() {
  const t = T[lang];
  document.documentElement.lang = lang;
  document.title = t.title;
  $('#app').innerHTML = `
    <header><h1>${esc(t.title)}</h1>
      <div class="seg lang" id="lang"><button data-l="ru" class="${lang === 'ru' ? 'on' : ''}">RU</button><button data-l="en" class="${lang === 'en' ? 'on' : ''}">EN</button></div></header>
    <section class="card" id="drop">
      <p>${esc(t.intro)}</p>
      <label class="btn"><input type="file" id="file" accept=".html,text/html" hidden>${esc(t.pick)}</label>
      <div id="res" hidden></div>
    </section>
    <section class="card">
      <h2>${esc(t.cmdTitle)}</h2>
      <p class="note">${esc(t.cmdNote)}</p>
      <div class="cmds">${CMDS.map(([os, c]) => `<div>${esc(os)}</div><code>${esc(c)}</code>`).join('')}</div>
    </section>
    <p class="note">${esc(t.limits)}</p>
    <footer>${link(TOOL, t.tool + ' ↗')} · ${link(REPO, t.repo + ' ↗')}</footer>`;
  $('#lang').onclick = e => {
    const b = e.target.closest('button');
    if (!b || b.dataset.l === lang) return;
    lang = b.dataset.l; render();
  };
  $('#file').onchange = e => take(e.target.files[0]);
  showResult();
}

addEventListener('dragover', e => { e.preventDefault(); $('#drop').classList.add('over'); });
addEventListener('dragleave', e => { if (!e.relatedTarget) $('#drop').classList.remove('over'); });
addEventListener('drop', e => {
  e.preventDefault();
  $('#drop').classList.remove('over');
  take(e.dataTransfer.files[0]);
});

render();
loadSums();
