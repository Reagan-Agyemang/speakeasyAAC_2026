import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './translations/en';
import fr from './translations/fr';
import tw from './translations/tw';

const resources = {
  en: { translation: en },
  fr: { translation: fr },
  tw: { translation: tw },
};

i18n
  .use(initReactI18next)
  .init({
    compatibilityJSON: 'v3',
    resources,
    lng: 'en', // default language
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false, // react already safes from xss
    },
  });

export default i18n;
