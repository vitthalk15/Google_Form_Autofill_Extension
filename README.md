# Google Form Autofill

Cross-browser Chromium extension (Manifest V3) that autofills Google Forms from locally stored Personal Answer Memory.

**Autofill only. Never submits forms.**

Works with one codebase and one build (`dist/`) loadable in Chrome, Edge, Brave, Opera, Vivaldi, and compatible Chromium browsers.

## Install

- **Microsoft Edge:** [Google Form Autofill on Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/google-form-autofill/cobkbkopmbcdmomedpmkfcplaajomppj)

See [docs/CROSS_BROWSER.md](docs/CROSS_BROWSER.md) and [docs/RELEASE.md](docs/RELEASE.md).

## Features

- Passive by default — nothing happens until you click **AUTOFILL**
- Local-first storage via `chrome.storage.local`
- Structured Personal Answer Memory with canonical keys, aliases, and qualifiers
- Lightweight NLP pipeline (normalization, entity/qualifier extraction, synonym matching)
- Progressive matching: exact → canonical → alias → lexical → semantic
- Question type and option validation
- Field filling with verification
- Memory manager (view, edit, delete, import/export)
- No backend, no cloud sync, no silent data collection

## Development

```bash
npm install
npm run dev      # watch build to dist/
npm run build    # production build
npm test         # run test suite
npm run lint     # eslint
npm run typecheck
```

## Load in Chromium browsers

1. Run `npm run build`
2. Open the extensions page for your browser:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
   - Opera: `opera://extensions`
   - Vivaldi: `vivaldi://extensions`
3. Enable Developer mode
4. Load unpacked → select the `dist/` folder

## Release ZIP

```bash
npm run release
```

Creates `releases/Google-Form-Autofill-v<version>.zip` with `manifest.json` at the ZIP root.

## Architecture

```
src/
  background/     Service worker (storage, messaging)
  content/        Dormant content script + parser + fillers + session
  matching/       Answer matcher, confidence, validation
  nlp/            Normalization, canonicalization, entity/qualifier extraction
  storage/        Versioned schema, migrations
  popup/          React popup UI
  options/        React memory manager
  shared/         Types, messages, constants, security guard
tests/            Vitest unit tests + fixtures
```

## Product Invariants

1. **NO ACTION UNTIL USER CLICKS AUTOFILL** — content script is dormant on page load
2. **NEVER SUBMIT** — no form.submit(), requestSubmit(), submit button clicks, or Enter submission

## Privacy

All personal data stays on your device. No network calls for core functionality.

Privacy Policy: [Privacy Policy](./privacy-policy.html)
