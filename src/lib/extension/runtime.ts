import type { ModifierSnapshot, PointerSnapshot, TooltipAdapter } from './dom-types';
import type { HoverSettings } from './settings';
import { DEFAULT_SETTINGS, loadSettings, normalizeSettings, SETTINGS_STORAGE_KEY } from './settings';
import { TextSnapshotRegistry } from './text-snapshot';
import { createTooltip } from './tooltip';
import { TranslatorService } from './translator';

function isModifierActive(snapshot: ModifierSnapshot, settings: HoverSettings): boolean {
  const required = Object.entries(settings.modifiers).filter(([, enabled]) => enabled);
  if (required.length === 0) {
    return false;
  }

  return required.every(([key]) => {
    switch (key) {
      case 'ctrl':
        return !!snapshot.ctrlKey;
      case 'alt':
        return !!snapshot.altKey;
      case 'shift':
        return !!snapshot.shiftKey;
      case 'meta':
        return !!snapshot.metaKey;
      default:
        return false;
    }
  });
}

type RuntimeDependencies = {
  resolveHoverTarget: TextSnapshotRegistry['resolveHoverTarget'];
  resolveHoverTargetAtPoint?: TextSnapshotRegistry['resolveHoverTargetAtPoint'];
  translateBack: TranslatorService['translateBack'];
  tooltip: TooltipAdapter;
  getSettings?: () => HoverSettings;
};

export function createHoverRuntime(dependencies: RuntimeDependencies) {
  let active = false;
  let lastPointerSnapshot: PointerSnapshot | null = null;
  const getSettings = (): HoverSettings => normalizeSettings(dependencies.getSettings?.() ?? DEFAULT_SETTINGS);

  async function evaluatePointer(snapshot: PointerSnapshot): Promise<void> {
    const currentlyActive = isModifierActive(snapshot, getSettings());
    if (!currentlyActive) {
      active = false;
      return;
    }

    active = true;
    const position = { x: snapshot.clientX, y: snapshot.clientY };
    const hoverTarget = dependencies.resolveHoverTargetAtPoint
      ? dependencies.resolveHoverTargetAtPoint(position.x, position.y, snapshot.target)
      : dependencies.resolveHoverTarget(snapshot.target);
    if (!hoverTarget) {
      dependencies.tooltip.hide();
      return;
    }

    dependencies.tooltip.move(position);

    if (hoverTarget.originalText && hoverTarget.originalText !== hoverTarget.currentText) {
      dependencies.tooltip.show(hoverTarget.originalText, position);
      return;
    }

    const fallback = await dependencies.translateBack(hoverTarget.currentText, hoverTarget.sourceLanguage);
    if (!active || !fallback) {
      dependencies.tooltip.hide();
      return;
    }

    dependencies.tooltip.show(fallback, position);
  }

  return {
    async handleModifierChange(snapshot: ModifierSnapshot): Promise<void> {
      active = isModifierActive(snapshot, getSettings());
      if (!active) {
        dependencies.tooltip.hide();
        return;
      }

      if (lastPointerSnapshot) {
        await evaluatePointer({
          ...lastPointerSnapshot,
          ctrlKey: snapshot.ctrlKey,
          altKey: snapshot.altKey,
          shiftKey: snapshot.shiftKey,
          metaKey: snapshot.metaKey
        });
      }
    },
    async handlePointerMove(snapshot: PointerSnapshot): Promise<void> {
      lastPointerSnapshot = {
        ctrlKey: !!snapshot.ctrlKey,
        altKey: !!snapshot.altKey,
        shiftKey: !!snapshot.shiftKey,
        metaKey: !!snapshot.metaKey,
        clientX: snapshot.clientX,
        clientY: snapshot.clientY,
        target: snapshot.target
      };
      await evaluatePointer(snapshot);
    },
    hide(): void {
      active = false;
      lastPointerSnapshot = null;
      dependencies.tooltip.hide();
    }
  };
}

export function startHoverSubs(): void {
  const registry = new TextSnapshotRegistry();
  const translatorService = new TranslatorService();
  const tooltip = createTooltip();
  let settings = DEFAULT_SETTINGS;
  const runtime = createHoverRuntime({
    resolveHoverTarget: registry.resolveHoverTarget.bind(registry),
    resolveHoverTargetAtPoint: registry.resolveHoverTargetAtPoint.bind(registry),
    translateBack: translatorService.translateBack.bind(translatorService),
    tooltip,
    getSettings: () => settings
  });

  registry.scan(document);
  void loadSettings().then((loaded) => {
    settings = loaded;
  });

  const observer = new MutationObserver((records) => {
    records.forEach((record) => registry.captureMutation(record));
  });

  observer.observe(document, {
    subtree: true,
    childList: true,
    characterData: true
  });

  document.addEventListener('keydown', (event) => {
    void runtime.handleModifierChange(event);
  });

  document.addEventListener('keyup', (event) => {
    void runtime.handleModifierChange(event);
  });

  document.addEventListener(
    'pointermove',
    (event) => {
      void runtime.handlePointerMove({
        ctrlKey: event.ctrlKey,
        altKey: event.altKey,
        shiftKey: event.shiftKey,
        metaKey: event.metaKey,
        clientX: event.clientX,
        clientY: event.clientY,
        target: event.target
      });
    },
    true
  );

  document.addEventListener('mouseleave', () => runtime.hide(), true);
  window.addEventListener('blur', () => runtime.hide());
  window.addEventListener('scroll', () => runtime.hide(), true);

  if (chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'sync' || !changes[SETTINGS_STORAGE_KEY]) {
        return;
      }

      settings = normalizeSettings(changes[SETTINGS_STORAGE_KEY].newValue);
      runtime.hide();
    });
  }
}
