import { describe, expect, it } from 'vitest';

import { TextSnapshotRegistry } from './text-snapshot';

describe('TextSnapshotRegistry', () => {
  it('preserves the original text when a tracked text node changes', () => {
    document.body.innerHTML = '<p id="copy">Hola mundo</p>';

    const paragraph = document.getElementById('copy');
    const textNode = paragraph?.firstChild;
    expect(textNode).toBeInstanceOf(Text);

    const registry = new TextSnapshotRegistry();
    registry.scan(document);

    textNode!.textContent = 'Hello world';
    registry.captureTextNode(textNode as Text);

    const resolved = registry.resolveHoverTarget(textNode ?? null);
    expect(resolved).toMatchObject({
      currentText: 'Hello world',
      originalText: 'Hola mundo'
    });
  });

  it('tracks editable surfaces by preserving their initial value', () => {
    document.body.innerHTML = '<textarea id="editor">Bonjour</textarea>';

    const textarea = document.getElementById('editor') as HTMLTextAreaElement;
    const registry = new TextSnapshotRegistry();
    registry.scan(document);

    textarea.value = 'Hello';

    const resolved = registry.resolveHoverTarget(textarea);
    expect(resolved).toMatchObject({
      currentText: 'Hello',
      originalText: 'Bonjour'
    });
  });

  it('reads language metadata from the nearest lang-bearing element', () => {
    document.body.innerHTML = '<section lang="ja"><p id="copy">Hello</p></section>';

    const target = document.getElementById('copy');
    const registry = new TextSnapshotRegistry();
    registry.scan(document);

    const resolved = registry.resolveHoverTarget(target);
    expect(resolved?.sourceLanguage).toBe('ja');
  });

  it('resolves nested translated text when hovering a wrapper element', () => {
    document.body.innerHTML = '<div lang="ko" id="card"><span><strong>안녕하세요</strong></span></div>';

    const strong = document.querySelector('strong') as HTMLElement;
    const wrapper = document.getElementById('card') as HTMLElement;
    const registry = new TextSnapshotRegistry();
    registry.scan(document);

    strong.firstChild!.textContent = 'Hello';
    registry.captureTextNode(strong.firstChild as Text);

    const resolved = registry.resolveHoverTarget(wrapper);
    expect(resolved).toMatchObject({
      currentText: 'Hello',
      originalText: '안녕하세요',
      sourceLanguage: 'ko'
    });
  });

  it('preserves the original text when translation replaces the text node', () => {
    document.body.innerHTML = '<div lang="ko" id="card"><span><strong>안녕하세요</strong></span></div>';

    const strong = document.querySelector('strong') as HTMLElement;
    const wrapper = document.getElementById('card') as HTMLElement;
    const registry = new TextSnapshotRegistry();
    registry.scan(document);

    strong.textContent = 'Hello';
    registry.captureTextNode(strong.firstChild as Text);

    const resolved = registry.resolveHoverTarget(wrapper);
    expect(resolved).toMatchObject({
      currentText: 'Hello',
      originalText: '안녕하세요',
      sourceLanguage: 'ko'
    });
  });
});
