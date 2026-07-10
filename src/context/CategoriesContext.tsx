import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CategoryData, Phrase } from '../types/category';
import { CATEGORIES as INITIAL_CATEGORIES } from '../constants/categories';
import { TranslationService } from '../services/translation/TranslationService';
import { SupportedLanguage } from '../services/translation/types';
import { useUser } from './UserContext';
import { StorageService } from '../services/storage.service';

const CATEGORIES_STORAGE_KEY = '@speakeasy_categories_v1';
const DELETED_PHRASES_KEY = '@speakeasy_deleted_phrases_v1';

interface CategoriesContextType {
  categories: CategoryData[];
  addPhrase: (categoryId: string, newPhrase: Omit<Phrase, 'id'>) => Promise<void>;
  deletePhrase: (categoryId: string, phraseId: string) => Promise<void>;
  editPhrase: (categoryId: string, phraseId: string, updatedPhrase: Partial<Phrase>) => Promise<void>;
}

const CategoriesContext = createContext<CategoriesContextType | undefined>(undefined);

export const CategoriesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [categories, setCategories] = useState<CategoryData[]>(INITIAL_CATEGORIES);
  const [deletedPhraseIds, setDeletedPhraseIds] = useState<string[]>([]);
  const { firebaseUser } = useUser();

  useEffect(() => {
    const loadCategories = async () => {
      try {
        let stored = null;
        if (firebaseUser) {
          const cloudCat = await StorageService.getCategoriesFromCloud(firebaseUser.uid);
          if (cloudCat) stored = JSON.stringify(cloudCat);
        }
        
        if (!stored) {
          stored = await AsyncStorage.getItem(CATEGORIES_STORAGE_KEY);
        } else {
          // Sync cloud to local
          await AsyncStorage.setItem(CATEGORIES_STORAGE_KEY, stored);
        }
        
        const storedDeleted = await AsyncStorage.getItem(DELETED_PHRASES_KEY);
        
        let deletedIds: string[] = [];
        if (storedDeleted) {
          deletedIds = JSON.parse(storedDeleted);
          setDeletedPhraseIds(deletedIds);
        }

        if (stored) {
          const parsedStored: CategoryData[] = JSON.parse(stored);
          const merged = INITIAL_CATEGORIES.map(initCat => {
            const storedCat = parsedStored.find(c => c.id === initCat.id);
            if (storedCat) {
              // Extract phrases that are not in the predefined INITIAL_CATEGORIES
              const customPhrases = storedCat.phrases.filter(
                sp => !initCat.phrases.some(ip => ip.id === sp.id)
              );
              
              // Re-apply any edits to predefined phrases
              const editedPredefinedPhrases = initCat.phrases.map(ip => {
                const storedIp = storedCat.phrases.find(sp => sp.id === ip.id);
                return storedIp ? storedIp : ip;
              });
              
              // Filter out deleted phrases
              const activePhrases = [...editedPredefinedPhrases, ...customPhrases].filter(
                p => !deletedIds.includes(String(p.id))
              );
              
              return {
                ...initCat,
                phrases: activePhrases
              };
            }
            return {
              ...initCat,
              phrases: initCat.phrases.filter(p => !deletedIds.includes(String(p.id)))
            };
          });
          setCategories(merged);

          // Retry missing or fallback translations in the background
          const retryMissingTranslations = async (currentCategories: CategoryData[]) => {
            let needsSave = false;
            const targetLangs: SupportedLanguage[] = ['en', 'fr', 'tw'];
            const updatedMerged = JSON.parse(JSON.stringify(currentCategories)) as CategoryData[];

            await Promise.all(updatedMerged.map(async (cat) => {
              const initialCat = INITIAL_CATEGORIES.find(ic => ic.id === cat.id);
              if (!initialCat) return;

              const customPhrases = cat.phrases.filter(sp => !initialCat.phrases.some(ip => ip.id === sp.id));
              
              for (const cp of customPhrases) {
                if (!cp.translations) cp.translations = {};
                for (const lang of targetLangs) {
                  if (lang !== 'en' && (!cp.translations[lang] || cp.translations[lang] === cp.phrase)) {
                    try {
                      const res = await TranslationService.provider.translate(cp.phrase, 'en', lang);
                      if (res && res !== cp.translations[lang]) {
                        cp.translations[lang] = res;
                        needsSave = true;
                      }
                    } catch (e) {
                      // silently fail, will retry next load
                    }
                  }
                }
              }
            }));
            
            if (needsSave) {
              setCategories(updatedMerged);
              AsyncStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(updatedMerged)).catch(() => {});
            }
          };

          retryMissingTranslations(merged);
        } else {
          setCategories(INITIAL_CATEGORIES);
        }
      } catch (e) {
        console.error('Failed to load categories', e);
      }
    };
    loadCategories();
  }, [firebaseUser]);

  const addPhrase = async (categoryId: string, newPhrase: Omit<Phrase, 'id'>) => {
    // Generate translations for the custom phrase (assuming user creates it in English for now, or we can use auto detect)
    // We'll translate it to the supported languages 'en', 'fr', 'tw'
    const translations: Record<string, string> = {};
    const targetLangs: SupportedLanguage[] = ['en', 'fr', 'tw'];
    
    // We'll treat the source as 'en' by default since we don't have language detection yet
    await Promise.all(
      targetLangs.map(async (lang) => {
        if (lang === 'en') {
          translations[lang] = newPhrase.phrase;
          return;
        }
        try {
          const result = await TranslationService.provider.translate(newPhrase.phrase, 'en', lang);
          translations[lang] = result;
        } catch (e) {
          translations[lang] = newPhrase.phrase; // fallback temporarily
        }
      })
    );

    const newPhraseObj: Phrase = {
      ...newPhrase,
      id: Date.now().toString(),
      translations
    };

    const updatedCategories = categories.map(cat => {
      if (cat.id === categoryId) {
        return {
          ...cat,
          phrases: [...cat.phrases, newPhraseObj]
        };
      }
      return cat;
    });

    setCategories(updatedCategories);
    try {
      await AsyncStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(updatedCategories));
      if (firebaseUser) {
        await StorageService.syncCategoriesToCloud(firebaseUser.uid, updatedCategories);
      }
    } catch (e) {
      console.error('Failed to save categories', e);
    }
  };

  const deletePhrase = async (categoryId: string, phraseId: string) => {
    const updatedCategories = categories.map(cat => {
      if (cat.id === categoryId) {
        return {
          ...cat,
          phrases: cat.phrases.filter(p => p.id !== phraseId)
        };
      }
      return cat;
    });

    const newDeletedIds = [...deletedPhraseIds, phraseId];
    setDeletedPhraseIds(newDeletedIds);
    setCategories(updatedCategories);

    try {
      await AsyncStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(updatedCategories));
      await AsyncStorage.setItem(DELETED_PHRASES_KEY, JSON.stringify(newDeletedIds));
      if (firebaseUser) {
        await StorageService.syncCategoriesToCloud(firebaseUser.uid, updatedCategories);
      }
    } catch (e) {
      console.error('Failed to save deleted phrases', e);
    }
  };

  const editPhrase = async (categoryId: string, phraseId: string, updatedPhrase: Partial<Phrase>) => {
    // If phrase label/phrase text is updated, we might want to re-translate
    // But for simplicity, if they edit a phrase, we'll clear the auto-translations so it re-translates, 
    // or just let them edit it in their current language and update the specific language.
    // Let's just update the label/phrase and emoji.
    
    let updatedTranslations = undefined;
    
    // If the text actually changed, we fetch new translations
    if (updatedPhrase.phrase) {
      updatedTranslations = {} as Record<string, string>;
      const targetLangs: SupportedLanguage[] = ['en', 'fr', 'tw'];
      await Promise.all(
        targetLangs.map(async (lang) => {
          if (lang === 'en') {
            updatedTranslations![lang] = updatedPhrase.phrase as string;
            return;
          }
          try {
            const result = await TranslationService.provider.translate(updatedPhrase.phrase as string, 'en', lang);
            updatedTranslations![lang] = result;
          } catch (e) {
            updatedTranslations![lang] = updatedPhrase.phrase as string; // fallback
          }
        })
      );
    }

    const updatedCategories = categories.map(cat => {
      if (cat.id === categoryId) {
        return {
          ...cat,
          phrases: cat.phrases.map(p => {
            if (p.id === phraseId) {
              return { 
                ...p, 
                ...updatedPhrase, 
                ...(updatedTranslations ? { translations: updatedTranslations } : {}) 
              };
            }
            return p;
          })
        };
      }
      return cat;
    });

    setCategories(updatedCategories);
    try {
      await AsyncStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(updatedCategories));
      if (firebaseUser) {
        await StorageService.syncCategoriesToCloud(firebaseUser.uid, updatedCategories);
      }
    } catch (e) {
      console.error('Failed to save categories', e);
    }
  };

  return (
    <CategoriesContext.Provider value={{ categories, addPhrase, deletePhrase, editPhrase }}>
      {children}
    </CategoriesContext.Provider>
  );
};

export const useCategories = () => {
  const context = useContext(CategoriesContext);
  if (context === undefined) {
    throw new Error('useCategories must be used within a CategoriesProvider');
  }
  return context;
};
