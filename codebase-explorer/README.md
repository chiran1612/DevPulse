# DevPulse Visual Codebase Explorer

Read-only, isolated proof-of-concept visual codebase explorer mapped from the real DevPulse `/` ("For You") screen and source files. No production files are modified.

## Files

- `index.html` — Standalone explorer shell (no build step or framework required)
- `styles.css` — Blueprint styling following the component/dependency/trigger/API/response color convention
- `explorer.js` — Pure rendering & interaction engine (zero hard-coded paths or components)
- `data/for-you.map.json` — Canonical mapping data with repo revision, bounds, Level 1 callouts/edges, Level 2 flows, payload table, and verbatim source snippets
- `data/for-you.map.js` — Auto-generated wrapper so `index.html` also works when opened via `file://`
- `assets/for-you-screen.png` — Sanitized Preview-mode screenshot captured at `1440×980 @2x`
- `assets/for-you-bounds.json` — Measured DOM bounding boxes recorded during screenshot capture
- `scripts/capture-screen.py` — Playwright screenshot & bounds capture script (blocks `/api/v1/` and asserts Preview mode)
- `scripts/build-map.mjs` — Validates every file path, line range, and anchor substring, then generates `data/for-you.map.{json,js}`

## Viewing

Open `codebase-explorer/index.html` directly in a browser, or serve locally:

```powershell
python -m http.server 4180 --directory codebase-explorer
```

Then visit `http://127.0.0.1:4180/`.

## Refreshing the map

```powershell
node codebase-explorer/scripts/build-map.mjs
```

`build-map.mjs` exits non-zero if any referenced file, line range, or anchor symbol drifts from the repository.
