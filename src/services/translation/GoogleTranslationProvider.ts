import { SupportedLanguage, TranslationProvider } from './types';

export class GoogleTranslationProvider implements TranslationProvider {
  async translate(text: string, from: SupportedLanguage, to: SupportedLanguage): Promise<string> {
    if (from === to) return text;
    try {
      const response = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encodeURIComponent(text)}`);
      if (!response.ok) throw new Error(`HTTP error ${response.status}`);
      const data = await response.json();
      return data[0][0][0];
    } catch (e) {
      console.warn('Google translation failed', e);
      throw e;
    }
  }
}
