# Release Guide

## Prerequisites

- Node.js 20+
- npm

## Build and verify

```bash
npm install
npm test
npm run lint
npm run typecheck
npm run build
```

## Output

`npm run build` produces:

```
dist/
├── manifest.json          ← extension root
├── service-worker-loader.js
├── public/icons/
├── assets/
├── src/popup/index.html
└── src/options/index.html
```

The same `dist/` folder loads unpacked in all target Chromium browsers.

## Create release ZIP

```bash
npm run release
```

This runs `npm run build` then creates:

```
releases/Form-Memory-Autofill-v<version>.zip
```

The ZIP root contains production files directly:

```
Form-Memory-Autofill-v1.0.0.zip
├── manifest.json
├── public/icons/
├── assets/
└── ...
```

**Not included:** `node_modules/`, `src/`, `tests/`, `.git/`, `.github/`, `.env`, `coverage/`

## Load unpacked (development)

Build first, then load `dist/` in each browser:

| Browser | Extensions page |
|---------|-----------------|
| Google Chrome | `chrome://extensions` |
| Microsoft Edge | `edge://extensions` |
| Brave | `brave://extensions` |
| Opera | `opera://extensions` |
| Vivaldi | `vivaldi://extensions` |

Steps (all browsers):

1. Enable **Developer mode**
2. Click **Load unpacked**
3. Select the `dist/` folder

## Install from ZIP

1. Extract `Form-Memory-Autofill-v<version>.zip` to a folder
2. Load unpacked pointing at the **extracted folder root** (where `manifest.json` is)

## Version bump

1. Update `version` in `package.json`
2. Run `npm run release`
3. The ZIP name reflects the new version automatically

## Store distribution (future)

The same build artifact can be submitted to:

- Chrome Web Store
- Microsoft Edge Add-ons
- Other Chromium extension stores

No store-specific code is required in the source tree. Follow each store's packaging guidelines when publishing.

## Verification checklist

Before distributing a release:

- [ ] `npm test` passes
- [ ] `npm run lint` passes
- [ ] `npm run build` succeeds
- [ ] `dist/manifest.json` exists with `manifest_version: 3`
- [ ] No `update_url` in manifest
- [ ] Icons present in `dist/public/icons/`
- [ ] Service worker present
- [ ] Release ZIP extracts with `manifest.json` at root
- [ ] Manual smoke test in at least one Chromium browser

See [CROSS_BROWSER_TESTING.md](./CROSS_BROWSER_TESTING.md) for the full manual test matrix.
