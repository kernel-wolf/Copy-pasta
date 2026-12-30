# Copy Pasta

A Chrome Manifest V3 extension that restores text selection, copy, paste, and the right-click context menu on sites that try to block them (such as `litcoder.in`).

## Install locally (no build step)

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and select this folder.
4. Pin **Copy Pasta** to the toolbar and open its popup on any page.

Reload an already-open tab once after installing so the content scripts run from the start.

## Use

- **On by default** on every site. No setup needed.
- **Toggle off for a site** in the popup (chrome icon → Copy Pasta → "Unblock copy & paste here"). Paused domains are saved in `chrome.storage.local` and listed in the popup with a **Resume** button. The change applies immediately; reload the tab if a page cached its own restrictions.
- **Copy all page text** copies the page's visible text to the clipboard in one click, as a fallback for stubborn pages.
- **Paste into editor** reads your clipboard (or the last text copied on the page) and inserts it directly into the focused code editor via `insertText`, bypassing the site's paste-event checks entirely. Click inside the editor first, then use the popup button.

## How it bypasses restrictions

`unblocker.js` runs at `document_start` in the page's MAIN world, before the site's scripts:

- Injects a high-specificity `user-select: auto !important` stylesheet and strips inline `user-select` styles.
- Hooks `EventTarget.prototype.addEventListener` to drop page listeners for `copy`, `cut`, `paste`, `contextmenu`, `selectstart`, `dragstart`, and `select`, plus mouse handlers that explicitly clear the selection.
- Installs capture-phase shields that call `stopImmediatePropagation()` (never `preventDefault()`) so inline `oncopy` / `onpaste` / `oncontextmenu` attributes cannot cancel native actions, and lets Ctrl/Cmd + C, V, X, A reach the browser.
- Uses a `MutationObserver` to clean restrictions re-added by scripts or SPAs.

`content.js` runs in the extension's isolated world to sync the per-site setting and answer popup requests.

## Limitations

- Cross-origin iframes cannot be modified by browser extensions (browser security boundary).
- Content rendered as `<canvas>` or images has no text to select; only the "Copy all page text" button can help if the DOM contains the text.
- Pages that aggressively clear selections on every mouse event or rebuild their DOM with custom code may need a site-specific rule.

## Troubleshooting

If a specific page still blocks copying, open DevTools there and check:
- Whether the protected text is inside a cross-origin `<iframe>`.
- Which listeners fire on `copy` / `keydown` / `mouseup` (DevTools → Sources → Event Listener Breakpoints).
- Any `user-select` rules or `getSelection().removeAllRanges()` calls.

Send me the offending JavaScript snippet or a publicly reachable lesson URL and I can add a targeted fix.
