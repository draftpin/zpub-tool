// The page: a warning first, then the phrase, then the zpub and the addresses to check it by.
// Nothing is stored (no localStorage, no cookies) and nothing is sent anywhere; the page's CSP
// forbids network requests outright (see page.html).

import { COINS, checkMnemonic, deriveAccount } from './derive.js';

const REPO = 'https://github.com/draftpin/zpub-tool';
// Where GitHub Pages serves this repository. A page there is the repository's index.html: only
// people with write access to the repository can change what GitHub serves at this address.
const PAGES = { origin: 'https://draftpin.github.io', path: '/zpub-tool/' };
// Links the texts below point to, written in them as [text](key).
const LINKS = {
  repo: REPO,
  index: REPO + '/blob/main/index.html',
  sums: REPO + '/blob/main/SHA256SUMS',
  // README section on hashing the file and the Sigstore attestation, in the page's language.
  howto: { en: REPO + '#check-the-file', ru: REPO + '/blob/main/README.ru.md#проверка-файла' },
};

const T = {
  ru: {
    title: 'Seed → zpub',
    warnTitle: 'Прочитайте, прежде чем вводить фразу',
    warn: [
      'Сид-фраза даёт полный доступ к вашим средствам. Любой, кто её увидел, может их забрать. Не вводите её на сайтах и не передавайте никому — даже «поддержке».',
      'Эта страница ничего никуда не отправляет: браузер не даёт ей делать сетевые запросы (Content-Security-Policy), а [исходный код](repo) открыт.',
      'Надёжнее всего — скачать [index.html](index) из репозитория, сверить его SHA-256 с файлом [SHA256SUMS](sums) ([как проверить](howto)), отключить интернет и открыть файл с диска. Онлайн-версией пользуйтесь, только если доверяете тому, кто её разместил.',
      'Полученный zpub не позволяет тратить средства, но по нему видны все адреса и баланс счёта. Передавайте его только своему платёжному шлюзу.',
      'Закончив, закройте вкладку.',
    ],
    checks: 'Проверки',
    srcPages: 'Страница открыта с GitHub Pages по адресу draftpin.github.io/zpub-tool/. Там размещён index.html из репозитория; изменить его могут только владельцы репозитория.',
    srcLocal: 'Открыта копия с этого компьютера. Убедитесь, что SHA-256 файла совпадает с [SHA256SUMS](sums) в репозитории ([как проверить](howto)).',
    srcOther: host => `Эта копия открыта с ${host} — не с GitHub Pages репозитория и не с диска. Не вводите сюда фразу.`,
    netBlocked: 'Сетевые запросы страницы заблокированы: браузер отклонил пробный запрос согласно политике безопасности (CSP).',
    netOpen: 'Не удалось подтвердить, что сетевые запросы заблокированы: пробный запрос не был отклонён политикой безопасности. Не вводите сюда фразу.',
    netWait: 'Проверяю, заблокированы ли сетевые запросы для страницы…',
    online: 'Интернет на устройстве включён. Страница в сеть не обращается, но перед вводом фразы надёжнее его отключить.',
    offline: 'Интернет на устройстве выключен — так и нужно.',
    honest: 'Эти проверки сами по себе не доказывают подлинность: поддельная страница могла бы показать такие же галочки. Ориентируйтесь на адрес в строке браузера — только https://draftpin.github.io/zpub-tool/ — или на файл, хеш которого вы сверили.',
    ack: 'Я понимаю риск и ввожу свою фразу на своём устройстве',
    coin: 'Монета',
    phrase: 'Сид-фраза (12 или 24 слова)',
    phrasePh: 'слово слово слово …',
    words: n => `Слов: ${n}`,
    count: n => `Нужно 12, 15, 18, 21 или 24 слова, сейчас ${n}.`,
    unknown: w => `Таких слов нет в списке BIP39: ${w.join(', ')}. Проверьте написание.`,
    checksum: 'Все слова из списка, но контрольная сумма не сходится: какое-то слово перепутано или пропущено, или порядок другой.',
    valid: 'Фраза правильная.',
    more: 'Дополнительно',
    pass: 'Дополнительный пароль (passphrase)',
    passNote: 'Только если вы сами задавали его в кошельке. В Trust Wallet его нет — оставьте пустым.',
    account: 'Номер счёта',
    accountNote: 'Почти всегда 0. Другой номер — если в кошельке несколько счетов одной монеты.',
    go: 'Получить zpub',
    busy: 'Считаю…',
    wipe: 'Стереть всё',
    result: 'Результат',
    copy: 'Копировать',
    copied: 'Скопировано',
    path: 'Путь',
    addrs: 'Первые адреса',
    compare: coin => `Адрес №0 должен совпасть с адресом получения ${coin} в вашем кошельке. Если не совпадает — фраза, пароль или номер счёта не те, и этот zpub давать шлюзу нельзя.`,
    trust: 'Шлюз будет выдавать каждому счёту свой адрес: №1, №2 и дальше. Некоторые кошельки (например, Trust Wallet) показывают только адрес №0, поэтому после первого платежа проверьте, что деньги видны. Если не видны, они не потеряны: восстановите эту же фразу в Electrum или Sparrow, там видны все адреса.',
    cleared: 'Фраза и пароль стёрты из полей.',
    footer: 'Работает без сети. Код: src/derive.js и src/app.js в репозитории',
  },
  en: {
    title: 'Seed → zpub',
    warnTitle: 'Read this before you type your phrase',
    warn: [
      'A seed phrase is full access to your money. Anyone who sees it can take it. Never type it into a website or send it to anyone, "support" included.',
      'This page sends nothing anywhere: the browser is told not to let it make any network request (Content-Security-Policy), and its [source](repo) is open.',
      'Safest: download [index.html](index) from the repository, check its SHA-256 against [SHA256SUMS](sums) ([how](howto)), turn the network off and open the file from disk. Use an online copy only if you trust whoever put it there.',
      'The zpub you get cannot spend, but it shows every address and the balance of this account. Give it to your own payment gateway only.',
      'Close the tab when you are done.',
    ],
    checks: 'Checks',
    srcPages: 'Served by GitHub Pages at draftpin.github.io/zpub-tool/. That is the repository\'s index.html, and only people with write access to the repository can change it.',
    srcLocal: 'A copy on this computer. Make sure the file\'s SHA-256 matches [SHA256SUMS](sums) in the repository ([how](howto)).',
    srcOther: host => `This copy is served from ${host}, which is neither the repository's GitHub Pages nor your disk. Do not type a phrase here.`,
    netBlocked: 'The page has no network: the browser blocked a test request under the page\'s security policy (CSP).',
    netOpen: 'Could not confirm the page has no network: a test request was not blocked by its security policy. Do not type a phrase here.',
    netWait: 'Checking that the page has no network…',
    online: 'This device is online. The page does not use the network, but going offline before typing the phrase is safer.',
    offline: 'This device is offline, as it should be.',
    honest: 'These checks do not prove the page genuine on their own: a fake could draw the same ticks. The address bar decides. Trust only https://draftpin.github.io/zpub-tool/ or a file whose hash you checked.',
    ack: 'I understand the risk and I am typing my own phrase on my own device',
    coin: 'Coin',
    phrase: 'Seed phrase (12 or 24 words)',
    phrasePh: 'word word word …',
    words: n => `Words: ${n}`,
    count: n => `It takes 12, 15, 18, 21 or 24 words; there are ${n}.`,
    unknown: w => `Not in the BIP39 word list: ${w.join(', ')}. Check the spelling.`,
    checksum: 'Every word is in the list, but the checksum does not add up: a word is wrong or missing, or the order is off.',
    valid: 'The phrase is valid.',
    more: 'Advanced',
    pass: 'Extra password (passphrase)',
    passNote: 'Only if you set one in the wallet yourself. Trust Wallet has none, so leave it empty.',
    account: 'Account number',
    accountNote: 'Almost always 0. Another number if the wallet has several accounts of the coin.',
    go: 'Get the zpub',
    busy: 'Working…',
    wipe: 'Clear everything',
    result: 'Result',
    copy: 'Copy',
    copied: 'Copied',
    path: 'Path',
    addrs: 'First addresses',
    compare: coin => `Address #0 must be your wallet's ${coin} receiving address. If it is not, the phrase, passphrase or account number is wrong, and this zpub must not go to the gateway.`,
    trust: 'The gateway will give every invoice an address of its own: #1, #2 and on. Some wallets (Trust Wallet, for one) show only address #0, so check that the first payment shows up. If it does not, it is not lost: restore the same phrase in Electrum or Sparrow, which see every address.',
    cleared: 'The phrase and passphrase were wiped from the fields.',
    footer: 'Works offline. Code: src/derive.js and src/app.js in the repository',
  },
};

