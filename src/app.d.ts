// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
  interface Window {
    Translator?: TranslatorConstructor;
  }
}

interface TranslatorAvailabilityOptions {
  sourceLanguage: string;
  targetLanguage: string;
}

interface TranslatorMonitorEventMap {
  downloadprogress: Event;
}

interface TranslatorMonitor extends EventTarget {
  addEventListener<K extends keyof TranslatorMonitorEventMap>(
    type: K,
    listener: (event: TranslatorMonitorEventMap[K]) => void
  ): void;
}

interface TranslatorInstance {
  readonly ready?: Promise<void>;
  translate(text: string): Promise<string>;
}

interface TranslatorConstructor {
  availability(options: TranslatorAvailabilityOptions): Promise<
    'unavailable' | 'downloadable' | 'downloading' | 'available'
  >;
  create(options: TranslatorAvailabilityOptions & { monitor?: (monitor: TranslatorMonitor) => void }): Promise<TranslatorInstance>;
}

export {};
