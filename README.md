# Seed → zpub

**English** · [Русский](README.ru.md)

A single offline HTML page that turns a BIP39 seed phrase into the zpub of a BIP84 (native
segwit) Bitcoin or Litecoin account, together with the account's first receiving addresses.

A zpub is what a non-custodial payment gateway needs to give every invoice its own
address. It can see the account's addresses and balance but cannot spend. Some wallets, Trust Wallet
among them, never show the zpub, only the phrase. This page computes it from the phrase.

Online copy: <https://draftpin.github.io/zpub-tool/>, the same `index.html` served by GitHub
Pages from this repository. It is convenient, but read the warning below: for a phrase that guards
real money, the downloaded file opened offline is the safer way.

## Read this first

- **A seed phrase is full access to your money.** Whoever sees it can take it. Never type it into a
  website you do not control. Never send it to anyone.
- This page cannot send anything anywhere. Its Content-Security-Policy is
  `default-src 'none'`: the browser refuses every network request it makes (fetch, images, forms,
  frames, everything), and the only script allowed to run is its own inline one, pinned by hash.
  Nothing is stored either: no cookies, no localStorage.
- Even so, the safe way is offline: download the file, check its hash, turn the network off,
  open the file from disk, close the tab when done. Use a hosted copy only if you trust whoever
  hosts it. Whoever controls the host can swap the page for one that looks the same.
- The zpub you get is not a secret in the sense the phrase is, but it reveals every address and
  the whole history of that account. Give it only to your own gateway.

## The checks on the page

Before the form opens, the page runs three checks, and keeps the form locked if either of the first
two fails:

- Where it came from, by its own URL: GitHub Pages of this repository
  (`https://draftpin.github.io/zpub-tool/`), a copy on this computer (a file or localhost, so
  check its hash), or anywhere else, in which case it refuses to take a phrase.
- That it has no network. It makes a test request to an address in the `.invalid` domain (which
  never resolves, so nothing could go out even without the policy) and passes only if the browser
  reports the request as blocked by the page's Content-Security-Policy.
- Whether the device is online, as a reminder to go offline.

A page cannot prove itself genuine: a fake could draw the same green ticks. What the ticks are
good for is catching an honest mistake (a stale or modified copy, a missing policy).
The guarantee is the address bar. GitHub serves `draftpin.github.io` only from this repository,
and only people with write access to it can change what is there. For a downloaded file, the
guarantee is its SHA-256 against [`SHA256SUMS`](SHA256SUMS), which a deterministic build from
source reproduces.

## Use

