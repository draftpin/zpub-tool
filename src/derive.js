// From a BIP39 seed phrase to the account-level extended public key of a BIP84 (native segwit)
// wallet: the zpub a payment gateway needs to give every invoice an address of its own, without
// ever being able to spend.
//
// Path m/84'/coin'/account': coin 0 for Bitcoin, 2 for Litecoin. This is what Trust Wallet,
// Electrum, Sparrow, Ledger and Trezor use for bc1q... / ltc1q... addresses, so address #0 of the
// key is the wallet's own first receiving address - which is how a person checks the result.
//
// All the cryptography is @scure/@noble (audited, no dependencies of their own); nothing here
// implements a primitive.

import { mnemonicToSeed, validateMnemonic } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english.js';
import { HDKey } from '@scure/bip32';
import { bech32 } from '@scure/base';
import { sha256 } from '@noble/hashes/sha2.js';
import { ripemd160 } from '@noble/hashes/legacy.js';

// SLIP-132 version bytes for BIP84 keys: zprv / zpub. Electrum-LTC and Litecoin wallets use the
// same ones for Litecoin.
const ZVERSIONS = { private: 0x04b2430c, public: 0x04b24746 };

export const COINS = {
  btc: { name: 'Bitcoin', coinType: 0, hrp: 'bc' },
  ltc: { name: 'Litecoin', coinType: 2, hrp: 'ltc' },
};

// Lower case, single spaces, no stray punctuation from copying a numbered list ("1. abandon").
export function normalizeMnemonic(text) {
  return String(text || '')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/\d+[.)]/g, ' ')
    .replace(/[^a-z]+/g, ' ')
    .trim();
}

// What is wrong with a phrase, for a person to fix, or null when it is a valid BIP39 phrase.
export function checkMnemonic(text) {
  const phrase = normalizeMnemonic(text);
  const words = phrase ? phrase.split(' ') : [];
  if (![12, 15, 18, 21, 24].includes(words.length)) return { error: 'count', count: words.length };
  const unknown = words.filter(w => !wordlist.includes(w));
  if (unknown.length) return { error: 'unknown', words: unknown };
  if (!validateMnemonic(phrase, wordlist)) return { error: 'checksum' };
  return null;
}

export function p2wpkh(hrp, publicKey) {
  return bech32.encode(hrp, [0, ...bech32.toWords(ripemd160(sha256(publicKey)))]);
}

// The account key and its first receiving addresses (m/84'/coin'/account'/0/i), to compare with
// the wallet. Throws on a phrase checkMnemonic() would refuse.
export async function deriveAccount({ mnemonic, passphrase = '', coin = 'btc', account = 0, count = 3 }) {
  const c = COINS[coin];
  if (!c) throw new Error('unknown coin');
  if (!Number.isInteger(account) || account < 0 || account >= 0x80000000) throw new Error('bad account');
  const bad = checkMnemonic(mnemonic);
  if (bad) throw new Error('bad mnemonic: ' + bad.error);
  const seed = await mnemonicToSeed(normalizeMnemonic(mnemonic), passphrase);
  const path = `m/84'/${c.coinType}'/${account}'`;
  try {
    const acct = HDKey.fromMasterSeed(seed, ZVERSIONS).derive(path);
    const receive = acct.deriveChild(0);
    const addresses = [];
    for (let i = 0; i < count; i++) addresses.push(p2wpkh(c.hrp, receive.deriveChild(i).publicKey));
    const zpub = acct.publicExtendedKey;
    acct.wipePrivateData();
    return { coin, path, zpub, addresses };
  } finally {
    seed.fill(0);
  }
}
