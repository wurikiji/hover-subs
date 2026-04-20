import { afterEach, describe, expect, it, vi } from 'vitest';

import { TranslatorService } from './translator';

describe('TranslatorService', () => {
  afterEach(() => {
    delete window.Translator;
  });

  it('returns null when Translator is unavailable', async () => {
    const service = new TranslatorService();

    await expect(service.translateBack('Hello world', 'es')).resolves.toBeNull();
  });

  it('creates and caches a translator for the english-to-source pair', async () => {
    const availability = vi.fn().mockResolvedValue('available');
    const translate = vi.fn().mockResolvedValue('Hola mundo');
    const create = vi.fn().mockResolvedValue({ translate });

    window.Translator = {
      availability,
      create
    };

    const service = new TranslatorService();
    await expect(service.translateBack('Hello world', 'es')).resolves.toBe('Hola mundo');
    await expect(service.translateBack('Hello world', 'es')).resolves.toBe('Hola mundo');

    expect(availability).toHaveBeenCalledWith({
      sourceLanguage: 'en',
      targetLanguage: 'es'
    });
    expect(create).toHaveBeenCalledTimes(1);
    expect(translate).toHaveBeenCalledTimes(2);
  });

  it('returns null when the requested language pair is unavailable', async () => {
    window.Translator = {
      availability: vi.fn().mockResolvedValue('unavailable'),
      create: vi.fn()
    };

    const service = new TranslatorService();
    await expect(service.translateBack('Hello world', 'xx')).resolves.toBeNull();
  });
});
