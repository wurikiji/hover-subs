import type { ModifierSnapshot, PointerSnapshot, TooltipAdapter } from './dom-types';
import { TextSnapshotRegistry } from './text-snapshot';
import { createTooltip } from './tooltip';
import { TranslatorService } from './translator';

function isModifierActive(snapshot: ModifierSnapshot): boolean {
  return snapshot.ctrlKey && snapshot.altKey;
}

type RuntimeDependencies = {
  resolveHoverTarget: TextSnapshotRegistry['resolveHoverTarget'];
  translateBack: TranslatorService['translateBack'];
  tooltip: TooltipAdapter;
};

export function createHoverRuntime(dependencies: RuntimeDependencies) {
  let active = false;

  return {
    handleModifierChange(snapshot: ModifierSnapshot): void {
      active = isModifierActive(snapshot);
      if (!active) {
        dependencies.tooltip.hide();
      }
    },
    async handlePointerMove(snapshot: PointerSnapshot): Promise<void> {
      const currentlyActive = isModifierActive(snapshot);
      if (!currentlyActive) {
        active = false;
        return;
      }

      active = true;
      const position = { x: snapshot.clientX, y: snapshot.clientY };
      const hoverTarget = dependencies.resolveHoverTarget(snapshot.target);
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
    },
    hide(): void {
      active = false;
      dependencies.tooltip.hide();
    }
  };
}

export function startHoverSubs(): void {
  const registry = new TextSnapshotRegistry();
  const translatorService = new TranslatorService();
  const tooltip = createTooltip();
  const runtime = createHoverRuntime({
    resolveHoverTarget: registry.resolveHoverTarget.bind(registry),
    translateBack: translatorService.translateBack.bind(translatorService),
    tooltip
  });

  registry.scan(document);

  const observer = new MutationObserver((records) => {
    records.forEach((record) => registry.captureMutation(record));
  });

  observer.observe(document, {
    subtree: true,
    childList: true,
    characterData: true
  });

  document.addEventListener('keydown', (event) => {
    runtime.handleModifierChange(event);
  });

  document.addEventListener('keyup', (event) => {
    runtime.handleModifierChange(event);
  });

  document.addEventListener(
    'pointermove',
    (event) => {
      void runtime.handlePointerMove(event);
    },
    true
  );

  document.addEventListener('mouseleave', () => runtime.hide(), true);
  window.addEventListener('blur', () => runtime.hide());
  window.addEventListener('scroll', () => runtime.hide(), true);
}
