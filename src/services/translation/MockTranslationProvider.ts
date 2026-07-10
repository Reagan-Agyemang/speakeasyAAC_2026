import { SupportedLanguage, TranslationProvider } from './types';

export class MockTranslationProvider implements TranslationProvider {
  private dictionary: Record<string, Record<string, string>> = {
    'hello': {
      'en': 'hello',
      'fr': 'bonjour',
      'tw': 'maakye'
    },
    'thank you': {
      'en': 'thank you',
      'fr': 'merci',
      'tw': 'medaase'
    },
    'how are you?': {
      'en': 'how are you?',
      'fr': 'comment allez-vous?',
      'tw': 'ete sen?'
    }
  };

  async translate(text: string, from: SupportedLanguage, to: SupportedLanguage): Promise<string> {
    const lowerText = text.toLowerCase().trim();
    if (this.dictionary[lowerText] && this.dictionary[lowerText][to]) {
      return this.dictionary[lowerText][to];
    }
    
    // Fallback pseudo-translation if not in dictionary
    if (from === to) return text;
    return `[${to}] ${text}`;
  }
}
