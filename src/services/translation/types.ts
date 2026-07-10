export type SupportedLanguage = 'en' | 'fr' | 'tw';

export interface TranslationProvider {
  /**
   * Translate text from one language to another.
   * @param text The text to translate.
   * @param from The language code to translate from.
   * @param to The language code to translate to.
   * @returns The translated text.
   */
  translate(text: string, from: SupportedLanguage, to: SupportedLanguage): Promise<string>;
}
