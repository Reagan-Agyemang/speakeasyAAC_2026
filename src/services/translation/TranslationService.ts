import { SupportedLanguage, TranslationProvider } from './types';
import { GoogleTranslationProvider } from './GoogleTranslationProvider';

class TranslationServiceClass {
  public provider: TranslationProvider;
  private sourceLanguage: SupportedLanguage = 'en';
  private targetLanguage: SupportedLanguage = 'en';

  constructor() {
    // Default to Google Translation provider
    this.provider = new GoogleTranslationProvider();
  }

  setProvider(provider: TranslationProvider) {
    this.provider = provider;
  }

  setLanguages(source: SupportedLanguage, target: SupportedLanguage) {
    this.sourceLanguage = source;
    this.targetLanguage = target;
  }

  async translate(text: string, from?: SupportedLanguage, to?: SupportedLanguage): Promise<string> {
    const source = from || this.sourceLanguage;
    const target = to || this.targetLanguage;
    
    if (source === target) {
      return text;
    }
    
    try {
      return await this.provider.translate(text, source, target);
    } catch (error) {
      console.error('[TranslationService] Translation failed:', error);
      // Fallback to original text on failure
      return text;
    }
  }
}

export const TranslationService = new TranslationServiceClass();
