export type ModifierKey = 'ctrl' | 'alt' | 'shift' | 'meta';

export interface HoverSettings {
  modifiers: Record<ModifierKey, boolean>;
}

export const SETTINGS_STORAGE_KEY = 'hoverSubsSettings';

export const DEFAULT_SETTINGS: HoverSettings = {
  modifiers: {
    ctrl: true,
    alt: true,
    shift: false,
    meta: false
  }
};

function normalizeBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

export function normalizeSettings(input: unknown): HoverSettings {
  const candidate = typeof input === 'object' && input !== null ? (input as Partial<HoverSettings>) : {};
  const modifiers = typeof candidate.modifiers === 'object' && candidate.modifiers !== null ? candidate.modifiers : {};

  return {
    modifiers: {
      ctrl: normalizeBoolean((modifiers as Partial<Record<ModifierKey, boolean>>).ctrl, DEFAULT_SETTINGS.modifiers.ctrl),
      alt: normalizeBoolean((modifiers as Partial<Record<ModifierKey, boolean>>).alt, DEFAULT_SETTINGS.modifiers.alt),
      shift: normalizeBoolean((modifiers as Partial<Record<ModifierKey, boolean>>).shift, DEFAULT_SETTINGS.modifiers.shift),
      meta: normalizeBoolean((modifiers as Partial<Record<ModifierKey, boolean>>).meta, DEFAULT_SETTINGS.modifiers.meta)
    }
  };
}

export async function loadSettings(): Promise<HoverSettings> {
  if (typeof chrome === 'undefined' || !chrome.storage?.sync) {
    return DEFAULT_SETTINGS;
  }

  const stored = await chrome.storage.sync.get(SETTINGS_STORAGE_KEY);
  return normalizeSettings(stored[SETTINGS_STORAGE_KEY]);
}

export async function saveSettings(settings: HoverSettings): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.storage?.sync) {
    return;
  }

  await chrome.storage.sync.set({
    [SETTINGS_STORAGE_KEY]: normalizeSettings(settings)
  });
}
