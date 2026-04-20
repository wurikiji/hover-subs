type TranslatorFactory = NonNullable<Window['Translator']>;
type TranslatorLike = Awaited<ReturnType<TranslatorFactory['create']>>;

function normalizeLanguage(language: string | null | undefined): string | null {
  const value = (language ?? '').trim();
  if (!value) {
    return null;
  }

  return value.split('-')[0].toLowerCase();
}

export class TranslatorService {
  private readonly translators = new Map<string, Promise<TranslatorLike | null>>();

  async translateBack(text: string, sourceLanguage: string | null): Promise<string | null> {
    const normalizedLanguage = normalizeLanguage(sourceLanguage);
    const normalizedText = text.trim();
    if (!normalizedLanguage || !normalizedText || normalizedLanguage === 'en') {
      return null;
    }

    const translatorFactory = window.Translator;
    if (!translatorFactory) {
      return null;
    }

    const key = `en:${normalizedLanguage}`;
    const translator = await this.getOrCreateTranslator(translatorFactory, key, normalizedLanguage);
    if (!translator) {
      return null;
    }

    return translator.translate(normalizedText);
  }

  private async getOrCreateTranslator(
    translatorFactory: TranslatorFactory,
    key: string,
    targetLanguage: string
  ): Promise<TranslatorLike | null> {
    const existing = this.translators.get(key);
    if (existing) {
      return existing;
    }

    const created = this.createTranslator(translatorFactory, targetLanguage);
    this.translators.set(key, created);

    const resolved = await created;
    if (!resolved) {
      this.translators.delete(key);
    }

    return resolved;
  }

  private async createTranslator(
    translatorFactory: TranslatorFactory,
    targetLanguage: string
  ): Promise<TranslatorLike | null> {
    const pair = {
      sourceLanguage: 'en',
      targetLanguage
    };

    const availability = await translatorFactory.availability(pair);
    if (availability === 'unavailable') {
      return null;
    }

    const translator = await translatorFactory.create(pair);
    if (translator.ready) {
      await translator.ready;
    }

    return translator;
  }
}