let lang = (navigator.language || '').toLowerCase().startsWith('ru') ? 'ru' : 'en';
let coin = 'btc';
let result = null;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Escaped text with its [text](key) links turned into links from LINKS.
const rich = s => esc(s).replace(/\[([^\]]+)\]\((\w+)\)/g, (m, text, key) =>
  LINKS[key] ? `<a href="${esc(LINKS[key][lang] || LINKS[key])}" target="_blank" rel="noopener noreferrer">${text}</a>` : text);

function render() {
  const t = T[lang];
  document.documentElement.lang = lang;
  $('#app').innerHTML = `
    <header><h1>${esc(t.title)}</h1>
      <div class="seg lang" id="lang"><button data-l="ru" class="${lang === 'ru' ? 'on' : ''}">RU</button><button data-l="en" class="${lang === 'en' ? 'on' : ''}">EN</button></div></header>
    <section class="card warn"><h2>⚠ ${esc(t.warnTitle)}</h2><ul>${t.warn.map(w => `<li>${rich(w)}</li>`).join('')}</ul>
      <h2 style="margin-top:14px;color:var(--ink)">${esc(t.checks)}</h2>
      <ul class="checks"><li id="chkSrc"></li><li id="chkCsp"></li><li id="net"></li></ul>
      <p class="note">${esc(t.honest)}</p>
      <label class="ack"><input type="checkbox" id="ack"> <span>${esc(t.ack)}</span></label></section>
    <section class="card"><fieldset id="form" disabled>
      <div class="row"><span class="k">${esc(t.coin)}</span><div class="seg" id="coin">${Object.entries(COINS).map(([k, c]) => `<button data-c="${k}" class="${k === coin ? 'on' : ''}">${esc(c.name)}</button>`).join('')}</div></div>
      <div class="row"><label class="k" for="phrase">${esc(t.phrase)}</label>
        <textarea id="phrase" placeholder="${esc(t.phrasePh)}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea>
        <div class="check" id="check"></div></div>
      <details><summary>${esc(t.more)}</summary>
        <div class="row"><label class="k" for="pass">${esc(t.pass)}</label><input type="password" id="pass" autocomplete="off"><div class="note">${esc(t.passNote)}</div></div>
        <div class="row"><label class="k" for="acct">${esc(t.account)}</label><input type="number" id="acct" min="0" step="1" value="0"><div class="note">${esc(t.accountNote)}</div></div>
      </details>
      <div class="bar"><button class="btn" id="go">${esc(t.go)}</button><button class="btn ghost" id="wipe">${esc(t.wipe)}</button></div>
      <div id="err"></div>
    </fieldset></section>
    <section class="card" id="res" hidden></section>
    <footer>${esc(t.footer)}: <a href="${REPO}" target="_blank" rel="noopener noreferrer">github.com/draftpin/zpub-tool</a></footer>`;
  wire();
  network();
  source();
  csp();
  if (result) showResult();
}

