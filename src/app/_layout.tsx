import '../i18n';
import { Stack } from 'expo-router';
import { MD3LightTheme as DefaultTheme, PaperProvider } from 'react-native-paper';
import { Colors } from '../constants/colors';
import { UserProvider } from '../context/UserContext';
import { CategoriesProvider } from '../context/CategoriesContext';
import { SettingsProvider } from '../context/SettingsContext';
import { RecentPhrasesProvider } from '../context/RecentPhrasesContext';
import { ChatHistoryProvider } from '../context/ChatHistoryContext';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: Colors.primary,
    background: Colors.background,
    surface: Colors.surface,
    error: Colors.error,
  },
};

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <PaperProvider theme={theme}>
          <UserProvider>
          <SettingsProvider>
            <CategoriesProvider>
              <RecentPhrasesProvider>
                <ChatHistoryProvider>
                  <Stack screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="index" />
                    <Stack.Screen name="register" />
                    <Stack.Screen name="(tabs)" />
                    <Stack.Screen name="category/[id]" />
                  </Stack>
                </ChatHistoryProvider>
              </RecentPhrasesProvider>
            </CategoriesProvider>
          </SettingsProvider>
        </UserProvider>
      </PaperProvider>
    </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
