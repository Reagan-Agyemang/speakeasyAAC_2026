import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, Platform, Alert, Modal, TextInput, KeyboardAvoidingView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCategories } from '../../context/CategoriesContext';
import { useSettings } from '../../context/SettingsContext';
import { useRecentPhrases } from '../../context/RecentPhrasesContext';
import { useChatHistory } from '../../context/ChatHistoryContext';
import { lightTheme, darkTheme } from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import { SpeechService } from '../../services/speech.service';
import { Phrase, CategoryData } from '../../types/category';
import { useTranslation } from 'react-i18next';

export default function CategoryScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { categories } = useCategories();
  const { settings } = useSettings();
  const { addPhrase } = useRecentPhrases();
  const { addMessage } = useChatHistory();
  const [category, setCategory] = useState<CategoryData | null>(null);
  const [selectedPhrase, setSelectedPhrase] = useState<Phrase | null>(null);
  const { t, i18n } = useTranslation();
  
  // Edit State
  const { deletePhrase, editPhrase } = useCategories();
  const [editingPhrase, setEditingPhrase] = useState<Phrase | null>(null);
  const [editEmoji, setEditEmoji] = useState('');
  const [editPhraseText, setEditPhraseText] = useState('');

  const theme = settings.highContrast ? darkTheme : lightTheme;
  const styles = getStyles(theme);

  useEffect(() => {
    const foundCategory = categories.find(c => c.id === id);
    if (foundCategory) {
      setCategory(foundCategory);
    }
  }, [id, categories]);

  const handlePhrasePress = (phraseObj: Phrase) => {
    setSelectedPhrase(phraseObj);
    const spokenText = phraseObj.translations?.[settings.speechLanguage] || t(phraseObj.phrase, { lng: settings.speechLanguage });
    SpeechService.speak(spokenText);
    // For custom phrases, phrase may not be a translation key, but t() handles fallbacks to the exact string.
    addPhrase(phraseObj);
    addMessage(spokenText, 'user', phraseObj.emoji);
  };

  const handleReplay = () => {
    if (selectedPhrase) {
      const spokenText = selectedPhrase.translations?.[settings.speechLanguage] || t(selectedPhrase.phrase, { lng: settings.speechLanguage });
      SpeechService.speak(spokenText);
      addPhrase(selectedPhrase);
      addMessage(spokenText, 'user', selectedPhrase.emoji);
    }
  };

  const handleClear = () => {
    setSelectedPhrase(null);
  };

  const handleLongPress = (phraseObj: Phrase) => {
    Alert.alert(
      '',
      '',
      [
        { text: t('category.cancel', { defaultValue: 'Cancel' }), style: 'cancel' },
        { 
          text: t('category.edit', { defaultValue: 'Edit' }), 
          onPress: () => {
            setEditingPhrase(phraseObj);
            setEditEmoji(phraseObj.emoji);
            // Use the translated text if available so they edit what they see
            setEditPhraseText(phraseObj.translations?.[i18n.language] || t(phraseObj.phrase));
          } 
        },
        { 
          text: t('category.delete', { defaultValue: 'Delete' }), 
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              t('category.confirm_delete', { defaultValue: 'Delete Phrase' }),
              t('category.confirm_delete_desc', { defaultValue: 'Are you sure you want to delete this phrase?' }),
              [
                { text: t('category.cancel', { defaultValue: 'Cancel' }), style: 'cancel' },
                { 
                  text: t('category.delete', { defaultValue: 'Delete' }), 
                  style: 'destructive', 
                  onPress: () => deletePhrase(category!.id, String(phraseObj.id)) 
                }
              ]
            );
          }
        },
      ]
    );
  };

  const handleSaveEdit = async () => {
    if (editingPhrase && category) {
      await editPhrase(category.id, String(editingPhrase.id), {
        emoji: editEmoji,
        label: editPhraseText,
        phrase: editPhraseText
      });
      setEditingPhrase(null);
    }
  };

  if (!category) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: theme.text }}>{t('category.not_found', { defaultValue: 'Category not found' })}</Text>
        <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 20 }}>
          <Text style={{ color: theme.primary }}>{t('category.go_back', { defaultValue: 'Go Back' })}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        
        {/* Top Navigation */}
        <View style={styles.topNav}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={28} color={theme.text} />
          </TouchableOpacity>
          <Text style={styles.navTitle}>{t(category.title)}</Text>
          <View style={{ width: 28 }} />
        </View>

        {/* Selected Phrase Display Area */}
        <View style={styles.displayArea}>
          <View style={styles.phraseDisplay}>
            {selectedPhrase ? (
              <View style={styles.selectedPhraseContent}>
                <Text style={styles.selectedEmoji}>{selectedPhrase.emoji}</Text>
                <Text style={styles.selectedText}>{selectedPhrase.translations?.[i18n.language] || t(selectedPhrase.phrase)}</Text>
              </View>
            ) : (
              <Text style={styles.placeholderText}>{t('category.tap_card', { defaultValue: 'Tap a card to speak' })}</Text>
            )}
          </View>
          
          <View style={styles.displayActions}>
            <TouchableOpacity 
              style={[styles.actionBtn, !selectedPhrase && styles.actionBtnDisabled]}
              onPress={handleClear}
              disabled={!selectedPhrase}
            >
              <Ionicons name="close" size={24} color={selectedPhrase ? theme.text : theme.textSecondary} />
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.replayBtn, !selectedPhrase && styles.replayBtnDisabled]}
              onPress={handleReplay}
              disabled={!selectedPhrase}
            >
              <Ionicons name="volume-high" size={28} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Grid of Phrases */}
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.grid}>
            {category.phrases.map((phraseObj) => (
              <TouchableOpacity
                key={phraseObj.id}
                style={[
                  styles.phraseCard, 
                  { backgroundColor: category.color },
                  selectedPhrase?.id === phraseObj.id && styles.phraseCardSelected
                ]}
                onPress={() => handlePhrasePress(phraseObj)}
                onLongPress={() => handleLongPress(phraseObj)}
                activeOpacity={0.7}
              >
                <Text style={styles.cardEmoji}>{phraseObj.emoji}</Text>
                <View style={styles.cardLabelContainer}>
                  <Text style={styles.cardLabel} numberOfLines={2}>{phraseObj.translations?.[i18n.language] || t(phraseObj.label)}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        {/* Edit Modal */}
        <Modal visible={!!editingPhrase} animationType="slide" transparent={true}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>{t('category.edit', { defaultValue: 'Edit Phrase' })}</Text>
              
              <Text style={styles.label}>{t('category.emoji', { defaultValue: 'Emoji' })}</Text>
              <TextInput style={styles.input} value={editEmoji} onChangeText={setEditEmoji} maxLength={2} />
              
              <Text style={styles.label}>{t('category.phrase_label', { defaultValue: 'Phrase' })}</Text>
              <TextInput style={styles.input} value={editPhraseText} onChangeText={setEditPhraseText} multiline />

              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.modalBtnCancel} onPress={() => setEditingPhrase(null)}>
                  <Text style={styles.modalBtnCancelText}>{t('category.cancel', { defaultValue: 'Cancel' })}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.modalBtnSave} onPress={handleSaveEdit}>
                  <Text style={styles.modalBtnSaveText}>{t('category.save', { defaultValue: 'Save' })}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

      </View>
    </SafeAreaView>
  );
}

