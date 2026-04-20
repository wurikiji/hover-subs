import type { TooltipAdapter } from './dom-types';

const TOOLTIP_ID = 'hover-subs-tooltip';

function ensureTooltipElement(): HTMLDivElement {
  const existing = document.getElementById(TOOLTIP_ID);
  if (existing instanceof HTMLDivElement) {
    return existing;
  }

  const tooltip = document.createElement('div');
  tooltip.id = TOOLTIP_ID;
  tooltip.style.position = 'fixed';
  tooltip.style.top = '0';
  tooltip.style.left = '0';
  tooltip.style.maxWidth = '360px';
  tooltip.style.padding = '8px 10px';
  tooltip.style.borderRadius = '10px';
  tooltip.style.background = 'rgba(28, 25, 23, 0.94)';
  tooltip.style.color = '#fff';
  tooltip.style.font = '13px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  tooltip.style.boxShadow = '0 10px 30px rgba(0, 0, 0, 0.25)';
  tooltip.style.pointerEvents = 'none';
  tooltip.style.zIndex = '2147483647';
  tooltip.style.whiteSpace = 'pre-wrap';
  tooltip.style.display = 'none';
  document.documentElement.appendChild(tooltip);
  return tooltip;
}

export function createTooltip(): TooltipAdapter {
  const element = ensureTooltipElement();

  return {
    show(text, position) {
      element.textContent = text;
      element.style.display = 'block';
      this.move(position);
    },
    hide() {
      element.style.display = 'none';
      element.textContent = '';
    },
    move(position) {
      const offset = 14;
      element.style.transform = `translate(${position.x + offset}px, ${position.y + offset}px)`;
    }
  };
}
