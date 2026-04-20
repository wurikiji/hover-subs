# Hover Subs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Bun-managed SvelteKit CSR Chrome extension that shows original text in a tooltip on `Ctrl` + `Option` hover over translated text, with Chrome Translator API fallback.

**Architecture:** Use SvelteKit only for extension UI assets and static packaging, while the content script remains a focused TypeScript runtime under `src/lib/extension`. Preserve original DOM text before translation, observe mutations, and resolve tooltip content from either preserved text or Translator API fallback.

**Tech Stack:** Bun, SvelteKit, TypeScript, Vite, Vitest, Manifest V3

---

### Task 1: Project Scaffold

**Files:**
- Create: `package.json`
- Create: `bun.lock` (generated)
- Create: `tsconfig.json`
- Create: `svelte.config.js`
- Create: `vite.config.ts`
- Create: `src/app.html`
- Create: `src/routes/+layout.ts`
- Create: `src/routes/+page.svelte`
- Create: `static/manifest.json`
- Create: `static/icons/.gitkeep`

- [ ] **Step 1: Create the project manifest and scripts**

```json
{
  "name": "hover-subs",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite dev",
    "build": "vite build",
    "check": "svelte-kit sync && svelte-check --tsconfig ./tsconfig.json",
    "test": "vitest run"
  }
}
```

- [ ] **Step 2: Install SvelteKit and test dependencies with Bun**

Run: `bun install`
Expected: lockfile written and dependency install succeeds

- [ ] **Step 3: Add static CSR SvelteKit configuration**

```ts
// src/routes/+layout.ts
export const ssr = false;
export const prerender = true;
```

- [ ] **Step 4: Add MV3 manifest and popup entry**

```json
{
  "manifest_version": 3,
  "name": "Hover Subs",
  "version": "0.1.0",
  "action": { "default_popup": "index.html" },
  "permissions": ["storage"],
  "host_permissions": ["<all_urls>"],
  "content_scripts": [{ "matches": ["<all_urls>"], "js": ["content.js"], "run_at": "document_start" }]
}
```

- [ ] **Step 5: Run the build scaffold**

Run: `bun run build`
Expected: `build/` contains popup assets and extension files

### Task 2: Text Snapshot and Hover Resolution

**Files:**
- Create: `src/lib/extension/dom-types.ts`
- Create: `src/lib/extension/text-snapshot.ts`
- Create: `src/lib/extension/hover-resolver.ts`
- Test: `src/lib/extension/text-snapshot.test.ts`

- [ ] **Step 1: Write failing tests for original-text preservation and target resolution**

```ts
it('preserves the original text when a tracked text node changes', () => {
  // snapshot original, mutate node, expect original + current mapping
});
```

- [ ] **Step 2: Run the targeted test to verify it fails**

Run: `bun test src/lib/extension/text-snapshot.test.ts`
Expected: FAIL because snapshot utilities do not exist yet

- [ ] **Step 3: Implement minimal snapshot registry and hover resolver**

```ts
export class TextSnapshotRegistry {
  scan(root: ParentNode): void {}
  getOriginalForNode(node: Node): string | null { return null; }
  resolveTargetAtPoint(target: EventTarget | null): HoverTarget | null { return null; }
}
```

- [ ] **Step 4: Run the targeted test to verify it passes**

Run: `bun test src/lib/extension/text-snapshot.test.ts`
Expected: PASS

### Task 3: Translator API Fallback

**Files:**
- Create: `src/lib/extension/translator.ts`
- Test: `src/lib/extension/translator.test.ts`

- [ ] **Step 1: Write failing tests for API detection, caching, and fallback translation**

```ts
it('returns null when Translator is unavailable', async () => {
  // expect null
});
```

- [ ] **Step 2: Run the targeted test to verify it fails**

Run: `bun test src/lib/extension/translator.test.ts`
Expected: FAIL because translator service does not exist yet

- [ ] **Step 3: Implement translator service**

```ts
export async function translateBack(text: string, sourceLanguage: string, targetLanguage = 'en') {
  // feature-detect Translator, create/cache pair translator, translate
}
```

- [ ] **Step 4: Run the targeted test to verify it passes**

Run: `bun test src/lib/extension/translator.test.ts`
Expected: PASS

### Task 4: Tooltip Runtime and Content Script

**Files:**
- Create: `src/lib/extension/tooltip.ts`
- Create: `src/lib/extension/runtime.ts`
- Create: `src/content.ts`
- Test: `src/lib/extension/runtime.test.ts`

- [ ] **Step 1: Write failing tests for modifier-gated hover behavior**

```ts
it('shows a tooltip only while ctrl and alt are pressed', async () => {
  // dispatch pointer + keyboard state, expect show/hide transitions
});
```

- [ ] **Step 2: Run the targeted test to verify it fails**

Run: `bun test src/lib/extension/runtime.test.ts`
Expected: FAIL because runtime does not exist yet

- [ ] **Step 3: Implement tooltip renderer and runtime wiring**

```ts
export function startHoverSubs(): void {
  // install listeners, resolve source text, update tooltip
}
```

- [ ] **Step 4: Run the targeted test to verify it passes**

Run: `bun test src/lib/extension/runtime.test.ts`
Expected: PASS

### Task 5: Popup UI and Verification

**Files:**
- Modify: `src/routes/+page.svelte`
- Create: `README.md`

- [ ] **Step 1: Add popup UI describing usage and API availability**

```svelte
<main>
  <h1>Hover Subs</h1>
  <p>Hold Ctrl + Option and hover translated text.</p>
</main>
```

- [ ] **Step 2: Run typecheck and test suite**

Run: `bun run check && bun test`
Expected: all checks pass

- [ ] **Step 3: Run production build**

Run: `bun run build`
Expected: build succeeds and emits extension assets

- [ ] **Step 4: Document install steps**

```md
1. Run `bun install`
2. Run `bun run build`
3. Load the `build` directory as an unpacked Chrome extension
```
