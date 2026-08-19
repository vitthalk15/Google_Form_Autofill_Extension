# Cross-Browser Chromium Compatibility

Google Form Autofill is a **single codebase, single Manifest V3 build** intended for all major Chromium-based browsers.

## Supported browsers

| Browser | Status |
|---------|--------|
| Google Chrome | Compatible by Chromium MV3 architecture; manual verification pending |
| Microsoft Edge | Compatible by Chromium MV3 architecture; manual verification pending |
| Brave | Compatible by Chromium MV3 architecture; manual verification pending |
| Opera | Compatible by Chromium MV3 architecture; manual verification pending |
| Vivaldi | Compatible by Chromium MV3 architecture; manual verification pending |
| Other Chromium MV3 browsers | Compatible when required APIs are available; manual verification pending |

We do **not** claim universal compatibility without evidence. See verification status in [CROSS_BROWSER_TESTING.md](./CROSS_BROWSER_TESTING.md).

## Architecture

```
One TypeScript/React codebase
        ↓
npm run build  →  dist/
        ↓
Load unpacked in Chrome / Edge / Brave / Opera / Vivaldi
```

There are **no** browser-specific source trees:

- No `src/chrome/`
- No `src/edge/`
- No `src/brave/`

## Browser APIs

All extension APIs use the standard Chromium `chrome.*` namespace, which is supported consistently across the target browsers for Manifest V3 extensions:

| API | Purpose |
|-----|---------|
| `chrome.storage.local` | Local-only Personal Answer Memory |
| `chrome.runtime.*` | Messaging between popup, service worker, content script |
| `chrome.tabs.*` | Tab query and content-script messaging |

A thin compatibility module lives at `src/shared/browser.ts`. It documents the portable API surface and provides a single place to handle any future incompatibility **without** forking the codebase.

## No browser detection

The extension does **not** branch on:

- `navigator.userAgent`
- Browser name (`Edge`, `Brave`, etc.)
- Vendor-specific APIs

Behavior is identical across supported Chromium browsers.

## Product invariants (unchanged)

1. **Explicit autofill only** — nothing runs until the user clicks AUTOFILL
2. **Never submit** — no form submission of any kind
3. **Local memory only** — `chrome.storage.local`, no backend
4. **Explicit memory creation** — Add to Memory / Save to Memory only

## Distribution

The same `dist/` folder and release ZIP can be:

- Loaded unpacked during development (`chrome://extensions`, `edge://extensions`, etc.)
- Submitted later to browser stores (Chrome Web Store, Microsoft Edge Add-ons, etc.)

Store-specific code is intentionally **not** included in the source tree.

## Permissions

See the Permissions Audit in the cross-browser compatibility report and `manifest.config.ts`. Permissions are minimized to:

- `storage` — local memory
- `activeTab` — popup interaction with the current tab
- `host_permissions: https://docs.google.com/forms/*` — Google Forms content script only

No `<all_urls>`, no broad host access.

## Privacy

No network calls, no telemetry, no cloud sync, no remote code. All personal data remains on the user's device.
