import type { HoverTarget } from './dom-types';

type TrackedRecord = {
  originalText: string;
  currentText: string;
  sourceLanguage: string | null;
};

function normalizeText(text: string | null | undefined): string {
  return (text ?? '').trim();
}

function isTrackableTextNode(node: Node): node is Text {
  return node.nodeType === Node.TEXT_NODE && !!node.parentElement && !['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(node.parentElement.tagName);
}

function isEditableElement(node: Node): node is HTMLInputElement | HTMLTextAreaElement | HTMLElement {
  if (!(node instanceof HTMLElement)) {
    return false;
  }

  return (
    node instanceof HTMLTextAreaElement ||
    (node instanceof HTMLInputElement && /^(text|search|email|url|tel)$/i.test(node.type || 'text')) ||
    node.isContentEditable
  );
}

function readEditableValue(node: HTMLInputElement | HTMLTextAreaElement | HTMLElement): string {
  if (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement) {
    return normalizeText(node.value);
  }

  return normalizeText(node.textContent);
}

function normalizeLanguage(language: string | null | undefined): string | null {
  const value = (language ?? '').trim();
  if (!value) {
    return null;
  }

  return value.split('-')[0].toLowerCase();
}

function findTextNodeInSubtree(node: Node): Text | null {
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  let current = walker.nextNode();
  while (current) {
    if (current instanceof Text && normalizeText(current.textContent)) {
      return current;
    }

    current = walker.nextNode();
  }

  return null;
}

function findDirectTextNode(element: Element): Text | null {
  for (const child of element.childNodes) {
    if (child instanceof Text && normalizeText(child.textContent)) {
      return child;
    }
  }

  return null;
}

function isTranslationWrapper(element: Element): boolean {
  return element.tagName === 'FONT';
}

function findTextNodeAtPoint(x: number, y: number): Text | null {
  if (document.caretPositionFromPoint) {
    const caret = document.caretPositionFromPoint(x, y);
    if (caret?.offsetNode instanceof Text && normalizeText(caret.offsetNode.textContent)) {
      return caret.offsetNode;
    }
  }

  if (document.caretRangeFromPoint) {
    const range = document.caretRangeFromPoint(x, y);
    if (range?.startContainer instanceof Text && normalizeText(range.startContainer.textContent)) {
      return range.startContainer;
    }
  }

  return null;
}

export class TextSnapshotRegistry {
  private readonly textRecords = new WeakMap<Element, TrackedRecord>();
  private readonly elementRecords = new WeakMap<HTMLElement | HTMLInputElement | HTMLTextAreaElement, TrackedRecord>();

  scan(root: ParentNode): void {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ALL);

    let current: Node | null = walker.currentNode;
    while (current) {
      if (isTrackableTextNode(current)) {
        this.captureTextNode(current);
      } else if (isEditableElement(current)) {
        this.captureEditableElement(current);
      }

      current = walker.nextNode();
    }
  }

  captureTextNode(node: Text): void {
    const parent = node.parentElement;
    const text = normalizeText(node.textContent);
    if (!text || !parent) {
      return;
    }

    const existing = this.textRecords.get(parent);
    if (existing) {
      existing.currentText = text;
      return;
    }

    const inherited = isTranslationWrapper(parent) ? this.findAncestorRecord(parent) : null;
    const sourceLanguage = inherited?.sourceLanguage ?? this.resolveLanguage(parent);

    this.textRecords.set(parent, {
      originalText: inherited?.originalText ?? text,
      currentText: text,
      sourceLanguage
    });
  }

  captureEditableElement(node: HTMLInputElement | HTMLTextAreaElement | HTMLElement): void {
    const text = readEditableValue(node);
    if (!text) {
      return;
    }

    const existing = this.elementRecords.get(node);
    if (existing) {
      existing.currentText = text;
      return;
    }

    this.elementRecords.set(node, {
      originalText: text,
      currentText: text,
      sourceLanguage: this.resolveLanguage(node)
    });
  }

  captureMutation(record: MutationRecord): void {
    if (record.type === 'characterData' && record.target instanceof Text) {
      this.captureTextNode(record.target);
      return;
    }

    if (record.type === 'childList') {
      record.addedNodes.forEach((node) => {
        if (node instanceof Element || node instanceof DocumentFragment) {
          this.scan(node);
        } else if (node instanceof Text) {
          this.captureTextNode(node);
        }
      });
    }
  }

  resolveHoverTarget(target: EventTarget | null): HoverTarget | null {
    if (!(target instanceof Node)) {
      return null;
    }

    if (target instanceof Text) {
      const parent = target.parentElement;
      const record = parent ? this.textRecords.get(parent) : undefined;
      if (!record) {
        return null;
      }

      return {
        anchor: parent ?? target,
        currentText: record.currentText,
        originalText: record.originalText,
        sourceLanguage: record.sourceLanguage
      };
    }

    if (isEditableElement(target)) {
      this.captureEditableElement(target);
      const record = this.elementRecords.get(target);
      if (!record) {
        return null;
      }

      return {
        anchor: target,
        currentText: record.currentText,
        originalText: record.originalText,
        sourceLanguage: record.sourceLanguage
      };
    }

    const nestedText = findTextNodeInSubtree(target);
    if (nestedText) {
      this.captureTextNode(nestedText);
      return this.resolveHoverTarget(nestedText);
    }

    if (target instanceof Element) {
      const editableAncestor = target.closest('textarea, input, [contenteditable=""], [contenteditable="true"]');
      if (editableAncestor && isEditableElement(editableAncestor)) {
        return this.resolveHoverTarget(editableAncestor);
      }
    }

    return null;
  }

  resolveHoverTargetAtPoint(x: number, y: number, fallbackTarget: EventTarget | null): HoverTarget | null {
    const textNode = findTextNodeAtPoint(x, y);
    if (textNode) {
      this.captureTextNode(textNode);
      return this.resolveHoverTarget(textNode);
    }

    if (document.elementsFromPoint) {
      const elements = document.elementsFromPoint(x, y);
      for (const element of elements) {
        const directTextNode = findDirectTextNode(element);
        if (directTextNode) {
          this.captureTextNode(directTextNode);
          const resolved = this.resolveHoverTarget(directTextNode);
          if (resolved) {
            return resolved;
          }
        }
      }

      for (const element of elements) {
        const resolved = this.resolveHoverTarget(element);
        if (resolved) {
          return resolved;
        }
      }
    }

    return this.resolveHoverTarget(fallbackTarget);
  }

  private resolveLanguage(node: Element | null | undefined): string | null {
    const nearest = node?.closest('[lang]');
    if (nearest) {
      return normalizeLanguage(nearest.getAttribute('lang'));
    }

    return normalizeLanguage(document.documentElement.lang);
  }

  private findAncestorRecord(node: Element): TrackedRecord | null {
    let current = node.parentElement;
    while (current) {
      const record = this.textRecords.get(current);
      if (record) {
        return record;
      }

      current = current.parentElement;
    }

    return null;
  }
}
