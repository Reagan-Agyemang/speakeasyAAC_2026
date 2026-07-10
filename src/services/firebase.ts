import { initializeApp } from 'firebase/app';
// @ts-expect-error - getReactNativePersistence is not exposed in the Firebase TS types but exists at runtime
import { initializeAuth, getReactNativePersistence, GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Firebase configuration using Expo env variables (with real fallback values)
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "AIzaSyCqjsHSM66gSONaq_AyUMt3BFTToIop3kA",
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || "speakeasyaac-be27e.firebaseapp.com",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "speakeasyaac-be27e",
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || "speakeasyaac-be27e.firebasestorage.app",
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "157055549346",
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || "1:157055549346:web:a49e2148198f006d9a7cfb"
};

const app = initializeApp(firebaseConfig);

// Configure auth to use AsyncStorage for persistence in React Native / Expo
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

const db = getFirestore(app);

export { app, auth, db, GoogleAuthProvider, signInWithCredential };
