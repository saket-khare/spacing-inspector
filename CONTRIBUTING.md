# Contributing to CSSpy

Thanks for taking the time to contribute! This doc covers everything you need to know.

---

## Ways to contribute

- **Bug reports** — something broken? Open an issue with steps to reproduce
- **Feature requests** — have an idea? Open an issue to discuss it first
- **Code** — fix a bug or build a new feature via a pull request
- **Docs** — improve the README, add examples, fix typos

---

## Before you start

For anything beyond a small typo fix, **open an issue first**. This lets us:
- Confirm the bug or align on the feature direction
- Avoid two people building the same thing
- Make sure the PR has a clear scope before you invest time in it

---

## Local setup

No build step, no install. It's a single JS file.

```bash
git clone https://github.com/YOUR_USERNAME/csspy.git
cd csspy
```

Load it in Chrome:
1. Go to `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** → select the `csspy/` folder

After making changes to `content.js` or `manifest.json`:
- Go to `chrome://extensions` → click **↺ reload** on the CSSpy card
- Hard-refresh the tab you're testing on (`Cmd+Shift+R`)

---

## Project structure

```
csspy/
├── manifest.json   — extension config (Manifest V3)
├── content.js      — all logic lives here
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   ├── icon128.png
│   └── gen.py      — script to regenerate icons from scratch
└── README.md
```

`content.js` is structured in clear sections:
- **Constants** — colors, tag list, mode config
- **State** — all mutable variables in one place
- **Event handlers** — keyboard, mouse, scroll
- **Mode renderers** — `renderSpacingMode`, `renderTypographyMode`, `renderColorsMode`, `renderBoxMode`
- **Distance mode** — `renderDistanceMode` + `measureDistances`
- **Drawing primitives** — `drawRect`, `drawHBracket`, `drawVBracket`, `drawLabel`, etc.
- **Info panel + Legend** — UI builders
- **Utils** — color parsing, contrast ratio, helpers

---

## Adding a new mode

1. Add an entry to the `MODES` object at the top of `content.js`:
```js
const MODES = {
  // existing modes...
  mymode: { label: 'My Mode', key: '5', accent: '#yourcolor', hint: 'what it shows' },
};
```

2. Add a render function following the same pattern as the existing ones:
```js
function renderMyMode(target, rect, style) {
  const { left: x, top: y, width: w, height: h } = rect;
  drawOutline(x, y, w, h, `#yourcolor88`);
  // ... draw overlays using drawRect, drawHBracket, drawVBracket, drawLabel
  setInfoHTML(buildMyModePanel(target, rect, style));
}

function buildMyModePanel(target, rect, style) {
  return `${elHeading(target, rect)} ... ${copyHint()}`;
}
```

3. Add the keyboard shortcut in the `keydown` handler:
```js
const modeKeys = { '1':'spacing','2':'typography','3':'colors','4':'box','5':'mymode' };
```

4. Register the renderer in the mode dispatcher:
```js
function renderCurrentMode(target) {
  // ...
  ({ spacing: renderSpacingMode, ..., mymode: renderMyMode })[mode](target, rect, style);
}
```

---

## Code style

- Vanilla JS only — no external dependencies, no build tools
- Keep all overlay nodes `position: fixed` with `pointer-events: none`
- Use `getBoundingClientRect()` for positions — never add `scrollY` manually
- Keep drawing logic in the primitive functions (`drawRect`, `drawHBracket`, etc.) — don't inline raw DOM manipulation in mode renderers
- Match the existing naming conventions (`render*`, `build*`, `draw*`)

---

## Pull request checklist

- [ ] Issue exists and the approach was agreed on
- [ ] Tested on at least 2–3 real pages (a content-heavy site, a dashboard, a landing page)
- [ ] No new external dependencies
- [ ] PR description explains what changed and why
- [ ] If it's a new mode, a short GIF or screenshot is appreciated

---

## Reporting bugs

Please include:
- Chrome version
- URL of a page where it reproduces (or a minimal reproduction)
- What you expected vs what happened
- A screenshot or screen recording if relevant

---

## Code of Conduct

Be respectful. Constructive criticism is welcome; personal attacks are not.
