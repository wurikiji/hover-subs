import { describe, expect, it, vi } from 'vitest';

import { createHoverRuntime } from './runtime';
import type { HoverTarget } from './dom-types';
import type { HoverSettings } from './settings';

function hoverTarget(overrides: Partial<HoverTarget> = {}): HoverTarget {
  return {
    anchor: document.body,
    currentText: 'Hello world',
    originalText: 'Hola mundo',
    sourceLanguage: 'es',
    ...overrides
  };
}

describe('createHoverRuntime', () => {
  it('shows a tooltip only while the configured modifier keys are pressed', async () => {
    const show = vi.fn();
    const hide = vi.fn();
    const move = vi.fn();
    const resolveHoverTarget = vi.fn().mockReturnValue(hoverTarget());
    const resolveHoverTargetAtPoint = vi.fn().mockReturnValue(hoverTarget());
    const translateBack = vi.fn();
    const settings: HoverSettings = {
      modifiers: {
        ctrl: true,
        alt: true,
        shift: false,
        meta: false
      }
    };

    const runtime = createHoverRuntime({
      resolveHoverTarget,
      resolveHoverTargetAtPoint,
      translateBack,
      tooltip: { show, hide, move },
      getSettings: () => settings
    });

    await runtime.handlePointerMove({
      ctrlKey: false,
      altKey: true,
      clientX: 10,
      clientY: 20,
      target: document.body
    });
    expect(show).not.toHaveBeenCalled();

    await runtime.handlePointerMove({
      ctrlKey: true,
      altKey: true,
      clientX: 10,
      clientY: 20,
      target: document.body
    });
    expect(show).toHaveBeenCalledWith('Hola mundo', { x: 10, y: 20 });
    expect(move).toHaveBeenCalledWith({ x: 10, y: 20 });
    expect(resolveHoverTargetAtPoint).toHaveBeenCalledWith(10, 20, document.body);

    runtime.handleModifierChange({ ctrlKey: false, altKey: true });
    expect(hide).toHaveBeenCalled();
    expect(translateBack).not.toHaveBeenCalled();
  });

  it('uses translator fallback when original text is unavailable', async () => {
    const show = vi.fn();
    const resolveHoverTarget = vi.fn().mockReturnValue(
      hoverTarget({
        originalText: null,
        sourceLanguage: 'ja'
      })
    );
    const translateBack = vi.fn().mockResolvedValue('こんにちは世界');

    const runtime = createHoverRuntime({
      resolveHoverTarget,
      resolveHoverTargetAtPoint: vi.fn().mockReturnValue(
        hoverTarget({
          originalText: null,
          sourceLanguage: 'ja'
        })
      ),
      translateBack,
      tooltip: { show, hide: vi.fn(), move: vi.fn() },
      getSettings: () => ({
        modifiers: {
          ctrl: true,
          alt: true,
          shift: false,
          meta: false
        }
      })
    });

    await runtime.handlePointerMove({
      ctrlKey: true,
      altKey: true,
      clientX: 5,
      clientY: 6,
      target: document.body
    });

    expect(translateBack).toHaveBeenCalledWith('Hello world', 'ja');
    expect(show).toHaveBeenCalledWith('こんにちは世界', { x: 5, y: 6 });
  });

  it('supports a popup-configured shift-only shortcut', async () => {
    const show = vi.fn();
    const resolveHoverTarget = vi.fn().mockReturnValue(hoverTarget());

    const runtime = createHoverRuntime({
      resolveHoverTarget,
      resolveHoverTargetAtPoint: vi.fn().mockReturnValue(hoverTarget()),
      translateBack: vi.fn(),
      tooltip: { show, hide: vi.fn(), move: vi.fn() },
      getSettings: () => ({
        modifiers: {
          ctrl: false,
          alt: false,
          shift: true,
          meta: false
        }
      })
    });

    await runtime.handlePointerMove({
      ctrlKey: true,
      altKey: true,
      shiftKey: false,
      metaKey: false,
      clientX: 5,
      clientY: 6,
      target: document.body
    });
    expect(show).not.toHaveBeenCalled();

    await runtime.handlePointerMove({
      ctrlKey: false,
      altKey: false,
      shiftKey: true,
      metaKey: false,
      clientX: 8,
      clientY: 9,
      target: document.body
    });
    expect(show).toHaveBeenCalledWith('Hola mundo', { x: 8, y: 9 });
  });

  it('shows the tooltip when modifiers are pressed after the pointer is already hovering', async () => {
    const show = vi.fn();
    const hide = vi.fn();
    const move = vi.fn();
    const resolveHoverTarget = vi.fn().mockReturnValue(hoverTarget());

    const runtime = createHoverRuntime({
      resolveHoverTarget,
      resolveHoverTargetAtPoint: vi.fn().mockReturnValue(hoverTarget()),
      translateBack: vi.fn(),
      tooltip: { show, hide, move },
      getSettings: () => ({
        modifiers: {
          ctrl: true,
          alt: true,
          shift: false,
          meta: false
        }
      })
    });

    await runtime.handlePointerMove({
      ctrlKey: false,
      altKey: false,
      shiftKey: false,
      metaKey: false,
      clientX: 21,
      clientY: 34,
      target: document.body
    });
    expect(show).not.toHaveBeenCalled();

    await runtime.handleModifierChange({
      ctrlKey: true,
      altKey: true,
      shiftKey: false,
      metaKey: false
    });

    expect(show).toHaveBeenCalledWith('Hola mundo', { x: 21, y: 34 });
    expect(move).toHaveBeenCalledWith({ x: 21, y: 34 });
    expect(hide).not.toHaveBeenCalled();
  });
});
