# Hover Subs

Chrome extension that shows original or back-translated text in a tooltip when you hold your configured modifier keys and hover translated page text.

## Development

```bash
bun install
bun run check
bun run test
bun run build
```

## Load In Chrome

1. Open `chrome://extensions`.
2. Enable Developer mode.
3. Click **Load unpacked**.
4. Select the `build` directory.

## Usage

1. Let Chrome translate a page into English.
2. Open the extension popup and choose the modifier keys you want to use.
3. Hover translated text.

The extension first tries to recover the exact original text from the page. If that is unavailable and Chrome exposes the built-in `Translator` API for the language pair, it falls back to translating the visible English text back into the page language.
