import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkMnemonic, deriveAccount, normalizeMnemonic } from '../src/derive.js';

// BIP84's own test vector (https://github.com/bitcoin/bips/blob/master/bip-0084.mediawiki).
const ABOUT = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';

test('BIP84 vector: account zpub and first receiving addresses', async () => {
  const r = await deriveAccount({ mnemonic: ABOUT, coin: 'btc' });
  assert.equal(r.path, "m/84'/0'/0'");
  assert.equal(r.zpub, 'zpub6rFR7y4Q2AijBEqTUquhVz398htDFrtymD9xYYfG1m4wAcvPhXNfE3EfH1r1ADqtfSdVCToUG868RvUUkgDKf31mGDtKsAYz2oz2AGutZYs');
  assert.deepEqual(r.addresses.slice(0, 2), ['bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu', 'bc1qnjg0jd8228aq7egyzacy8cys3knf9xvrerkf9g']);
});

test('Litecoin is coin type 2 with ltc1q addresses', async () => {
  const r = await deriveAccount({ mnemonic: ABOUT, coin: 'ltc' });
  assert.equal(r.path, "m/84'/2'/0'");
  assert.match(r.zpub, /^zpub/);
  assert.notEqual(r.zpub, (await deriveAccount({ mnemonic: ABOUT, coin: 'btc' })).zpub);
  assert.ok(r.addresses.every(a => /^ltc1q[02-9ac-hj-np-z]{38}$/.test(a)));
});

test('a passphrase or another account is another key', async () => {
  const plain = await deriveAccount({ mnemonic: ABOUT });
  assert.notEqual((await deriveAccount({ mnemonic: ABOUT, passphrase: 'x' })).zpub, plain.zpub);
  const second = await deriveAccount({ mnemonic: ABOUT, account: 1 });
  assert.equal(second.path, "m/84'/0'/1'");
  assert.notEqual(second.zpub, plain.zpub);
});

test('a pasted phrase is cleaned up, and a broken one is explained', () => {
  assert.equal(normalizeMnemonic(' 1. Abandon\n2) ABANDON\tabandon '), 'abandon abandon abandon');
  assert.equal(checkMnemonic(ABOUT), null);
  assert.equal(checkMnemonic(ABOUT.toUpperCase().replaceAll(' ', '\n')), null);
  assert.deepEqual(checkMnemonic('abandon abandon'), { error: 'count', count: 2 });
  assert.deepEqual(checkMnemonic(ABOUT.replace('about', 'abuot')), { error: 'unknown', words: ['abuot'] });
  assert.deepEqual(checkMnemonic(ABOUT.replace('about', 'abandon')), { error: 'checksum' });
});

test('a phrase it would refuse is not derived from', async () => {
  await assert.rejects(deriveAccount({ mnemonic: 'abandon abandon' }), /bad mnemonic/);
  await assert.rejects(deriveAccount({ mnemonic: ABOUT, coin: 'doge' }), /unknown coin/);
});
