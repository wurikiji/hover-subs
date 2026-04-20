<script lang="ts">
  import { onMount } from 'svelte';
  import { DEFAULT_SETTINGS, type HoverSettings, saveSettings, loadSettings, type ModifierKey } from '$lib/extension/settings';

  const hasTranslator = typeof window !== 'undefined' && 'Translator' in window;
  const modifierLabels: Record<ModifierKey, string> = {
    ctrl: 'Control',
    alt: 'Option / Alt',
    shift: 'Shift',
    meta: 'Command / Meta'
  };

  let settings: HoverSettings = DEFAULT_SETTINGS;
  let saving = false;

  onMount(async () => {
    settings = await loadSettings();
  });

  async function updateModifier(key: ModifierKey, enabled: boolean) {
    const nextSettings: HoverSettings = {
      modifiers: {
        ...settings.modifiers,
        [key]: enabled
      }
    };

    const activeCount = Object.values(nextSettings.modifiers).filter(Boolean).length;
    settings = activeCount > 0 ? nextSettings : settings;
    if (activeCount === 0) {
      return;
    }

    saving = true;
    await saveSettings(nextSettings);
    saving = false;
  }
</script>

<svelte:head>
  <title>Hover Subs</title>
</svelte:head>

<main class="shell">
  <p class="eyebrow">Chrome extension</p>
  <h1>Hover Subs</h1>
  <p class="lede">Hold <strong>Ctrl</strong> + <strong>Option</strong> and hover translated text to reveal the original text.</p>

  <section class="card">
    <h2>Hover shortcut</h2>
    <p class="helper">Choose one or more modifier keys. At least one key must stay enabled.</p>

    <div class="toggles">
      {#each Object.entries(modifierLabels) as [key, label]}
        <label class="toggle">
          <input
            type="checkbox"
            checked={settings.modifiers[key as ModifierKey]}
            on:change={(event) => updateModifier(key as ModifierKey, (event.currentTarget as HTMLInputElement).checked)}
          />
          <span>{label}</span>
        </label>
      {/each}
    </div>

    <p class="status">{saving ? 'Saving shortcut...' : 'Shortcut saved to Chrome sync storage.'}</p>
  </section>

  <section class="card">
    <h2>How it works</h2>
    <p>The extension tries to recover the exact original page text first. If that is unavailable, it can use Chrome&apos;s built-in Translator API as a fallback.</p>
  </section>

  <section class="card">
    <h2>Browser status</h2>
    <p>{hasTranslator ? 'Translator API detected in this browser context.' : 'Translator API not detected in this popup context.'}</p>
  </section>
</main>

<style>
  :global(body) {
    margin: 0;
    font-family: "Iowan Old Style", "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif;
    background:
      radial-gradient(circle at top right, rgba(228, 190, 141, 0.55), transparent 42%),
      linear-gradient(180deg, #f6f0e4 0%, #efe6d7 100%);
    color: #1c1917;
    min-width: 320px;
  }

  .shell {
    padding: 18px;
  }

  .eyebrow {
    margin: 0 0 8px;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #9a3412;
  }

  h1 {
    margin: 0;
    font-size: 28px;
    line-height: 1;
  }

  .lede {
    margin: 12px 0 16px;
    font-size: 14px;
    line-height: 1.4;
  }

  .card {
    margin-top: 12px;
    padding: 14px;
    border: 1px solid rgba(28, 25, 23, 0.12);
    border-radius: 14px;
    background: rgba(255, 252, 245, 0.78);
    box-shadow: 0 10px 30px rgba(120, 53, 15, 0.08);
  }

  h2 {
    margin: 0 0 6px;
    font-size: 15px;
  }

  .card p {
    margin: 0;
    font-size: 13px;
    line-height: 1.45;
  }

  .helper {
    margin-bottom: 10px;
  }

  .toggles {
    display: grid;
    gap: 8px;
  }

  .toggle {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 13px;
  }

  .toggle input {
    width: 16px;
    height: 16px;
    accent-color: #c2410c;
  }

  .status {
    margin-top: 10px;
    color: #9a3412;
  }
</style>
