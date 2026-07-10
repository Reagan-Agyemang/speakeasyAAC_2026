import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile } from '../types/user';
import { StorageService } from '../services/storage.service';
import { auth } from '../services/firebase';
import { onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';

interface UserContextType {
  firebaseUser: FirebaseUser | null;
  user: UserProfile | null;
  isLoading: boolean;
  saveUser: (profile: UserProfile) => Promise<void>;
  logout: () => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fUser) => {
      try {
        setFirebaseUser(fUser);
        if (fUser) {
          const storedUser = await StorageService.getUserProfile(fUser.uid);
          setUser(storedUser);
        } else {
          setUser(null);
        }
      } catch (e) {
        console.error('Failed to load user profile during auth state change', e);
      } finally {
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const saveUser = async (profile: UserProfile) => {
    const uid = auth.currentUser?.uid;
    await StorageService.saveUserProfile(profile, uid);
    setUser(profile);
  };

  const logout = async () => {
    const uid = auth.currentUser?.uid;
    await signOut(auth);
    if (uid) {
      await StorageService.clearUserProfile(uid);
    }
    await StorageService.clearAppLocalData();
    setUser(null);
  };

  return (
    <UserContext.Provider value={{ firebaseUser, user, isLoading, saveUser, logout }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};
