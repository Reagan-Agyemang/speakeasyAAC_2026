import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useUser } from './UserContext';
import { SpeechService } from '../services/speech.service';
import { KokoroTTSProvider } from '../services/speech/KokoroTTSProvider';
import * as Device from 'expo-device';
import { SupportedLanguage } from '../services/translation/types';
import i18n from '../i18n';
import { StorageService } from '../services/storage.service';

const SETTINGS_STORAGE_KEY = '@speakeasy_settings_v1';

export interface SettingsData {
  speed: number;
  pitch: number;
  highContrast: boolean;
  vibration: boolean;
  voiceGender: 'male' | 'female';
  activeEngine: 'system' | 'kokoro' | 'cloud';
  displayLanguage: SupportedLanguage;
  speechLanguage: SupportedLanguage;
}

const DEFAULT_SETTINGS: SettingsData = {
  speed: 1.0,
  pitch: 1.0,
  highContrast: false,
  vibration: true,
  voiceGender: 'female',
  activeEngine: 'system',
  displayLanguage: 'en',
  speechLanguage: 'en',
};

interface SettingsContextType {
  settings: SettingsData;
  updateSetting: <K extends keyof SettingsData>(key: K, value: SettingsData[K]) => Promise<void>;
  resetSettings: () => Promise<void>;
  kokoroState: 'none' | 'downloading' | 'installed';
  kokoroProgress: number;
  downloadKokoro: () => Promise<void>;
  deleteKokoro: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<SettingsData>(DEFAULT_SETTINGS);
  const [kokoroState, setKokoroState] = useState<'none' | 'downloading' | 'installed'>('none');
  const [kokoroProgress, setKokoroProgress] = useState(0);
  const { user, firebaseUser } = useUser();

  useEffect(() => {
    const loadSettings = async () => {
      try {
        let parsed = DEFAULT_SETTINGS;
        let cloudSettings = null;

        if (firebaseUser) {
          cloudSettings = await StorageService.getSettingsFromCloud(firebaseUser.uid);
        }

        if (cloudSettings) {
          parsed = { ...DEFAULT_SETTINGS, ...cloudSettings };
          // Save to local async storage
          await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(parsed));
        } else {
          const stored = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
          parsed = stored ? JSON.parse(stored) : {};
          if (parsed.voiceGender === undefined) {
            const defaultGender = (user?.gender === 'male' || user?.gender === 'female')
              ? user.gender
              : 'female';
            parsed = { ...DEFAULT_SETTINGS, ...parsed, voiceGender: defaultGender };
          } else {
            parsed = { ...DEFAULT_SETTINGS, ...parsed };
          }
          if (firebaseUser) {
            // New user, push defaults to cloud
            await StorageService.syncSettingsToCloud(firebaseUser.uid, parsed);
          }
        }
        
        // If guest/logged out, we just use local async storage (which we will clear on logout)
        setSettings(parsed);
        // Sync active engine and language
        SpeechService.setActiveEngine(parsed.activeEngine || 'system');
        if (parsed.displayLanguage) {
          i18n.changeLanguage(parsed.displayLanguage);
        }
      } catch (e) {
        console.error('Failed to load settings', e);
      }
    };
    loadSettings();
    
    // Define downloadKokoro inside or use it from outside?
    // Let's just define a local autoDownload function
    const checkKokoro = async () => {
      const kokoro = SpeechService.getEngine('kokoro') as KokoroTTSProvider;
      const isInstalled = await kokoro.isInstalled();
      if (isInstalled) {
        setKokoroState('installed');
      } else {
        setKokoroState('downloading');
        setKokoroProgress(0);
        try {
          await kokoro.downloadModels((progress) => {
            setKokoroProgress(progress.percentage);
          });
          setKokoroState('installed');
          setKokoroProgress(1);
          // Auto switch to Kokoro engine upon successful auto-download
          SpeechService.setActiveEngine('kokoro');
          setSettings(s => {
            const newS = { ...s, activeEngine: 'kokoro' as const };
            AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(newS));
            return newS;
          });
        } catch (e) {
          console.error('Failed auto-download Kokoro models', e);
          setKokoroState('none');
          setKokoroProgress(0);
        }
      }
    };
    checkKokoro();
  }, [user]);

  const updateSetting = async <K extends keyof SettingsData>(key: K, value: SettingsData[K]) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    if (key === 'activeEngine') {
      SpeechService.setActiveEngine(value as 'system' | 'kokoro' | 'cloud');
    }
    if (key === 'displayLanguage') {
      i18n.changeLanguage(value as string);
    }
    try {
      await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(newSettings));
      if (firebaseUser) {
        await StorageService.syncSettingsToCloud(firebaseUser.uid, newSettings);
      }
    } catch (e) {
      console.error('Failed to save setting', e);
    }
  };

  const resetSettings = async () => {
    setSettings(DEFAULT_SETTINGS);
    try {
      await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(DEFAULT_SETTINGS));
      SpeechService.setActiveEngine(DEFAULT_SETTINGS.activeEngine);
      i18n.changeLanguage(DEFAULT_SETTINGS.displayLanguage);
    } catch (e) {
      console.error('Failed to reset settings', e);
    }
  };

  const downloadKokoro = async () => {
    const kokoro = SpeechService.getEngine('kokoro') as KokoroTTSProvider;
    setKokoroState('downloading');
    setKokoroProgress(0);
    try {
      await kokoro.downloadModels((progress) => {
        setKokoroProgress(progress.percentage);
      });
      setKokoroState('installed');
      setKokoroProgress(1);
    } catch (e) {
      console.error('Failed to download Kokoro models', e);
      setKokoroState('none');
      setKokoroProgress(0);
    }
  };

  const deleteKokoro = async () => {
    const kokoro = SpeechService.getEngine('kokoro') as KokoroTTSProvider;
    await kokoro.deleteModels();
    setKokoroState('none');
    setKokoroProgress(0);
    if (settings.activeEngine === 'kokoro') {
      await updateSetting('activeEngine', 'system');
    }
  };

  return (
    <SettingsContext.Provider value={{ settings, updateSetting, resetSettings, kokoroState, kokoroProgress, downloadKokoro, deleteKokoro }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};