const mark = (el, state, text) => { el.className = state; el.innerHTML = rich(text); };

function network() {
  const t = T[lang];
  mark($('#net'), navigator.onLine ? 'warn' : 'ok', navigator.onLine ? t.online : t.offline);
}

// Where this copy came from, as the browser sees it.
function source() {
  const t = T[lang];
  const el = $('#chkSrc');
  if (location.origin === PAGES.origin && location.pathname.startsWith(PAGES.path)) mark(el, 'ok', t.srcPages);
  else if (location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) mark(el, 'warn', t.srcLocal);
  else { mark(el, 'bad', t.srcOther(location.host || location.href)); lock(); }
}

// A failed check closes the form: no phrase goes into a copy that is not what it should be.
function lock() {
  $('#ack').checked = false;
  $('#ack').disabled = true;
  $('#form').disabled = true;
}

// A request the page's CSP must refuse before it leaves the browser. The address is in the .invalid
// domain, which never resolves, so even a copy without the CSP would send nothing anywhere: it
// would just fail without the browser reporting a policy violation, and the check says so.
const PROBE = 'https://csp-check.invalid/';
let cspResult = null;
async function probe() {
  let violated = false;
  const seen = e => { if (String(e.blockedURI).startsWith(PROBE)) violated = true; };
  addEventListener('securitypolicyviolation', seen);
  let went = false;
  try { await fetch(PROBE, { mode: 'no-cors', cache: 'no-store' }); went = true; } catch { /* refused or failed */ }
  await new Promise(r => setTimeout(r, 50));       // the violation event comes on its own task
  removeEventListener('securitypolicyviolation', seen);
  return violated && !went;
}
async function csp() {
  const t = T[lang];
  const el = $('#chkCsp');
  if (cspResult === null) { mark(el, 'wait', t.netWait); cspResult = await probe(); }
  if ($('#chkCsp') !== el) return;
  mark(el, cspResult ? 'ok' : 'bad', cspResult ? t.netBlocked : t.netOpen);
  if (!cspResult) lock();
  else if ($('#ack').checked) $('#form').disabled = false;   // ticked before the check finished
}

