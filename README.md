# Hover Subs

A Chrome extension that shows the original text for Chrome-translated page content in a tooltip.

The extension is designed for the workflow where Chrome automatically translates pages into English and you want to inspect the source text without turning translation off.

## Features

- Shows a tooltip while hovering translated text.
- Lets you choose the modifier-key combination from the popup.
- Works when the modifier keys are already held before hover.
- Also works when you press the modifier keys after the pointer is already hovering the text.
- Prefers the exact original text captured from the page before translation changes the DOM.
- Falls back to Chrome's built-in Translator API when the original text cannot be recovered.

## Development

```bash
bun install
bun run check
bun run test
bun run build
```

## Build Output

Running `bun run build` creates an unpacked extension in `build/`.

## Load the Extension in Chrome

1. Open `chrome://extensions`.
2. Enable Developer mode.
3. Click **Load unpacked**.
4. Select the `build` directory.
5. After making changes, click **Reload** on the extension card.

## Usage

1. Let Chrome translate a page into English.
2. Open the extension popup.
3. Choose one or more modifier keys for activation.
4. Hover translated text while holding the configured modifier keys.

If the pointer is already over the text, pressing the configured modifier keys should also trigger the tooltip without needing to move the mouse again.

## How Text Resolution Works

The extension uses this order:

1. Recover the original text from the DOM snapshot captured before Chrome Translate rewrites the content.
2. If the original text is unavailable, use Chrome's built-in Translator API to translate the visible English text back into the detected source language.
3. If neither path is available, show nothing.

## Limitations

- Chrome Translate can restructure the DOM in different ways across sites, so recovery quality depends on the page markup.
- Dense card layouts, nested wrappers, and custom-rendered text can still make hover targeting imperfect.
- The Translator API is only available in supported Chrome versions and supported language pairs.
- Some pages render text in ways that content scripts cannot inspect reliably.

## Verification

Useful commands:

```bash
bun run check
bun run test
bun run build
bun run verify:browser
```

`bun run verify:browser` runs a local browser-based smoke test for the popup and tooltip behavior.

## Tech Stack

- Bun
- SvelteKit in CSR mode
- TypeScript
- Manifest V3
- Vitest
- Playwright
