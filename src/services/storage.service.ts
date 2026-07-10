import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserProfile } from '../types/user';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';

const USER_PROFILE_KEY = '@speakeasy_user_profile';
const RECENT_PHRASES_KEY = '@speakeasy_recent_phrases';
const CHAT_HISTORY_KEY = '@speakeasy_chat_history';

export const StorageService = {
  async saveUserProfile(profile: UserProfile, uid?: string): Promise<void> {
    try {
      const jsonValue = JSON.stringify(profile);
      const key = uid ? `${USER_PROFILE_KEY}_${uid}` : USER_PROFILE_KEY;
      await AsyncStorage.setItem(key, jsonValue);
    } catch (e) {
      console.error('Failed to save user profile', e);
      throw e;
    }
  },

  async getUserProfile(uid?: string): Promise<UserProfile | null> {
    try {
      const key = uid ? `${USER_PROFILE_KEY}_${uid}` : USER_PROFILE_KEY;
      const jsonValue = await AsyncStorage.getItem(key);
      return jsonValue != null ? JSON.parse(jsonValue) : null;
    } catch (e) {
      console.error('Failed to fetch user profile', e);
      return null;
    }
  },

  async clearUserProfile(uid?: string): Promise<void> {
    try {
      const key = uid ? `${USER_PROFILE_KEY}_${uid}` : USER_PROFILE_KEY;
      await AsyncStorage.removeItem(key);
    } catch (e) {
      console.error('Failed to clear user profile', e);
      throw e;
    }
  },
  
  async getRecentPhrases(uid?: string): Promise<any[]> {
    try {
      const key = uid ? `${RECENT_PHRASES_KEY}_${uid}` : RECENT_PHRASES_KEY;
      const jsonValue = await AsyncStorage.getItem(key);
      return jsonValue != null ? JSON.parse(jsonValue) : [];
    } catch (e) {
      console.error('Failed to fetch recent phrases', e);
      return [];
    }
  },
  
  async saveRecentPhrases(phrases: any[], uid?: string): Promise<void> {
    try {
      const key = uid ? `${RECENT_PHRASES_KEY}_${uid}` : RECENT_PHRASES_KEY;
      const jsonValue = JSON.stringify(phrases);
      await AsyncStorage.setItem(key, jsonValue);
    } catch (e) {
      console.error('Failed to save recent phrases', e);
      throw e;
    }
  },

  async clearRecentPhrases(uid?: string): Promise<void> {
    try {
      const key = uid ? `${RECENT_PHRASES_KEY}_${uid}` : RECENT_PHRASES_KEY;
      await AsyncStorage.removeItem(key);
    } catch (e) {
      console.error('Failed to clear recent phrases', e);
      throw e;
    }
  },

  async getChatHistory(uid?: string): Promise<any[]> {
    try {
      const key = uid ? `${CHAT_HISTORY_KEY}_${uid}` : CHAT_HISTORY_KEY;
      const jsonValue = await AsyncStorage.getItem(key);
      return jsonValue != null ? JSON.parse(jsonValue) : [];
    } catch (e) {
      console.error('Failed to fetch chat history', e);
      return [];
    }
  },

  async saveChatHistory(messages: any[], uid?: string): Promise<void> {
    try {
      const key = uid ? `${CHAT_HISTORY_KEY}_${uid}` : CHAT_HISTORY_KEY;
      const jsonValue = JSON.stringify(messages);
      await AsyncStorage.setItem(key, jsonValue);
    } catch (e) {
      console.error('Failed to save chat history', e);
      throw e;
    }
  },

  async clearChatHistory(uid?: string): Promise<void> {
    try {
      const key = uid ? `${CHAT_HISTORY_KEY}_${uid}` : CHAT_HISTORY_KEY;
      await AsyncStorage.removeItem(key);
    } catch (e) {
      console.error('Failed to clear chat history', e);
      throw e;
    }
  },

  async clearAppLocalData(): Promise<void> {
    try {
      await AsyncStorage.removeItem('@speakeasy_settings_v1');
      await AsyncStorage.removeItem('@speakeasy_categories_v1');
      await AsyncStorage.removeItem('@speakeasy_deleted_phrases_v1');
    } catch (e) {
      console.error('Failed to clear local app data', e);
    }
  },

  async syncSettingsToCloud(uid: string, settings: any): Promise<void> {
    try {
      await setDoc(doc(db, 'users', uid, 'data', 'settings'), settings);
    } catch (e) {
      console.error('Failed to sync settings to cloud', e);
    }
  },

  async getSettingsFromCloud(uid: string): Promise<any | null> {
    try {
      const docSnap = await getDoc(doc(db, 'users', uid, 'data', 'settings'));
      if (docSnap.exists()) {
        return docSnap.data();
      }
      return null;
    } catch (e) {
      console.error('Failed to get settings from cloud', e);
      return null;
    }
  },

  async syncCategoriesToCloud(uid: string, categories: any): Promise<void> {
    try {
      await setDoc(doc(db, 'users', uid, 'data', 'categories'), { categories });
    } catch (e) {
      console.error('Failed to sync categories to cloud', e);
    }
  },

  async getCategoriesFromCloud(uid: string): Promise<any | null> {
    try {
      const docSnap = await getDoc(doc(db, 'users', uid, 'data', 'categories'));
      if (docSnap.exists()) {
        return docSnap.data().categories;
      }
      return null;
    } catch (e) {
      console.error('Failed to get categories from cloud', e);
      return null;
    }
  }
};
