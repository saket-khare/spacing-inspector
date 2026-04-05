# CSSpy

> Inspect spacing, typography, colors, and layout on any webpage — without opening DevTools.

CSSpy is a free, open-source Chrome extension built for frontend developers, QC testers, and designers who need to verify UI implementations fast. Hover over any element to see its measurements. Click to lock. Hover elsewhere to measure distances between elements.

---

## Screenshots

> Press `Shift+S` on any page to activate.

### Spacing Mode
Measure margin, padding, and gap with color-coded brackets directly on the page.

![Spacing mode](spacing.png)

### Typography Mode
Inspect font family, size, weight, line-height, letter-spacing, color, and alignment.

![Typography mode](typography.png)

### Colors Mode
See background, text, and border colors as hex values with a WCAG contrast ratio badge.

![Colors mode](colors.png)

---

## Features

### 4 Inspection Modes
Switch with keyboard shortcuts `1` `2` `3` `4` or the buttons in the legend.

| Mode | Key | What it shows |
|------|-----|---------------|
| **Spacing** | `1` | Margin (orange), Padding (green), Gap (blue) with measurement brackets |
| **Typography** | `2` | Font family, size, weight, line-height, letter-spacing, color, alignment |
| **Colors** | `3` | Background, text, border colors as hex values + WCAG contrast ratio badge |
| **Box** | `4` | Display type, position, z-index, dimensions, overflow, border-radius |

### Distance Measurement
Click any element to **lock** it, then hover any other element to see the exact pixel distance between them — in all directions. Works across all 4 modes.

### Copy Values
Click any value in the info panel to instantly copy it to clipboard.

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Shift+S` | Toggle CSSpy on / off |
| `1` `2` `3` `4` | Switch modes |
| `Esc` | Unlock the locked element |
| Click element | Lock onto it |
| Click again / Esc | Unlock |

---

## Installation

CSSpy is not on the Chrome Web Store. You load it directly from source in under a minute.

### Step 1 — Get the code

**Option A — Clone**
```bash
git clone https://github.com/saket-khare/spacing-inspector
```

**Option B — Download ZIP**
Click **Code → Download ZIP** on this page, then unzip it.

### Step 2 — Load in Chrome

1. Open Chrome and go to `chrome://extensions`
2. Turn on **Developer mode** using the toggle in the top-right corner
3. Click **Load unpacked**
4. Select the `csspy/` folder (the one containing `manifest.json`)
5. CSSpy will appear in your extensions list

### Step 3 — Use it

Navigate to any webpage and press **`Shift+S`** to activate.
Press **`Shift+S`** again or click **✕** on the legend to close.

> **Tip:** Pin CSSpy to your toolbar (click the puzzle piece icon → pin) so you can see when it's active.

### Updating

When you pull new changes from this repo, go back to `chrome://extensions` and click the **↺ reload** button on the CSSpy card. Then hard-refresh (`Cmd+Shift+R` / `Ctrl+Shift+R`) the tab you're testing on.

---

## How it works

- **Manifest V3** content script injected at `document_idle` on `<all_urls>`
- All overlays use `position: fixed` + `getBoundingClientRect()` — no scroll-offset math needed
- Locked-element tracking uses a `requestAnimationFrame` loop for smooth scroll sync
- Everything is `pointer-events: none` so the page stays fully interactive
- Zero external dependencies — vanilla JS only

---

## Contributing

Contributions are very welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for full guidelines.

**Quick start:**
```bash
git clone https://github.com/YOUR_USERNAME/csspy.git
cd csspy
# make your changes to content.js or manifest.json
# reload the extension in chrome://extensions
```

If you have an idea for a new feature or find a bug, please **open an issue first** before sending a PR — that way we can discuss the approach and avoid duplicate effort.

Some ideas for future modes/features that would be great contributions:
- **Accessibility mode** — `role`, `aria-label`, tab order, missing alt text
- **8px grid overlay** — visual grid to verify spacing systems
- **Responsive helper** — current breakpoint badge + viewport size
- **Annotated screenshot** — capture the overlay as a PNG for bug reports
- **Firefox support** — port to WebExtensions API

---

## License

MIT © [Your Name](https://github.com/YOUR_USERNAME)
See [LICENSE](LICENSE) for full text.
