import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList } from 'react-native';
import { useUser } from '../../context/UserContext';
import { useCategories } from '../../context/CategoriesContext';
import { useSettings } from '../../context/SettingsContext';
import { useRecentPhrases } from '../../context/RecentPhrasesContext';
import { useChatHistory } from '../../context/ChatHistoryContext';
import { lightTheme, darkTheme } from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StorageService } from '../../services/storage.service';
import { SpeechService } from '../../services/speech.service';
import { Phrase } from '../../types/category';
import { useTranslation } from 'react-i18next';

export default function HomeScreen() {
  const { user } = useUser();
  const { categories } = useCategories();
  const { settings } = useSettings();
  const { recentPhrases, clearPhrases } = useRecentPhrases();
  const { addMessage } = useChatHistory();
  const router = useRouter();
  const { t, i18n } = useTranslation();

  const handleClearRecent = () => {
    clearPhrases();
  };

  const handleSpeak = (text: string) => {
    const phraseObj = recentPhrases.find(p => p.phrase === text);
    const spokenText = phraseObj?.translations?.[settings.speechLanguage] || t(text, { lng: settings.speechLanguage });
    SpeechService.speak(spokenText);
    // Find the phrase to get the emoji if available
    addMessage(spokenText, 'user', phraseObj?.emoji);
  };

  const getAvatarColor = () => {
    if (user?.gender === 'female') return '#E53935'; // Red
    if (user?.gender === 'male') return '#1E88E5'; // Blue
    return '#E53935'; // Default red
  };

  const theme = settings.highContrast ? darkTheme : lightTheme;
  const styles = getStyles(theme);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      
      {/* Header Profile Section */}
      <View style={styles.header}>
        <View style={[styles.avatar, { backgroundColor: getAvatarColor() }]}>
          <Text style={styles.avatarEmoji}>✨</Text>
        </View>
        <View style={styles.headerTextContainer}>
          <Text style={styles.welcomeText}>{t('home.welcome_back', { defaultValue: 'WELCOME BACK' })}</Text>
          <Text style={styles.nameText}>{t('home.greeting', { name: user?.username || 'User' })}</Text>
        </View>
      </View>

      {/* Recently Said Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>{t('home.recent_phrases')}</Text>
          </View>
          {recentPhrases.length > 0 && (
            <TouchableOpacity onPress={handleClearRecent} style={styles.clearButton}>
              <Text style={styles.clearButtonText}>{t('history.clear')}</Text>
            </TouchableOpacity>
          )}
        </View>
        
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.recentScroll}>
          {recentPhrases.map((item, index) => (
            <TouchableOpacity 
              key={index} 
              style={styles.recentPill}
              onPress={() => handleSpeak(item.phrase)}
            >
              <Ionicons name="volume-high-outline" size={16} color={theme.primary} style={styles.recentIcon} />
              <Text style={styles.recentText}>{item.translations?.[i18n.language] || t(item.phrase)}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Categories Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitleLarge}>{t('categories.title')}</Text>
          </View>
        </View>

        <View style={styles.grid}>
          {categories.map((category) => (
            <TouchableOpacity 
              key={category.id} 
              style={[styles.categoryCard, { backgroundColor: category.color }]}
              onPress={() => router.push(`/category/${category.id}`)}
              activeOpacity={0.8}
            >
              <Text style={styles.cardEmoji}>{category.icon}</Text>
              <View style={styles.cardTextContainer}>
                <Text style={styles.cardSubtitle}>{t(category.title).toUpperCase()}</Text>
                <Text style={styles.cardTitle}>{t(category.title)}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>

    </ScrollView>
  );
}

const getStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  content: {
    padding: 20,
    paddingTop: 60, // Adjust for mobile safe area
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 40,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  avatarEmoji: {
    fontSize: 28,
  },
  headerTextContainer: {
    flex: 1,
  },
  welcomeText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.textSecondary,
    letterSpacing: 1,
  },
  nameText: {
    fontSize: 28,
    fontWeight: '900',
    color: theme.text,
  },
  listenerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1C29',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  listenerBtnText: {
    color: '#FFF',
    fontWeight: '600',
    marginLeft: 6,
    fontSize: 14,
  },
  section: {
    marginBottom: 40,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.text,
  },
  sectionAction: {
    fontSize: 12,
    color: theme.textSecondary,
  },
  clearButton: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  clearButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#E53935',
  },
  recentScroll: {
    flexDirection: 'row',
  },
  recentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 12,
  },
  recentIcon: {
    marginRight: 8,
  },
  recentText: {
    fontSize: 14,
    color: theme.text,
    fontWeight: '500',
  },
  sectionTitleLarge: {
    fontSize: 28,
    fontWeight: 'bold',
    color: theme.text,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: theme.textSecondary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  categoryCard: {
    width: '48%',
    aspectRatio: 0.85,
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    justifyContent: 'space-between',
  },
  cardEmoji: {
    fontSize: 48,
  },
  cardTextContainer: {
    marginTop: 'auto',
  },
  cardSubtitle: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(0,0,0,0.5)',
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1A1A1A', // Category cards typically keep dark text on bright colors even in dark mode
  },
});