function liveCheck() {
  const t = T[lang];
  const v = $('#phrase').value;
  const el = $('#check');
  if (!v.trim()) { el.className = 'check'; el.textContent = ''; return null; }
  const bad = checkMnemonic(v);
  el.className = 'check ' + (bad ? 'bad' : 'ok');
  el.textContent = !bad ? t.valid : bad.error === 'count' ? t.count(bad.count) : bad.error === 'unknown' ? t.unknown(bad.words) : t.checksum;
  return bad;
}

function wipe() {
  for (const id of ['#phrase', '#pass']) { const el = $(id); if (el) el.value = ''; }
  result = null;
  $('#res').hidden = true;
  $('#res').innerHTML = '';
  $('#err').innerHTML = '';
  liveCheck();
}

function showResult() {
  const t = T[lang];
  const r = result;
  const el = $('#res');
  el.hidden = false;
  el.innerHTML = `<h2>${esc(t.result)} · ${esc(COINS[r.coin].name)}</h2>
    <div class="out" id="zpub">${esc(r.zpub)}</div>
    <div class="bar" style="margin-top:10px"><button class="btn sm" id="copy">${esc(t.copy)}</button></div>
    <div class="kv"><div>${esc(t.path)}</div><div class="out" style="padding:4px 8px">${esc(r.path)}</div>
      <div>${esc(t.addrs)}</div><ol class="addr">${r.addresses.map((a, i) => `<li><b>№${i}</b> ${esc(a)}</li>`).join('')}</ol></div>
    <div class="tip">${esc(t.compare(COINS[r.coin].name))}</div>
    <p class="note">${esc(t.trust)}</p>
    ${r.cleared ? `<p class="note">${esc(t.cleared)}</p>` : ''}`;
  $('#copy').onclick = async () => {
    try { await navigator.clipboard.writeText(r.zpub); } catch {
      const range = document.createRange(); range.selectNodeContents($('#zpub'));
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range); document.execCommand('copy');
    }
    $('#copy').textContent = t.copied;
    setTimeout(() => { if ($('#copy')) $('#copy').textContent = t.copy; }, 1500);
  };
}

function wire() {
  $('#lang').onclick = e => {
    const b = e.target.closest('button');
    if (!b || b.dataset.l === lang) return;
    // The phrase is not carried over a re-render on purpose: switching language wipes it.
    lang = b.dataset.l; render();
  };
  $('#ack').onchange = e => {
    const open = e.target.checked && cspResult === true;
    $('#form').disabled = !open;
    if (open) $('#phrase').focus();
  };
  $('#coin').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    coin = b.dataset.c;
    [...$('#coin').children].forEach(x => x.classList.toggle('on', x === b));
  };
  $('#phrase').addEventListener('input', liveCheck);
  $('#wipe').onclick = wipe;
  $('#go').onclick = async () => {
    const t = T[lang];
    $('#err').innerHTML = '';
    if (liveCheck() || !$('#phrase').value.trim()) return;
    const account = Number($('#acct').value || 0);
    if (!Number.isInteger(account) || account < 0) { $('#err').innerHTML = `<div class="err">${esc(t.accountNote)}</div>`; return; }
    const go = $('#go');
    go.disabled = true; go.textContent = t.busy;
    try {
      result = await deriveAccount({ mnemonic: $('#phrase').value, passphrase: $('#pass').value, coin, account });
      // The phrase has done its job; it does not stay on the screen.
      $('#phrase').value = ''; $('#pass').value = ''; liveCheck();
      result.cleared = true;
      showResult();
      $('#res').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      $('#err').innerHTML = `<div class="err">${esc(String(err.message || err))}</div>`;
    } finally {
      go.disabled = false; go.textContent = t.go;
    }
  };
}

addEventListener('online', network);
addEventListener('offline', network);
render();
