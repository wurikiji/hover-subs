<script lang="ts">
  const hasTranslator = typeof window !== 'undefined' && 'Translator' in window;
</script>

<svelte:head>
  <title>Hover Subs</title>
</svelte:head>

<main class="shell">
  <p class="eyebrow">Chrome extension</p>
  <h1>Hover Subs</h1>
  <p class="lede">Hold <strong>Ctrl</strong> + <strong>Option</strong> and hover translated text to reveal the original text.</p>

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
</style>