const getStyles = (theme: any) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.background,
  },
  container: {
    flex: 1,
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 40 : 16,
    paddingBottom: 16,
  },
  backBtn: {
    padding: 8,
    marginLeft: -8,
  },
  navTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.text,
  },
  displayArea: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    flexDirection: 'row',
    gap: 12,
  },
  phraseDisplay: {
    flex: 1,
    backgroundColor: theme.surface,
    borderRadius: 24,
    padding: 20,
    justifyContent: 'center',
    minHeight: 100,
    borderWidth: 1,
    borderColor: theme.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  placeholderText: {
    fontSize: 18,
    color: theme.textSecondary,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  selectedPhraseContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectedEmoji: {
    fontSize: 40,
    marginRight: 16,
  },
  selectedText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.text,
    flex: 1,
  },
  displayActions: {
    justifyContent: 'space-between',
  },
  actionBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.border,
  },
  actionBtnDisabled: {
    backgroundColor: theme.surface === '#FFFFFF' ? '#F5F2EB' : '#2A2A2A',
  },
  replayBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  replayBtnDisabled: {
    backgroundColor: theme.textSecondary,
    opacity: 0.5,
  },
  scrollContent: {
    padding: 20,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 16,
  },
  phraseCard: {
    width: '47%',
    aspectRatio: 1,
    borderRadius: 24,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  phraseCardSelected: {
    borderColor: theme.text, // Matches text color for contrast
  },
  cardEmoji: {
    fontSize: 56,
    marginBottom: 12,
  },
  cardLabelContainer: {
    backgroundColor: 'rgba(255,255,255,0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    width: '100%',
    alignItems: 'center',
  },
  cardLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1A1A1A', // Keep dark for contrast on bright background cards
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: theme.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    color: theme.text,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.textSecondary,
    marginTop: 12,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: theme.background,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: theme.text,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 24,
    gap: 12,
  },
  modalBtnCancel: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  modalBtnCancelText: {
    color: theme.textSecondary,
    fontSize: 16,
    fontWeight: '600',
  },
  modalBtnSave: {
    backgroundColor: theme.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
  },
  modalBtnSaveText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
