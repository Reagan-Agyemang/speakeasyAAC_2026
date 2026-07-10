import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useUser } from '../context/UserContext';
import { View, ActivityIndicator } from 'react-native';
import { Colors } from '../constants/colors';

export default function Index() {
  const { firebaseUser, user, isLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    if (!firebaseUser) {
      router.replace('/register');
    } else if (!user) {
      router.replace('/register');
    } else {
      router.replace('/(tabs)/home');
    }
  }, [firebaseUser, user, isLoading]);

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background }}>
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  );
}
