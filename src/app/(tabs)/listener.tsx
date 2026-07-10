import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { lightTheme, darkTheme } from '../../constants/colors';
import { useSettings } from '../../context/SettingsContext';
import { useChatHistory } from '../../context/ChatHistoryContext';
import { Ionicons } from '@expo/vector-icons';
import { SpeechService } from '../../services/speech.service';
import { useTranslation } from 'react-i18next';
import { TranslationService } from '../../services/translation/TranslationService';
import { ActivityIndicator, Alert } from 'react-native';

const QUICK_REPLIES = [
  { id: 'yes', label: 'Yes', emoji: '✅' },
  { id: 'no', label: 'No', emoji: '❌' },
  { id: 'okay', label: 'Okay', emoji: '👍' },
  { id: 'wait', label: 'Please wait', emoji: '⏳' },
  { id: 'thanks', label: 'Thank you', emoji: '💖' },
  { id: 'idk', label: 'I don\'t know', emoji: '🤷' },
  { id: 'please', label: 'Please', emoji: '🙏' },
  { id: 'repeat', label: 'Say that again', emoji: '🔁' },
];

export default function ListenerScreen() {
  const [message, setMessage] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const { settings } = useSettings();
  const { addMessage } = useChatHistory();
  const { t } = useTranslation();

  const theme = settings.highContrast ? darkTheme : lightTheme;
  const styles = getStyles(theme);

  const handleSpeak = async (text: string, emoji?: string, isQuickReply: boolean = false) => {
    if (text.trim()) {
      let spokenText = text;
      
      if (!isQuickReply && settings.speechLanguage && settings.displayLanguage !== settings.speechLanguage) {
        setIsTranslating(true);
        try {
          spokenText = await TranslationService.translate(text, settings.displayLanguage, settings.speechLanguage);
        } catch (error) {
          console.error("Translation failed in listener:", error);
          // fallback to original text
        }
        setIsTranslating(false);
      }

      SpeechService.speak(spokenText);
      addMessage(spokenText, 'listener', emoji);
    }
  };

  const handleSendAndSpeak = () => {
    handleSpeak(message, undefined, false);
    setMessage('');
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
            <Ionicons name="ear" size={28} color="#FFF" />
          </View>
          <View style={styles.headerTextContainer}>
            <Text style={styles.subtitle}>{t('listener.subtitle')}</Text>
            <Text style={styles.title}>{t('listener.title')}</Text>
          </View>
        </View>
        <Text style={styles.description}>
          {t('listener.description', { defaultValue: 'Hand the device to the person you\'re talking with. Their reply is shown large, and read aloud.' })}
        </Text>

        {/* Quick Replies */}
        <View style={styles.section}>
          <Text style={styles.label}>{t('listener.quick_replies_label', { defaultValue: 'QUICK REPLIES' })}</Text>
          <View style={styles.grid}>
            {QUICK_REPLIES.map((reply) => (
              <TouchableOpacity
                key={reply.id}
                style={styles.quickReplyBtn}
                onPress={() => {
                  const spokenText = t(`listener.replies.${reply.id}`, { defaultValue: reply.label, lng: settings.speechLanguage });
                  handleSpeak(spokenText, reply.emoji, true);
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.quickReplyEmoji}>{reply.emoji}</Text>
                <Text style={styles.quickReplyLabel}>{t(`listener.replies.${reply.id}`, { defaultValue: reply.label })}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Custom Message Area */}
        <View style={styles.messageCard}>
          <View style={styles.messageHeaderRow}>
            <Text style={styles.messageLabel}>{t('listener.your_message', { defaultValue: 'Your message' })}</Text>
          </View>

          <TextInput
            style={styles.textArea}
            placeholder={t('listener.type_reply', { defaultValue: 'Type a reply...' })}
            placeholderTextColor={theme.textSecondary}
            multiline
            numberOfLines={4}
            value={message}
            onChangeText={setMessage}
            maxLength={500}
            textAlignVertical="top"
          />
          
          <View style={styles.messageFooter}>
            <Text style={styles.charCount}>{message.length}/500</Text>
            <TouchableOpacity 
              style={[styles.sendBtn, (!message.trim() || isTranslating) && styles.sendBtnDisabled]}
              onPress={handleSendAndSpeak}
              disabled={!message.trim() || isTranslating}
            >
              {isTranslating ? (
                <ActivityIndicator size="small" color="#FFF" style={{marginRight: 8}} />
              ) : (
                <Ionicons name="send" size={16} color={message.trim() ? "#FFF" : theme.textSecondary} style={{marginRight: 8}} />
              )}
              <Text style={[styles.sendBtnText, (!message.trim() || isTranslating) && styles.sendBtnTextDisabled]}>
                {isTranslating ? t('listener.translating', { defaultValue: 'Translating...' }) : t('listener.send_and_speak', { defaultValue: 'Send & speak' })}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

      </ScrollView>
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
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#0288D1', // Blue
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  headerTextContainer: {
    flex: 1,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: theme.text,
    marginTop: 2,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.textSecondary,
    letterSpacing: 1,
  },
  description: {
    fontSize: 16,
    color: theme.textSecondary,
    lineHeight: 24,
    marginBottom: 32,
  },
  section: {
    marginBottom: 32,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.textSecondary,
    letterSpacing: 1,
    marginBottom: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  quickReplyBtn: {
    width: '48%',
    backgroundColor: theme.surface,
    borderRadius: 24,
    paddingVertical: 16,
    paddingHorizontal: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.border,
  },
  quickReplyEmoji: {
    fontSize: 28,
    marginBottom: 8,
  },
  quickReplyLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.text,
    textAlign: 'center',
  },
  messageCard: {
    backgroundColor: theme.surface,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.border,
  },
  messageHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  messageLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.text,
  },
  micBtn: {
    backgroundColor: theme.background,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.border,
  },
  micBtnRecording: {
    backgroundColor: '#FFEbee', // Light red
    borderColor: '#E53935',
  },
  micIconContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  micText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.primary,
    marginLeft: 4,
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E53935',
    marginRight: 6,
  },
  recordingText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#E53935',
  },
  textArea: {
    backgroundColor: theme.surface === '#FFFFFF' ? '#F5F2EB' : '#2A2A2A',
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
    color: theme.text,
    height: 120,
    marginBottom: 16,
  },
  textAreaRecording: {
    borderWidth: 1,
    borderColor: theme.primary,
  },
  messageFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  charCount: {
    fontSize: 12,
    color: theme.textSecondary,
  },
  sendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
  },
  sendBtnDisabled: {
    backgroundColor: theme.surface === '#FFFFFF' ? '#F5F2EB' : '#2A2A2A',
  },
  sendBtnText: {
    color: '#FFF',
    fontWeight: '600',
    fontSize: 14,
  },
  sendBtnTextDisabled: {
    color: theme.textSecondary,
  },
});
