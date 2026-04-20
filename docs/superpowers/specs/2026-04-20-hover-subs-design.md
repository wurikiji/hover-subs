# Hover Subs Design

## Goal

Build a Chrome extension that, on pages translated to English in Chrome, shows the original text in a tooltip when the user hovers while holding `Ctrl` + `Option`.

## Product Behavior

- The extension runs in Chrome tabs and targets translated page text first.
- When the user holds `Ctrl` and `Option` (`Alt` on non-mac keyboards) and hovers translated text, the extension shows a tooltip near the pointer.
- The tooltip prefers exact original text captured from the page before Chrome Translate rewrites it.
- If the exact original text is unavailable, the extension uses Chrome's built-in `Translator` API to translate the visible English text back to the detected source language.
- If neither source recovery nor translator fallback is available, the extension shows nothing.
- Inputs, textareas, and contenteditable regions are supported on a best-effort basis where the text is readable from the DOM.

## Architecture

The extension uses Manifest V3 with a single content script and a small options-style popup page built with SvelteKit in CSR-only mode. The content script owns hover detection, modifier-key gating, original-text capture, DOM mutation observation, language detection, Translator API fallback, and tooltip rendering.

The page UI is intentionally minimal. The popup explains how the shortcut works, shows whether the browser exposes the AI translation API, and allows enabling debug mode later if needed.

## Core Components

### Manifest and Build

- `manifest.json`: MV3 config, content script registration, icons, popup entry, host permissions.
- SvelteKit app configured for static CSR output suitable for extension packaging.
- Bun manages dependencies, scripts, tests, and builds.

### Content Script Runtime

- A DOM scanner records text-bearing nodes and editable surfaces.
- A mutation observer watches text/value changes that likely correspond to page translation.
- A mapping layer stores:
  - original text by node/surface identity
  - current visible text by node/surface identity
  - best-effort page language metadata
- Pointer and keyboard listeners detect `Ctrl` + `Option` hover state and resolve the hovered text source.

### Tooltip

- A fixed-position overlay rendered in the page.
- Hidden by default.
- Repositions with pointer movement while the modifier keys remain pressed.
- Displays source-recovered text first, translator fallback second.

### Translator Fallback

- Uses `self.Translator` when present.
- Checks availability for the inferred source language to English reverse pair.
- Creates and caches translators per language pair.
- Fallback is silent on unsupported or unavailable pairs.

## Data Flow

1. Content script loads and scans text nodes plus editable surfaces.
2. The extension stores the original text snapshot.
3. Chrome Translate mutates page text.
4. Mutation observer updates current visible text while preserving the original snapshot.
5. User holds `Ctrl` + `Option` and hovers.
6. Hover resolver finds the nearest text-bearing target and visible text.
7. Resolver returns:
   - preserved original text if available and different from the visible text
   - otherwise Translator API output if available
   - otherwise `null`
8. Tooltip updates or remains hidden.

## Error Handling

- Ignore nodes with empty or whitespace-only text.
- Do nothing for cross-origin iframe content that is not script-accessible.
- Hide the tooltip on scroll, blur, modifier release, or pointer leaving the document.
- Swallow Translator API failures and unsupported-language cases without UI noise.

## Testing Strategy

- Unit tests for modifier matching, text extraction, snapshot mapping, mutation updates, and hover resolution.
- Unit tests for translator service behavior with supported, unsupported, and unavailable API states.
- Smoke test for manifest/build output generation.

## Constraints

- Chrome built-in translation can rewrite DOM in implementation-specific ways, so exact node-level recovery is best-effort rather than perfect.
- Chrome's `Translator` API is version-gated and may require model download.
- The extension must remain usable without remote services.
