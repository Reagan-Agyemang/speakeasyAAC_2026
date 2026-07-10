import React, { createContext, useState, useContext, useEffect, ReactNode } from 'react';
import { StorageService } from '../services/storage.service';
import { Phrase } from '../types/category';
import { useUser } from './UserContext';

interface RecentPhrasesContextType {
  recentPhrases: Phrase[];
  addPhrase: (phrase: Phrase) => void;
  clearPhrases: () => void;
}

const RecentPhrasesContext = createContext<RecentPhrasesContextType>({
  recentPhrases: [],
  addPhrase: () => {},
  clearPhrases: () => {},
});

export const useRecentPhrases = () => useContext(RecentPhrasesContext);

export const RecentPhrasesProvider = ({ children }: { children: ReactNode }) => {
  const [recentPhrases, setRecentPhrases] = useState<Phrase[]>([]);
  const { user } = useUser();

  useEffect(() => {
    const loadPhrases = async () => {
      const phrases = await StorageService.getRecentPhrases(user?.uid);
      if (phrases && phrases.length > 0) {
        setRecentPhrases(phrases);
      }
    };
    loadPhrases();
  }, [user?.uid]);

  const addPhrase = async (phrase: Phrase) => {
    // Check if it already exists, remove it so we can push it to the front
    const filteredPhrases = recentPhrases.filter(p => p.id !== phrase.id);
    const updatedPhrases = [phrase, ...filteredPhrases].slice(0, 20); // Keep max 20 recent phrases
    
    setRecentPhrases(updatedPhrases);
    await StorageService.saveRecentPhrases(updatedPhrases, user?.uid);
  };

  const clearPhrases = async () => {
    setRecentPhrases([]);
    await StorageService.clearRecentPhrases(user?.uid);
  };

  return (
    <RecentPhrasesContext.Provider value={{ recentPhrases, addPhrase, clearPhrases }}>
      {children}
    </RecentPhrasesContext.Provider>
  );
};
