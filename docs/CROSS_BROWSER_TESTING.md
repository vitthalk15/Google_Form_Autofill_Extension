# Cross-Browser Testing Matrix

Use this matrix to track manual verification across Chromium browsers.

**Legend**

- ✅ Manually verified
- ⏳ Compatible by architecture; manual verification pending
- ❌ Failed / blocked
- N/A Not tested (browser unavailable)

## Test matrix

| Browser | Load | Popup | Autofill | Memory | Add Memory | Cancel | No Submit |
|---------|------|-------|----------|--------|------------|--------|-----------|
| Google Chrome | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| Microsoft Edge | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| Brave | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| Opera | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |
| Vivaldi | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ | ⏳ |

Update cells to ✅ after successful manual testing in each browser.

## Automated verification (CI / local)

These are verified automatically on every `npm test` run:

| Check | Status |
|-------|--------|
| No `form.submit()` / `requestSubmit()` | ✅ Automated |
| No automatic autofill on page load | ✅ Automated |
| No automatic memory creation | ✅ Automated |
| Message payload validation | ✅ Automated |
| No network calls in `src/` | ✅ Automated |
| No remote executable code in `src/` | ✅ Automated |
| Manifest V3, no `update_url` in build | ✅ Automated (release script) |
| No browser-specific source forks | ✅ Automated |

## Manual test procedure

Perform the following in **each** browser:

### 1. Install

1. Open the browser extension management page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
   - Opera: `opera://extensions`
   - Vivaldi: `vivaldi://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select the `dist/` folder (or extract the release ZIP and select its root)
5. Confirm the extension loads without errors

### 2. Passive behavior

1. Open a Google Form
2. Confirm **nothing** happens automatically (no parsing, filling, or memory creation)
3. Open the extension popup — confirm idle state messaging

### 3. Autofill

1. Add sample memories via **Manage Answer Memory** (options page)
2. Click **AUTOFILL** in the popup
3. Verify matching fields are filled
4. Verify unknown/ambiguous fields are skipped or shown for review
5. Confirm the form was **not** submitted

### 4. Add to Memory

1. Find an unmatched question after autofill
2. Click **+ Add to Memory**
3. Verify key is auto-detected and editable
4. Enter a value, click **Save to Memory**
5. Refresh the browser — verify memory persists
6. Run autofill again — verify the new memory matches

### 5. Cancel

1. Start autofill on a multi-field form
2. Click **Cancel** during processing
3. Verify processing stops and no further fields are filled
4. Verify no form submission occurred

### 6. No submit invariant

1. After autofill, manually review filled fields
2. Confirm the extension never clicked Submit
3. Submit manually only if testing the form itself

## Google Forms test cases

Test these question types in each browser where practical:

| Question | Expected behavior |
|----------|-------------------|
| Full Name | Exact / canonical match fills |
| What is your full name? | Alias / normalized match fills |
| Please enter your full name | Normalized match fills |
| Current Address | Qualifier-aware match fills |
| Permanent Address | Does not cross-match current address |
| Personal Email | Does not cross-match work email |
| Work Email | Qualifier-aware match fills |
| Phone Number | Match fills |
| Dropdown | Option validation |
| Radio buttons | Option validation |
| Checkboxes | Multi-value validation |
| Date | Date format validation |
| Textarea | Paragraph fill |
| Unknown question | Unmatched; Add to Memory offered |
| Ambiguous question | Skipped / review |
| Required field | Fills when matched; never auto-submits |
| Optional field | Same as required for autofill purposes |

## Reporting issues

If a browser fails a test:

1. Record browser name and version
2. Record the failing step
3. Capture console errors (service worker, content script, popup)
4. Note whether the failure is API-related or DOM-related
5. Fix via `src/shared/browser.ts` only if a portable abstraction is possible

Do not create browser-specific forks unless an API incompatibility is proven and cannot be abstracted.