`index.html` is the whole tool: the code and the libraries are built into it as one inline script,
and it loads no other file. `src/` is only the source it is built from (see
[Build and verify](#build-and-verify)).

1. Download [`index.html`](index.html) (the raw file) and [`SHA256SUMS`](SHA256SUMS).
2. Check the file, as described in [Check the file](#check-the-file) below.
3. Disconnect from the network and open `index.html` in a browser.
4. Tick the acknowledgement, choose Bitcoin or Litecoin, paste the phrase, press **Get the zpub**.
   The phrase is wiped from the field as soon as the key is derived.
5. **Compare address #0 with your wallet's receiving address for that coin.** If they differ, the
   phrase, passphrase or account number is wrong, and the zpub must not be used.
6. Copy the zpub into the gateway, close the tab.

What it derives: `m/84'/0'/account'` for Bitcoin, `m/84'/2'/account'` for Litecoin (account 0
unless you change it), shown as a zpub (SLIP-132 version `0x04b24746`). Receiving addresses are
`m/.../0/i`, P2WPKH (`bc1q...`, `ltc1q...`). An optional BIP39 passphrase is supported for wallets
that use one; Trust Wallet has none.

### Wallets that show only one address

The gateway hands out addresses #1, #2 and on. Some wallets (Trust Wallet, for one) show only
address #0. After the first payment, check that the money shows up in the wallet. If it does not,
it is not lost: restore the same phrase in Electrum or Sparrow, which see every address of the
account (raise their gap limit to 200 if many invoices went unpaid).

## Check the file

A hash check has two halves: computing the hash of the file you have, and knowing what it should
be. Neither should rest on this repository alone.

Compute the hash with the system's own command. Nothing to install, and the file never leaves your machine:

- macOS: `shasum -a 256 index.html`
- Linux: `sha256sum index.html`
- Windows: `certutil -hashfile index.html SHA256`

Or upload the file to [VirusTotal](https://www.virustotal.com/), which shows its SHA-256 on the
Details tab. `index.html` is public and holds nothing secret, so uploading it is fine. Never upload
anything that has your phrase in it.

The expected value is in [`SHA256SUMS`](SHA256SUMS), but that file lives here too: whoever could
swap `index.html` in this repository could swap it as well. The independent record is a Sigstore
attestation. Every push to `main` runs [the build workflow](.github/workflows/build.yml) on GitHub
Actions. It builds the page from source, fails if the result differs from the committed
`index.html` by even a single byte, and signs the statement "this SHA-256 was built by this workflow
from this commit". The statement goes to Rekor, Sigstore's public transparency log, run by the
OpenSSF (Linux Foundation) rather than by this project; entries can be added but never changed or
removed. To check it:

- with the [GitHub CLI](https://cli.github.com/):
  ```bash
  gh attestation verify index.html --repo draftpin/zpub-tool
  ```
- or by hand: search for `sha256:<the hash>` at <https://search.sigstore.dev/>. The entry's
  certificate must name the repository `draftpin/zpub-tool`, the workflow
  `.github/workflows/build.yml` and a commit on `main`. The repository's
  [attestations page](https://github.com/draftpin/zpub-tool/attestations) lists the same records.

What this proves: the file was built in public from a commit whose source anyone can read, and
nothing changed it after the build. A new version, honest or not, cannot appear without a new
commit in the history and a new entry in the log.

## Build and verify

The page is built from source by bundling `src/app.js` and the libraries it imports into one
inline script in `src/page.html`:

```bash
npm ci
```
```bash
npm test
```
```bash
npm run build
```

The build is deterministic (exact versions, `package-lock.json`, no minification), so the
`SHA256SUMS` it writes must match the committed one. That is how you know the committed
`index.html` is this source and nothing else.

All the cryptography comes from [`@scure/bip39`](https://github.com/paulmillr/scure-bip39),
[`@scure/bip32`](https://github.com/paulmillr/scure-bip32),
[`@scure/base`](https://github.com/paulmillr/scure-base) and
[`@noble/hashes`](https://github.com/paulmillr/noble-hashes) (audited, no dependencies of their
own); this project implements no primitive. The derivation lives in
[`src/derive.js`](src/derive.js), the page in [`src/app.js`](src/app.js), and the tests check it
against BIP84's own test vector.

## Donate

If this saved you a trip through Electrum, a donation is welcome. The simplest way is the
[donate page](https://pay.gamedrive.pro/donate/zpub-tool): name an amount in US dollars, pick a coin,
and it shows the address and the exact sum. Or send straight to an address below, only the coins
listed for its network.

| Network | Coins | Address |
|---|---|---|
| Bitcoin | BTC | `bc1qzj6fu9cc33pp0wt22sm3tn0xftxars5e5556k7` |
| Litecoin | LTC | `ltc1q56myc4g2539rp0y0f02h23zhhfupcv3hvgyhac` |
| Tron | TRX, USDT (TRC-20) | `TDWquSc4C3NxSk5EHzUvJ6xF1kNn2GCYGk` |
| EVM: BNB Smart Chain, Polygon, Base, Arbitrum | BNB, POL, ETH, USDT, USDC | `0xc08351dFaf033B1b93158A6B4872D909720810a3` |
| TON | TON, USDT (TON) | `UQCGDa4JVkembKHkwDQ28IITcVVbf-8WGNwnbegRbCrJRPqB` |

## License

MIT, see [LICENSE](LICENSE).
