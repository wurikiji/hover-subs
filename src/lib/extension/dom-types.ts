export interface HoverTarget {
  anchor: Node | Element;
  currentText: string;
  originalText: string | null;
  sourceLanguage: string | null;
}

export interface PointerSnapshot {
  ctrlKey: boolean;
  altKey: boolean;
  clientX: number;
  clientY: number;
  target: EventTarget | null;
}

export interface ModifierSnapshot {
  ctrlKey: boolean;
  altKey: boolean;
}

export interface TooltipAdapter {
  show(text: string, position: { x: number; y: number }): void;
  hide(): void;
  move(position: { x: number; y: number }): void;
}
