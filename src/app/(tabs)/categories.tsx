import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, Modal, FlatList } from 'react-native';
import { lightTheme, darkTheme } from '../../constants/colors';
import { useCategories } from '../../context/CategoriesContext';
import { useSettings } from '../../context/SettingsContext';
import { Ionicons } from '@expo/vector-icons';
import { SpeechService } from '../../services/speech.service';
import { useTranslation } from 'react-i18next';

const SYMBOL_OPTIONS = [
  '💬', '✨', '💖', '🙏', '😀', '🥺', '🍎', '💧', '🛏️', '🚪', '🏠', '📞',
  '🎵', '📖', '🚿', '👋', '🎒', '🏥', '🆘', '🙋', '🥰', '🌞', '🌙', '🧸'
];

export default function PhrasesScreen() {
  const { categories, addPhrase } = useCategories();
  const { settings } = useSettings();
  const [phrase, setPhrase] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(categories[0]?.id || 'greetings');
  const [selectedSymbol, setSelectedSymbol] = useState(SYMBOL_OPTIONS[0]);
  const [isCategoryModalVisible, setCategoryModalVisible] = useState(false);
  const { t } = useTranslation();

  const theme = settings.highContrast ? darkTheme : lightTheme;
  const styles = getStyles(theme);

  const handlePreview = () => {
    if (phrase.trim()) {
      SpeechService.speak(phrase);
    }
  };

  const handleAddPhrase = async () => {
    if (!phrase.trim()) return;
    
    await addPhrase(selectedCategory, {
      emoji: selectedSymbol,
      label: phrase.trim(),
      phrase: phrase.trim(),
    });
    
    setPhrase('');
    alert(t('category.phrase_added', { defaultValue: 'Phrase added successfully!' }));
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content}>
        
        {/* Header Section */}
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <Ionicons name="sparkles" size={24} color="#FFF" />
          </View>
          <View>
            <Text style={styles.subtitle}>{t('category.custom')}</Text>
            <Text style={styles.title}>{t('category.my_phrases')}</Text>
          </View>
        </View>

        {/* New Phrase Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('category.new_phrase')}</Text>
          
          <View style={styles.inputRow}>
            <View style={styles.symbolPreview}>
              <Text style={styles.previewEmoji}>{selectedSymbol}</Text>
            </View>
            
            <View style={styles.inputContainer}>
              <Text style={styles.label}>{t('category.phrase_label')}</Text>
              <TextInput
                style={styles.input}
                placeholder={t('category.phrase_placeholder', { defaultValue: 'e.g. I want to go to the park' })}
                placeholderTextColor={theme.textSecondary}
                value={phrase}
                onChangeText={setPhrase}
              />
              
              <Text style={[styles.label, { marginTop: 16 }]}>{t('category.category_label')}</Text>
              <TouchableOpacity style={styles.selectInput} onPress={() => setCategoryModalVisible(true)}>
                <Text style={styles.selectText}>
                  {categories.find(c => c.id === selectedCategory)?.icon} {t(categories.find(c => c.id === selectedCategory)?.title || '')}
                </Text>
                <Ionicons name="chevron-down" size={20} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Pick a Symbol */}
          <View style={styles.symbolsSection}>
            <Text style={styles.label}>{t('category.pick_symbol')}</Text>
            <View style={styles.symbolsGrid}>
              {SYMBOL_OPTIONS.map((symbol, index) => (
                <TouchableOpacity
                  key={index}
                  style={[styles.symbolBtn, selectedSymbol === symbol && styles.symbolBtnSelected]}
                  onPress={() => setSelectedSymbol(symbol)}
                >
                  <Text style={styles.symbolText}>{symbol}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actions}>
            <TouchableOpacity 
              style={styles.previewBtn} 
              onPress={handlePreview}
            >
              <Ionicons name="volume-high-outline" size={18} color={theme.textSecondary} style={{marginRight: 6}} />
              <Text style={styles.previewBtnText}>{t('category.preview')}</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.addBtn, !phrase.trim() && styles.addBtnDisabled]} 
              onPress={handleAddPhrase}
              disabled={!phrase.trim()}
            >
              <Ionicons name="add" size={18} color="#FFF" style={{marginRight: 4}} />
              <Text style={styles.addBtnText}>{t('home.add_phrase')}</Text>
            </TouchableOpacity>
          </View>

        </View>

      </ScrollView>

      {/* Category Selection Modal */}
      <Modal visible={isCategoryModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('category.select_category')}</Text>
            <FlatList
              data={categories}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.modalOption}
                  onPress={() => {
                    setSelectedCategory(item.id);
                    setCategoryModalVisible(false);
                  }}
                >
                  <Text style={styles.modalOptionEmoji}>{item.icon}</Text>
                  <Text style={styles.modalOptionText}>{t(item.title)}</Text>
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setCategoryModalVisible(false)}>
              <Text style={styles.modalCloseText}>{t('category.cancel')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </KeyboardAvoidingView>
  );
}

const getStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  content: {
    padding: 20,
    paddingTop: 60,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 32,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#BA68C8', // Purple
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: theme.text,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.textSecondary,
    letterSpacing: 1,
  },
  card: {
    backgroundColor: theme.surface,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: theme.border,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.text,
    marginBottom: 20,
  },
  inputRow: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  symbolPreview: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: theme.surface === '#FFFFFF' ? '#F5F2EB' : '#2A2A2A',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    marginTop: 26, // Align with inputs
  },
  previewEmoji: {
    fontSize: 32,
  },
  inputContainer: {
    flex: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.textSecondary,
    letterSpacing: 0.5,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: theme.surface === '#FFFFFF' ? '#F5F2EB' : '#2A2A2A',
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: theme.text,
  },
  selectInput: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.surface === '#FFFFFF' ? '#F5F2EB' : '#2A2A2A',
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  selectText: {
    fontSize: 16,
    color: theme.text,
  },
  symbolsSection: {
    marginBottom: 32,
  },
  symbolsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  symbolBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.surface === '#FFFFFF' ? '#F5F2EB' : '#2A2A2A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  symbolBtnSelected: {
    backgroundColor: theme.surface === '#FFFFFF' ? '#FFF0F0' : '#331515',
    borderWidth: 2,
    borderColor: theme.primary,
  },
  symbolText: {
    fontSize: 20,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 12,
  },
  previewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.surface === '#FFFFFF' ? '#F5F2EB' : '#2A2A2A',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
  },
  previewBtnText: {
    color: theme.textSecondary,
    fontWeight: '600',
    fontSize: 14,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
  },
  addBtnDisabled: {
    opacity: 0.5,
  },
  addBtnText: {
    color: '#FFF',
    fontWeight: '600',
    fontSize: 14,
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
    maxHeight: '60%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    color: theme.text,
    textAlign: 'center',
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  modalOptionEmoji: {
    fontSize: 24,
    marginRight: 16,
  },
  modalOptionText: {
    fontSize: 18,
    color: theme.text,
  },
  modalCloseBtn: {
    marginTop: 20,
    paddingVertical: 16,
    alignItems: 'center',
  },
  modalCloseText: {
    fontSize: 16,
    color: theme.error,
    fontWeight: '600',
  },
});
