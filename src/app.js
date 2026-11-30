// The page: a warning first, then the phrase, then the zpub and the addresses to check it by.
// Nothing is stored (no localStorage, no cookies) and nothing is sent anywhere; the page's CSP
// forbids network requests outright (see page.html).

import { COINS, checkMnemonic, deriveAccount } from './derive.js';

const T = {
  ru: {
    title: 'Seed → zpub',
    warnTitle: 'Прочитайте, прежде чем вводить фразу',
    warn: [
      'Сид-фраза — это полный доступ к вашим деньгам. Кто её увидел, тот может их забрать. Не вводите её на сайтах и не отправляйте никому, даже «поддержке».',
      'Эта страница ничего никуда не отправляет: браузеру запрещено пускать её в сеть (Content-Security-Policy), а её исходный код открыт.',
      'Надёжнее всего — скачать файл index.html из репозитория, сверить его SHA-256 с README, выключить интернет и открыть файл с диска. Пользуйтесь онлайн-версией, только если доверяете тому, кто её выложил.',
      'Получившийся zpub не позволяет тратить деньги, но по нему видно все адреса и весь баланс этого счёта. Давайте его только своему платёжному шлюзу.',
      'Закончив, закройте вкладку.',
    ],
    online: 'Интернет включён. Безопаснее отключить его, прежде чем вводить фразу.',
    offline: 'Интернет выключен — так и нужно.',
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
    trust: 'Шлюз будет выдавать каждому счёту свой адрес: №1, №2 и дальше. Некоторые кошельки (например, Trust Wallet) показывают только адрес №0 — после первого платежа проверьте, что деньги видны. Если не видны, они не потеряны: восстановите эту же фразу в Electrum или Sparrow, там видны все адреса.',
    cleared: 'Фраза и пароль стёрты из полей.',
    footer: 'Работает без сети. Код: src/derive.js и src/app.js в репозитории.',
  },
  en: {
    title: 'Seed → zpub',
    warnTitle: 'Read this before you type your phrase',
    warn: [
      'A seed phrase is full access to your money. Whoever sees it can take it. Never type it into a website or send it to anyone, "support" included.',
      'This page sends nothing anywhere: the browser is told not to let it make any network request (Content-Security-Policy), and its source is open.',
      'Safest: download index.html from the repository, check its SHA-256 against the README, turn the network off and open the file from disk. Use an online copy only if you trust whoever put it there.',
      'The zpub you get cannot spend, but it shows every address and the whole balance of this account. Give it to your own payment gateway only.',
      'Close the tab when you are done.',
    ],
    online: 'You are online. It is safer to go offline before typing the phrase.',
    offline: 'You are offline - as you should be.',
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
    passNote: 'Only if you set one in the wallet yourself. Trust Wallet has none - leave it empty.',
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
    compare: coin => `Address #0 must be your wallet's ${coin} receiving address. If it is not, the phrase, passphrase or account number is not the one, and this zpub must not go to the gateway.`,
    trust: 'The gateway will give every invoice an address of its own: #1, #2 and on. Some wallets (Trust Wallet, for one) show only address #0 - after the first payment, check the money shows up. If it does not, it is not lost: restore the same phrase in Electrum or Sparrow, which see every address.',
    cleared: 'The phrase and passphrase were wiped from the fields.',
    footer: 'Works offline. Code: src/derive.js and src/app.js in the repository.',
  },
};

let lang = (navigator.language || '').toLowerCase().startsWith('ru') ? 'ru' : 'en';
let coin = 'btc';
let result = null;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function render() {
  const t = T[lang];
  document.documentElement.lang = lang;
  $('#app').innerHTML = `
    <header><h1>${esc(t.title)}</h1>
      <div class="seg lang" id="lang"><button data-l="ru" class="${lang === 'ru' ? 'on' : ''}">RU</button><button data-l="en" class="${lang === 'en' ? 'on' : ''}">EN</button></div></header>
    <section class="card warn"><h2>⚠ ${esc(t.warnTitle)}</h2><ul>${t.warn.map(w => `<li>${esc(w)}</li>`).join('')}</ul>
      <div class="net" id="net"></div>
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
    <footer>${esc(t.footer)}</footer>`;
  wire();
  network();
  if (result) showResult();
}

function network() {
  const t = T[lang];
  const el = $('#net');
  el.className = 'net ' + (navigator.onLine ? 'on' : 'off');
  el.textContent = navigator.onLine ? t.online : t.offline;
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
  $('#ack').onchange = e => { $('#form').disabled = !e.target.checked; if (e.target.checked) $('#phrase').focus(); };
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
